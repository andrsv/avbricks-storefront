import { createHash } from "node:crypto"
import type {
  IInventoryService,
  IPricingModuleService,
  IProductModuleService,
  MedusaContainer,
} from "@medusajs/framework/types"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
  QueryContext,
} from "@medusajs/framework/utils"
import {
  createProductsWorkflow,
  createSalesChannelsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  deleteInventoryItemWorkflow,
  deleteInventoryLevelsWorkflow,
  deleteProductsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import type { MatchedMockBricklinkItem } from "../../modules/mock-bricklink/fixture"
import CatalogModuleService from "../../modules/catalog/service"
import { CATALOG_MODULE } from "../../modules/catalog"
import { resolveCatalogProductImageFields } from "../../modules/catalog/product-image-sync"
import {
  BRICKLINK_TO_REBRICKABLE_COLOR_ID,
  MOCK_BRICKLINK_FIXTURE,
  matchMockBricklinkFixture,
} from "../../modules/mock-bricklink/fixture"
import { MOCK_BRICKLINK_MODULE } from "../../modules/mock-bricklink"
import MockBricklinkModuleService, {
  type MockBricklinkImportGroupRecord,
} from "../../modules/mock-bricklink/service"
import { TENANT_MODULE } from "../../modules/tenant"
import TenantModuleService from "../../modules/tenant/service"
import {
  buildMockImportReview,
  assertProductHandleAvailable,
  assertTenantGroupOwnsProduct,
  getRoleRecommendation,
  getSelectedImportableItems,
  groupMockImportItems,
  runCompensableBatch,
  type GroupedMockImport,
  type ImportStateRecord,
  type LocalImportValues,
} from "./logic"

export type MockBricklinkImportAction =
  | "preview"
  | "select"
  | "confirm"
  | "reset"
  | "runs"
  | "remote_update"

export type MockBricklinkImportInput = {
  tenant_id: string
  action: MockBricklinkImportAction
  inventory_ids?: string[]
}

type GraphQuery = {
  graph: (input: Record<string, unknown>) => Promise<{ data: unknown[] }>
}

type RemoteLink = {
  create: (definitions: Record<string, unknown>[]) => Promise<unknown[]>
  list: (
    filters: Record<string, unknown>,
    options?: { asLinkDefinition?: boolean },
  ) => Promise<unknown[]>
  dismiss: (definitions: Record<string, unknown>[]) => Promise<unknown[]>
}

type ProductRecord = {
  id: string
  handle?: string
  metadata?: Record<string, unknown> | null
  variants?: Array<{
    id: string
    calculated_price?: {
      calculated_amount?: number | string
      currency_code?: string
    }
    inventory_items?: Array<{ inventory_item_id?: string; id?: string }>
    price_set?: { id?: string }
  }>
}

type InventoryLevel = {
  id?: string
  inventory_item_id: string
  location_id: string
  stocked_quantity: number
}

export type StoreContext = {
  currencyCode: string
  salesChannelId: string
  shippingProfileId: string
  stockLocationId: string
}

const processMockBricklinkImportStep = createStep(
  "process-mock-bricklink-import",
  async (input: MockBricklinkImportInput, { container }) => {
    if (input.action === "remote_update") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Remote BrickLink updates are disabled for this mock-only import",
      )
    }
    if (!input.tenant_id) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "A tenant_id is required for the mock import",
      )
    }

    const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
    const importService = container.resolve<MockBricklinkModuleService>(
      MOCK_BRICKLINK_MODULE,
    )
    const catalogService =
      container.resolve<CatalogModuleService>(CATALOG_MODULE)
    const query = container.resolve<GraphQuery>(
      ContainerRegistrationKeys.QUERY,
    )
    const link = container.resolve<RemoteLink>(
      ContainerRegistrationKeys.LINK,
    )
    const tenant = await tenantService.retrieveTenant(input.tenant_id)

    if (input.action === "reset") {
      await resetImportedRecords(container, query, importService, input.tenant_id)
      return new StepResponse<Record<string, unknown>>({
        reset: true,
        fixture_count: MOCK_BRICKLINK_FIXTURE.length,
      })
    }

    if (input.action === "runs") {
      return new StepResponse<Record<string, unknown>>({
        runs: await importService.listRunsForTenant(input.tenant_id),
      })
    }

    const matchedItems = await loadCatalogMatches(catalogService)
    await importService.upsertImportItems(
      input.tenant_id,
      matchedItems.map((match) => ({
        inventory_id: String(match.source.inventory_id),
        catalog_part_id: match.catalog_part_id,
        disabled_reason: match.disabled_reason,
        storage_position: match.source.storage_position ?? null,
      })),
    )

    if (input.action === "select") {
      if (!input.inventory_ids) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "inventory_ids are required when saving a selection",
        )
      }
      await importService.setSelection(input.tenant_id, input.inventory_ids)
    }

    const states = (await importService.listForTenant(
      input.tenant_id,
    )) as ImportStateRecord[]
    const storeContext = await loadStoreContext(query)
    const localValues = await loadLocalValues(
      query,
      states,
      storeContext.currencyCode,
      storeContext.stockLocationId,
    )

    if (input.action === "confirm") {
      const selectedInventoryIds = new Set(
        getSelectedImportableItems(matchedItems, states).map((match) =>
          String(match.source.inventory_id),
        ),
      )
      const selectedGroups = groupMockImportItems(
        input.tenant_id,
        matchedItems,
      ).filter((group) =>
        group.matches.every((match) =>
          selectedInventoryIds.has(String(match.source.inventory_id)),
        ),
      )
      const run = await importService.createImportRun(
        input.tenant_id,
        selectedGroups.length,
      )
      const stateById = new Map(states.map((state) => [state.inventory_id, state]))
      const outcome = await runCompensableBatch(
        selectedGroups,
        run,
        (runId, update) => importService.updateImportRun(runId, update),
        (group, registerCompensation) =>
          applyImportGroup({
            container,
            link,
            tenantId: input.tenant_id,
            group,
            stateById,
            storeContext,
            importService,
            registerCompensation,
          }),
      )

      return new StepResponse<Record<string, unknown>>({
        ...outcome,
        role: tenant.sync_role,
        recommendation: getRoleRecommendation(tenant.sync_role),
      })
    }

    return new StepResponse<Record<string, unknown>>({
      items: buildMockImportReview(matchedItems, states, localValues),
      role: tenant.sync_role,
      recommendation: getRoleRecommendation(tenant.sync_role),
      runs: await importService.listRunsForTenant(input.tenant_id),
    })
  },
)

export const mockBricklinkImportWorkflow = createWorkflow(
  "mock-bricklink-import",
  (input: MockBricklinkImportInput) => {
    const result = processMockBricklinkImportStep(input)
    return new WorkflowResponse(result)
  },
)

async function loadCatalogMatches(catalogService: CatalogModuleService) {
  const partNumbers = [
    ...new Set(MOCK_BRICKLINK_FIXTURE.map((item) => item.item.no)),
  ]
  const colorIds = [
    ...new Set(MOCK_BRICKLINK_FIXTURE.map((item) => item.color_id)),
  ]
  const rebrickableColorIds = [
    ...new Set(
      colorIds
        .map((colorId) => BRICKLINK_TO_REBRICKABLE_COLOR_ID[colorId])
        .filter((colorId): colorId is number => colorId !== undefined),
    ),
  ]
  const [parts, colors] = await Promise.all([
    catalogService.listCatalogParts({ part_number: partNumbers }),
    catalogService.listCatalogColors({ rebrickable_id: rebrickableColorIds }),
  ])
  const matches = matchMockBricklinkFixture(
    parts as Array<{ id: string; part_number: string; name: string }>,
    colors as Array<{ id: string; rebrickable_id: number }>,
  )
  const matchedCount = matches.filter((item) => !item.disabled_reason).length
  if (matchedCount !== 19) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `The fixed mock fixture requires 19 catalog matches; found ${matchedCount}`,
    )
  }
  return matches
}

export async function loadStoreContext(query: GraphQuery): Promise<StoreContext> {
  const [stores, channels, profiles, locations] = await Promise.all([
    query.graph({
      entity: "store",
      fields: ["supported_currencies.currency_code", "supported_currencies.is_default"],
    }),
    query.graph({ entity: "sales_channel", fields: ["id"], pagination: { take: 1 } }),
    query.graph({ entity: "shipping_profile", fields: ["id"], pagination: { take: 1 } }),
    query.graph({ entity: "stock_location", fields: ["id"], pagination: { take: 1 } }),
  ])
  const store = stores.data[0] as {
    supported_currencies?: Array<{
      currency_code?: string
      is_default?: boolean
    }>
  }
  const currency =
    store?.supported_currencies?.find((item) => item.is_default) ??
    store?.supported_currencies?.[0]
  const salesChannel = channels.data[0] as { id?: string } | undefined
  const shippingProfile = profiles.data[0] as { id?: string } | undefined
  const stockLocation = locations.data[0] as { id?: string } | undefined

  if (
    !currency?.currency_code ||
    !salesChannel?.id ||
    !shippingProfile?.id ||
    !stockLocation?.id
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "A default currency, sales channel, shipping profile, and stock location are required",
    )
  }
  return {
    currencyCode: currency.currency_code.toLowerCase(),
    salesChannelId: salesChannel.id,
    shippingProfileId: shippingProfile.id,
    stockLocationId: stockLocation.id,
  }
}

async function loadLocalValues(
  query: GraphQuery,
  states: ImportStateRecord[],
  currencyCode: string,
  locationId: string,
) {
  const productIds = [
    ...new Set(
      states
        .map((state) => state.product_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ]
  const values = new Map<string, LocalImportValues>()
  if (!productIds.length) {
    return values
  }

  const { data } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "metadata",
      "variants.id",
      "variants.calculated_price.calculated_amount",
      "variants.inventory_items.inventory_item_id",
    ],
    filters: { id: productIds },
    context: {
      variants: {
        calculated_price: QueryContext({ currency_code: currencyCode }),
      },
    },
  })
  const products = data as ProductRecord[]
  const inventoryItemIds = products.flatMap((product) =>
    (product.variants ?? []).flatMap((variant) =>
      (variant.inventory_items ?? [])
        .map((item) => item.inventory_item_id ?? item.id)
        .filter((id): id is string => Boolean(id)),
    ),
  )
  const levelsResult = inventoryItemIds.length
    ? await query.graph({
        entity: "inventory_level",
        fields: ["inventory_item_id", "location_id", "stocked_quantity"],
        filters: {
          inventory_item_id: inventoryItemIds,
          location_id: [locationId],
        },
      })
    : { data: [] }
  const levels = levelsResult.data as InventoryLevel[]
  const inventoryIdsByProductId = new Map<string, string[]>()
  for (const state of states) {
    if (!state.product_id) {
      continue
    }
    const inventoryIds = inventoryIdsByProductId.get(state.product_id) ?? []
    inventoryIds.push(state.inventory_id)
    inventoryIdsByProductId.set(state.product_id, inventoryIds)
  }

  for (const product of products) {
    const variant = product.variants?.[0]
    if (!variant) {
      continue
    }
    const inventoryItemId =
      variant.inventory_items?.[0]?.inventory_item_id ??
      variant.inventory_items?.[0]?.id
    const level = levels.find(
      (item) => item.inventory_item_id === inventoryItemId,
    )
    const price = variant.calculated_price?.calculated_amount
    const sourceInventoryIds = inventoryIdsByProductId.get(product.id) ?? []
    if (sourceInventoryIds.length && price !== undefined && level) {
      const localValue: LocalImportValues = {
        product_id: product.id,
        unit_price: Number(price).toFixed(2),
        quantity: level.stocked_quantity,
        currency_code: currencyCode,
      }
      for (const inventoryId of sourceInventoryIds) {
        values.set(inventoryId, localValue)
      }
    }
  }
  return values
}

export async function applyImportGroup(input: {
  container: MedusaContainer
  link: RemoteLink
  tenantId: string
  group: GroupedMockImport
  stateById: Map<string, ImportStateRecord>
  storeContext: StoreContext
  importService: MockBricklinkModuleService
  registerCompensation: (compensation: () => Promise<void>) => void
}) {
  const {
    container,
    link,
    tenantId,
    group,
    stateById,
    storeContext,
    importService,
    registerCompensation,
  } = input
  const inventoryIds = group.matches.map((match) =>
    String(match.source.inventory_id),
  )
  const previousItems = (await importService.listForTenant(tenantId)).filter(
    (item) => inventoryIds.includes(item.inventory_id),
  )
  registerCompensation(() =>
    importService.restoreImportItems(tenantId, inventoryIds, previousItems),
  )
  const identity = {
    catalog_part_id: group.catalog_part_id,
    color_id: group.color_id,
    new_or_used: group.new_or_used,
    unit_price: group.unit_price,
  }
  let ownedGroup = await importService.findGroup(tenantId, identity)
  if (!ownedGroup) {
    ownedGroup = await importService.createImportGroup(
      tenantId,
      identity,
    )
    const createdGroupId = ownedGroup.id
    registerCompensation(() =>
      importService.removeGroup(tenantId, createdGroupId),
    )
  }

  const productService = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const inventoryService = container.resolve<IInventoryService>(Modules.INVENTORY)
  const pricingService = container.resolve<IPricingModuleService>(Modules.PRICING)
  const productId = ownedGroup.product_id
    ? await updateOwnedGroupProduct({
        productService,
        inventoryService,
        pricingService,
        group: ownedGroup,
        tenantId,
        groupedItems: group,
        storeContext,
        container,
        registerCompensation,
      })
    : await createOwnedGroupProduct({
        productService,
        inventoryService,
        pricingService,
        link,
        group: ownedGroup,
        tenantId,
        groupedItems: group,
        storeContext,
        container,
        registerCompensation,
      })

  const previousProductId = ownedGroup.product_id
  await importService.setGroupProduct(
    tenantId,
    ownedGroup.id,
    productId,
  )
  if (previousProductId !== productId) {
    registerCompensation(async () => {
      await importService.setGroupProduct(
        tenantId,
        ownedGroup!.id,
        previousProductId,
      )
    })
  }
  await importService.upsertImportItems(
    tenantId,
    group.matches.map((match) => {
      const inventoryId = String(match.source.inventory_id)
      const state = stateById.get(inventoryId)
      if (!state) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Missing import state for inventory_id ${inventoryId}`,
        )
      }
      return {
        inventory_id: inventoryId,
        catalog_part_id: group.catalog_part_id,
        disabled_reason: null,
        selected: state.selected,
        product_id: productId,
        group_id: ownedGroup.id,
        storage_position: match.source.storage_position ?? null,
      }
    }),
  )
  return productId
}

async function createOwnedGroupProduct(input: {
  container: MedusaContainer
  productService: IProductModuleService
  inventoryService: IInventoryService
  pricingService: IPricingModuleService
  link: RemoteLink
  group: MockBricklinkImportGroupRecord
  tenantId: string
  groupedItems: GroupedMockImport
  storeContext: StoreContext
  registerCompensation: (compensation: () => Promise<void>) => void
}) {
  const {
    container,
    productService,
    inventoryService,
    pricingService,
    link,
    group,
    tenantId,
    groupedItems,
    storeContext,
    registerCompensation,
  } = input
  const handle = getGroupProductHandle(tenantId, groupedItems.key)
  const query = container.resolve<GraphQuery>(
    ContainerRegistrationKeys.QUERY,
  )
  const { data: collisions } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { handle: [handle] },
  })
  assertProductHandleAvailable(
    handle,
    collisions as Array<{ id: string }>,
  )

  const partNumber = groupedItems.matches[0].source.item.no
  const inventoryItem = await inventoryService.createInventoryItems(
    {
      sku: handle,
      title: `BrickLink mock inventory ${partNumber}`,
      description: `Consolidated local inventory for catalog part ${partNumber}`,
      metadata: {
        mock_bricklink_import: true,
        mock_bricklink_import_group_id: group.id,
        mock_bricklink_tenant_id: tenantId,
      },
    },
  )
  registerCompensation(async () => {
    await deleteInventoryItemWorkflow(container).run({
      input: [inventoryItem.id],
    })
  })

  const metadata = {
    catalog_part_number: partNumber,
    catalog_part_id: group.catalog_part_id,
    catalog_color_id: groupedItems.matches[0].catalog_color_id,
    mock_bricklink_import: true,
    mock_bricklink_import_group_id: group.id,
    mock_bricklink_tenant_id: tenantId,
    mock_bricklink_unit_price: group.unit_price,
    mock_bricklink_quantity: groupedItems.quantity,
  }
  const catalog = container.resolve<CatalogModuleService>(CATALOG_MODULE)
  const imageFields = await resolveCatalogProductImageFields(catalog, {
    metadata,
  })
  const { result: [product] } = await createProductsWorkflow(container).run({
    input: {
      products: [
        {
          title: `LEGO part ${partNumber}`,
          handle,
          description: `Mock BrickLink import for catalog part ${partNumber}.`,
          status: ProductStatus.PUBLISHED,
          options: [
            {
              title: "Condition",
              values: [group.new_or_used],
            },
          ],
          metadata,
          ...imageFields,
        },
      ],
    },
  })
  registerCompensation(async () => {
    await deleteProductsWorkflow(container).run({
      input: { ids: [product.id] },
    })
  })

  const variant = await productService.createProductVariants(
    {
      product_id: product.id,
      title: "Mock inventory",
      sku: handle,
      options: { Condition: group.new_or_used },
      manage_inventory: true,
      metadata: {
        mock_bricklink_import_group_id: group.id,
      },
    },
  )
  await inventoryService.createInventoryLevels(
    {
      inventory_item_id: inventoryItem.id,
      location_id: storeContext.stockLocationId,
      stocked_quantity: groupedItems.quantity,
    },
  )
  registerCompensation(async () => {
    await inventoryService.deleteInventoryLevel(
      inventoryItem.id,
      storeContext.stockLocationId,
    )
  })

  const priceSet = await pricingService.createPriceSets(
    {
      prices: [
        {
          amount: group.unit_price,
          currency_code: storeContext.currencyCode,
        },
      ],
    },
  )
  registerCompensation(async () => {
    await pricingService.deletePriceSets([priceSet.id])
  })

  const links = [
    {
      [Modules.PRODUCT]: { product_id: product.id },
      [TENANT_MODULE]: { tenant_id: tenantId },
    },
    {
      [Modules.PRODUCT]: { product_id: product.id },
      [Modules.SALES_CHANNEL]: {
        sales_channel_id: storeContext.salesChannelId,
      },
    },
    {
      [Modules.PRODUCT]: { product_id: product.id },
      [Modules.FULFILLMENT]: {
        shipping_profile_id: storeContext.shippingProfileId,
      },
    },
    {
      [Modules.PRODUCT]: { variant_id: variant.id },
      [Modules.INVENTORY]: { inventory_item_id: inventoryItem.id },
      data: { required_quantity: 1 },
    },
    {
      [Modules.PRODUCT]: { variant_id: variant.id },
      [Modules.PRICING]: { price_set_id: priceSet.id },
    },
  ]
  await link.create(links)
  registerCompensation(async () => {
    await link.dismiss(links)
  })
  return product.id
}

async function updateOwnedGroupProduct(input: {
  container: MedusaContainer
  productService: IProductModuleService
  inventoryService: IInventoryService
  pricingService: IPricingModuleService
  group: MockBricklinkImportGroupRecord
  tenantId: string
  groupedItems: GroupedMockImport
  storeContext: StoreContext
  registerCompensation: (compensation: () => Promise<void>) => void
}) {
  const {
    container,
    productService,
    inventoryService,
    pricingService,
    group,
    tenantId,
    groupedItems,
    storeContext,
    registerCompensation,
  } = input
  if (!group.product_id) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "The tenant-owned import group has no Product",
    )
  }

  const product = await productService.retrieveProduct(
    group.product_id,
    { relations: ["variants", "images"] },
  )
  assertTenantGroupOwnsProduct(product.metadata, tenantId, group.id)
  const variant = product.variants?.[0]
  if (!variant) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Tenant-owned Product ${product.id} has no variant`,
    )
  }

  const query = container.resolve<GraphQuery>(
    ContainerRegistrationKeys.QUERY,
  )
  const { data: linkedProducts } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "variants.id",
      "variants.inventory_items.inventory_item_id",
      "variants.price_set.id",
    ],
    filters: { id: [product.id] },
  })
  const linkedVariant = (linkedProducts as ProductRecord[])
    .find((linkedProduct) => linkedProduct.id === product.id)
    ?.variants?.find(
      (linkedProductVariant) => linkedProductVariant.id === variant.id,
    )
  const inventoryItemId = linkedVariant?.inventory_items
    ?.map((item) => item.inventory_item_id ?? item.id)
    .find((id): id is string => Boolean(id))
  const priceSetId = linkedVariant?.price_set?.id
  if (!inventoryItemId || !priceSetId) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "The tenant-owned Product is missing its inventory or price-set link",
    )
  }

  const levels = await inventoryService.listInventoryLevels(
    {
      inventory_item_id: [inventoryItemId],
      location_id: [storeContext.stockLocationId],
    },
    {},
  )
  const level = levels[0]
  if (level?.id) {
    await inventoryService.updateInventoryLevels(
      {
        inventory_item_id: inventoryItemId,
        location_id: storeContext.stockLocationId,
        stocked_quantity: groupedItems.quantity,
      },
    )
    registerCompensation(async () => {
      await inventoryService.updateInventoryLevels({
        inventory_item_id: inventoryItemId,
        location_id: storeContext.stockLocationId,
        stocked_quantity: level.stocked_quantity,
      })
    })
  } else {
    await inventoryService.createInventoryLevels(
      {
        inventory_item_id: inventoryItemId,
        location_id: storeContext.stockLocationId,
        stocked_quantity: groupedItems.quantity,
      },
    )
    registerCompensation(async () => {
      await inventoryService.deleteInventoryLevel(
        inventoryItemId,
        storeContext.stockLocationId,
      )
    })
  }

  const previousPrices = await pricingService.listPrices(
    { price_set_id: [priceSetId] },
    { relations: ["price_rules"] },
  )
  await pricingService.updatePriceSets(
    priceSetId,
    {
      prices: [
        {
          amount: groupedItems.unit_price,
          currency_code: storeContext.currencyCode,
        },
      ],
    },
  )
  registerCompensation(async () => {
    await pricingService.updatePriceSets(priceSetId, {
      prices: previousPrices.map((price) => {
        if (price.amount === undefined || !price.currency_code) {
          throw new MedusaError(
            MedusaError.Types.UNEXPECTED_STATE,
            `Price ${price.id} cannot be restored because its amount or currency is missing`,
          )
        }
        return {
          title: price.title,
          amount: price.amount,
          currency_code: price.currency_code,
          min_quantity: price.min_quantity,
          max_quantity: price.max_quantity,
          rules: Object.fromEntries(
            (price.price_rules ?? []).map((rule) => [
              rule.attribute,
              rule.value,
            ]),
          ),
        }
      }),
    })
  })

  const previousMetadata = product.metadata
  const catalog = container.resolve<CatalogModuleService>(CATALOG_MODULE)
  const imageFields = await resolveCatalogProductImageFields(catalog, product)
  await updateProductsWorkflow(container).run({
    input: {
      products: [
        {
          id: product.id,
          metadata: {
            ...previousMetadata,
            mock_bricklink_quantity: groupedItems.quantity,
          },
          ...(imageFields ?? {}),
        },
      ],
    },
  })
  registerCompensation(async () => {
    await updateProductsWorkflow(container).run({
      input: {
        products: [
          {
            id: product.id,
            metadata: previousMetadata,
            thumbnail: product.thumbnail ?? null,
            images: (product.images ?? []).map(({ id, url }) => ({ id, url })),
          },
        ],
      },
    })
  })
  return product.id
}

function getGroupProductHandle(tenantId: string, groupKey: string) {
  const tenantHash = createHash("sha256").update(tenantId).digest("hex").slice(0, 10)
  const groupHash = createHash("sha256").update(groupKey).digest("hex").slice(0, 20)
  return `mock-bricklink-${tenantHash}-${groupHash}`
}

async function resetImportedRecords(
  container: MedusaContainer,
  query: GraphQuery,
  importService: MockBricklinkModuleService,
  tenantId: string,
) {
  const groups = (await importService.listGroupsForTenant(
    tenantId,
  )) as MockBricklinkImportGroupRecord[]
  const candidateProductIds = groups
    .map((group) => group.product_id)
    .filter((id): id is string => Boolean(id))
  const products = candidateProductIds.length
    ? await query.graph({
        entity: "product",
        fields: [
          "id",
          "metadata",
          "variants.inventory_items.inventory_item_id",
        ],
        filters: { id: candidateProductIds },
      })
    : { data: [] }
  const productsById = new Map(
    (products.data as ProductRecord[]).map((product) => [product.id, product]),
  )
  const link = container.resolve<RemoteLink>(
    ContainerRegistrationKeys.LINK,
  )
  const provenProductIds: string[] = []
  for (const group of groups) {
    if (!group.product_id) {
      continue
    }
    const product = productsById.get(group.product_id)
    if (
      !product ||
      product.metadata?.mock_bricklink_import_group_id !== group.id ||
      product.metadata?.mock_bricklink_tenant_id !== tenantId
    ) {
      continue
    }
    const ownershipLinks = await link.list(
      {
        [Modules.PRODUCT]: { product_id: group.product_id },
        [TENANT_MODULE]: { tenant_id: tenantId },
      },
      { asLinkDefinition: true },
    )
    if (ownershipLinks.length) {
      provenProductIds.push(group.product_id)
    }
  }

  const provenProducts = (products.data as ProductRecord[]).filter((product) =>
    provenProductIds.includes(product.id),
  )
  const inventoryItemIds = [
    ...new Set(
      provenProducts.flatMap((product) =>
        (product.variants ?? []).flatMap((variant) =>
          (variant.inventory_items ?? [])
            .map((item) => item.inventory_item_id ?? item.id)
            .filter((id): id is string => Boolean(id)),
        ),
      ),
    ),
  ]
  if (inventoryItemIds.length) {
    await deleteInventoryLevelsWorkflow(container).run({
      input: { inventory_item_id: inventoryItemIds, force: true },
    })
  }
  if (provenProductIds.length) {
    await deleteProductsWorkflow(container).run({
      input: { ids: provenProductIds },
    })
  }
  if (inventoryItemIds.length) {
    await deleteInventoryItemWorkflow(container).run({
      input: inventoryItemIds,
    })
  }
  await importService.removeForTenant(tenantId)
}
