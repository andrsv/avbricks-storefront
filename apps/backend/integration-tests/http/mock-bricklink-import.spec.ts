import { createHash } from "node:crypto"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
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
  updateInventoryLevelsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { expect, jest } from "@jest/globals"
import {
  MOCK_BRICKLINK_FIXTURE,
  BRICKLINK_TO_REBRICKABLE_COLOR_ID,
} from "../../src/modules/mock-bricklink/fixture"
import { MOCK_BRICKLINK_MODULE } from "../../src/modules/mock-bricklink"
import MockBricklinkModuleService from "../../src/modules/mock-bricklink/service"
import { CATALOG_MODULE } from "../../src/modules/catalog"
import CatalogModuleService from "../../src/modules/catalog/service"
import { TENANT_MODULE } from "../../src/modules/tenant"
import TenantModuleService from "../../src/modules/tenant/service"
import {
  applyImportGroup,
  loadStoreContext,
  mockBricklinkImportWorkflow,
} from "../../src/workflows/mock-bricklink-import"
import {
  groupMockImportItems,
  type ImportStateRecord,
} from "../../src/workflows/mock-bricklink-import/logic"

type Query = {
  graph: (input: Record<string, unknown>) => Promise<{ data: unknown[] }>
}

type ProductRecord = {
  id: string
  handle: string
  variants?: Array<{
    id: string
    calculated_price?: { calculated_amount?: number }
    inventory_items?: Array<{ inventory_item_id?: string; id?: string }>
  }>
}

medusaIntegrationTestRunner({
  cwd: process.cwd(),
  moduleName: "mock-bricklink-import",
  testSuite: ({ getContainer }) => {
    let tenantId: string

    beforeAll(async () => {
      const container = getContainer()
      await ensureCommercePrerequisites(container)
      await ensureCatalogFixtures(container)
      const tenants = container.resolve<TenantModuleService>(TENANT_MODULE)
      const existing = await tenants.listTenants({
        slug: "mock-bricklink-integration",
      })
      const tenant =
        existing[0] ??
        (await tenants.createTenants({
          name: "Mock BrickLink Integration",
          slug: "mock-bricklink-integration",
          domain: "mock-bricklink-integration.example.test",
          status: "active",
        }))
      tenantId = tenant.id
    })

    it("persists the default role and tenant-scoped inventory identity and selection", async () => {
      const container = getContainer()
      const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
      const tenant = await tenantService.retrieveTenant(tenantId)
      expect(tenant.sync_role).toBe("slave")

      const secondTenant = await tenantService.createTenants({
        name: "Second Mock BrickLink Tenant",
        slug: "mock-bricklink-integration-second",
        domain: "mock-bricklink-integration-second.example.test",
      })
      const importService =
        container.resolve<MockBricklinkModuleService>(MOCK_BRICKLINK_MODULE)
      const sharedIdentity = "100001"
      const catalogPartId = (
        await container
          .resolve<CatalogModuleService>(CATALOG_MODULE)
          .listCatalogParts({ part_number: ["3001"] })
      )[0].id
      await importService.upsertImportItems(tenantId, [
        {
          inventory_id: sharedIdentity,
          catalog_part_id: catalogPartId,
          disabled_reason: null,
        },
      ])
      await importService.upsertImportItems(secondTenant.id, [
        {
          inventory_id: sharedIdentity,
          catalog_part_id: catalogPartId,
          disabled_reason: null,
        },
      ])
      await importService.setSelection(tenantId, [sharedIdentity])

      const firstTenantRecords = await importService.listForTenant(tenantId)
      const secondTenantRecords = await importService.listForTenant(
        secondTenant.id,
      )
      expect(firstTenantRecords).toHaveLength(1)
      expect(firstTenantRecords[0]).toMatchObject({
        inventory_id: sharedIdentity,
        selected: true,
      })
      expect(secondTenantRecords).toHaveLength(1)
      expect(secondTenantRecords[0]).toMatchObject({
        inventory_id: sharedIdentity,
        selected: false,
      })
    })

    it("creates 19 products and repeat-updates without duplicate commerce records", async () => {
      const container = getContainer()
      const ids = matchedInventoryIds()
      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "select", inventory_ids: ids },
      })
      const first = await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "confirm" },
      })
      expect(first.result).toMatchObject({
        processed_count: 19,
        run: {
          status: "completed",
          selected_count: 19,
          completed_count: 19,
        },
      })

      const importService =
        container.resolve<MockBricklinkModuleService>(MOCK_BRICKLINK_MODULE)
      const states = await importService.listForTenant(tenantId)
      expect(states.filter((item) => item.product_id)).toHaveLength(19)

      const second = await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "confirm" },
      })
      expect(second.result).toMatchObject({ processed_count: 19 })
      const products = await getImportedProducts(container, tenantId)
      expect(products).toHaveLength(19)
      expect(
        products.flatMap((product) => product.variants ?? []).filter(
          (variant) =>
            typeof variant.calculated_price?.calculated_amount === "number",
        ),
      ).toHaveLength(19)
      const inventoryItemIds = products.flatMap((product) =>
        (product.variants ?? []).flatMap((variant) =>
          (variant.inventory_items ?? [])
            .map((item) => item.inventory_item_id ?? item.id)
            .filter((id): id is string => Boolean(id)),
        ),
      )
      const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
      const levels = await query.graph({
        entity: "inventory_level",
        fields: ["id", "inventory_item_id"],
        filters: { inventory_item_id: inventoryItemIds },
      })
      expect(levels.data).toHaveLength(19)
    })

    it("consolidates separate source positions per tenant without cross-tenant Product reuse", async () => {
      const container = getContainer()
      const catalog = container.resolve<CatalogModuleService>(CATALOG_MODULE)
      const part = (
        await catalog.listCatalogParts({
          part_number: [MOCK_BRICKLINK_FIXTURE[0].item.no],
        })
      )[0]
      const mappedColorId =
        BRICKLINK_TO_REBRICKABLE_COLOR_ID[
          MOCK_BRICKLINK_FIXTURE[0].color_id
        ]
      const color = (
        await catalog.listCatalogColors({ rebrickable_id: [mappedColorId] })
      )[0]
      const template = {
        source: MOCK_BRICKLINK_FIXTURE[0],
        catalog_part_id: part.id,
        catalog_color_id: color.id,
        disabled_reason: null,
      }
      const sourceLots = [
        {
          ...template,
          source: {
            ...template.source,
            inventory_id: 390001,
            quantity: 3,
            storage_position: "A-1",
          },
        },
        {
          ...template,
          source: {
            ...template.source,
            inventory_id: 390002,
            quantity: 4,
            storage_position: "B-2",
          },
        },
      ]
      const firstGroup = groupMockImportItems(tenantId, sourceLots)[0]
      expect(firstGroup.quantity).toBe(7)
      expect(firstGroup.positions).toEqual(["A-1", "B-2"])

      const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
      const suffix = Date.now()
      const secondary = await tenantService.createTenants({
        name: "Mock BrickLink Grouping Integration",
        slug: `mock-bricklink-grouping-${suffix}`,
        domain: `mock-bricklink-grouping-${suffix}.example.test`,
      })
      const importService =
        container.resolve<MockBricklinkModuleService>(MOCK_BRICKLINK_MODULE)
      const statesFor = () =>
        new Map<string, ImportStateRecord>(
          sourceLots.map((match) => [
            String(match.source.inventory_id),
            {
              inventory_id: String(match.source.inventory_id),
              selected: true,
              disabled_reason: null,
              catalog_part_id: match.catalog_part_id,
              product_id: null,
              storage_position: match.source.storage_position,
            },
          ]),
        )
      const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
      const storeContext = await loadStoreContext(query)
      const link = container.resolve(
        ContainerRegistrationKeys.LINK,
      ) as Parameters<typeof applyImportGroup>[0]["link"]

      try {
        for (const ownerId of [tenantId, secondary.id]) {
          const group = groupMockImportItems(ownerId, sourceLots)[0]
          await applyImportGroup({
            container,
            link,
            tenantId: ownerId,
            group,
            stateById: statesFor(),
            storeContext,
            importService,
            registerCompensation: () => undefined,
          })
        }

        const firstStates = await importService.listForTenant(tenantId)
        const secondStates = await importService.listForTenant(secondary.id)
        const firstGroupedStates = firstStates.filter((state) =>
          state.inventory_id.startsWith("39000"),
        )
        expect(firstGroupedStates).toHaveLength(2)
        expect(
          firstGroupedStates.map((state) => [
            state.inventory_id,
            state.storage_position,
          ]),
        ).toEqual([
          ["390001", "A-1"],
          ["390002", "B-2"],
        ])
        const firstGroupIds = new Set(
          firstGroupedStates.map((state) => state.group_id),
        )
        const secondGroupIds = new Set(
          secondStates
            .filter((state) => state.inventory_id.startsWith("39000"))
            .map((state) => state.group_id),
        )
        expect(firstGroupIds.size).toBe(1)
        expect(secondGroupIds.size).toBe(1)
        expect([...firstGroupIds][0]).not.toBe([...secondGroupIds][0])
        expect(
          new Set(firstGroupedStates.map((state) => state.product_id)).size,
        ).toBe(1)

        const firstProductId = firstStates.find(
          (state) => state.inventory_id === "390001",
        )?.product_id
        const secondProductId = secondStates.find(
          (state) => state.inventory_id === "390001",
        )?.product_id
        expect(firstProductId).toBeTruthy()
        expect(secondProductId).toBeTruthy()
        expect(firstProductId).not.toBe(secondProductId)
        const firstProduct = await getProduct(container, firstProductId!)
        const inventoryItemId =
          firstProduct.variants?.[0]?.inventory_items?.[0]?.inventory_item_id ??
          firstProduct.variants?.[0]?.inventory_items?.[0]?.id
        expect(await getInventoryQuantity(container, inventoryItemId!)).toBe(7)
      } finally {
        await mockBricklinkImportWorkflow(container).run({
          input: { tenant_id: tenantId, action: "reset" },
        })
        await mockBricklinkImportWorkflow(container).run({
          input: { tenant_id: secondary.id, action: "reset" },
        })
      }
    })

    it("applies only the selected repeat update's price and quantity", async () => {
      const container = getContainer()
      const importService =
        container.resolve<MockBricklinkModuleService>(MOCK_BRICKLINK_MODULE)
      const firstId = String(MOCK_BRICKLINK_FIXTURE[0].inventory_id)
      const otherId = String(MOCK_BRICKLINK_FIXTURE[1].inventory_id)

      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "select", inventory_ids: matchedInventoryIds() },
      })
      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "confirm" },
      })

      const states = await importService.listForTenant(tenantId)
      const firstState = states.find((item) => item.inventory_id === firstId)!
      const otherState = states.find((item) => item.inventory_id === otherId)!
      const firstProduct = await getProduct(container, firstState.product_id!)
      const otherProduct = await getProduct(container, otherState.product_id!)
      const firstVariant = firstProduct.variants?.[0]
      const otherVariant = otherProduct.variants?.[0]
      expect(firstVariant).toBeDefined()
      expect(otherVariant).toBeDefined()

      await updateProductsWorkflow(container).run({
        input: {
          products: [
            {
              id: firstProduct.id,
              variants: [
                {
                  id: firstVariant!.id,
                  prices: [{ amount: 0.99, currency_code: "eur" }],
                },
              ],
            },
          ],
        },
      })
      const inventoryItemId =
        firstVariant!.inventory_items?.[0]?.inventory_item_id ??
        firstVariant!.inventory_items?.[0]?.id
      const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
      const levels = await query.graph({
        entity: "inventory_level",
        fields: ["id", "inventory_item_id", "location_id", "stocked_quantity"],
        filters: { inventory_item_id: [inventoryItemId] },
      })
      const oldLevel = levels.data[0] as {
        id: string
        inventory_item_id: string
        location_id: string
      }
      await updateInventoryLevelsWorkflow(container).run({
        input: {
          updates: [
            {
              ...oldLevel,
              stocked_quantity: 77,
            },
          ],
        },
      })
      await importService.setSelection(tenantId, [firstId])

      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "confirm" },
      })

      const updatedFirst = await getProduct(container, firstProduct.id)
      const unchangedOther = await getProduct(container, otherProduct.id)
      const localValues = await getInventoryQuantity(container, inventoryItemId!)
      expect(updatedFirst.variants?.[0]?.calculated_price?.calculated_amount)
        .toBe(0.12)
      expect(unchangedOther.variants?.[0]?.calculated_price?.calculated_amount)
        .toBe(0.08)
      expect(localValues).toBe(MOCK_BRICKLINK_FIXTURE[0].quantity)
      expect(unchangedOther.id).toBe(otherProduct.id)
    })

    it("resets only imported records and leaves unrelated store products intact", async () => {
      const container = getContainer()
      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "select", inventory_ids: matchedInventoryIds() },
      })
      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "confirm" },
      })
      const { result: unrelated } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "Unrelated integration product",
              handle: "unrelated-mock-bricklink-integration",
              status: ProductStatus.PUBLISHED,
              options: [{ title: "Size", values: ["One"] }],
              variants: [
                {
                  title: "One",
                  sku: "unrelated-mock-bricklink-integration",
                  options: { Size: "One" },
                  manage_inventory: false,
                  prices: [{ amount: 2, currency_code: "eur" }],
                },
              ],
            },
          ],
        },
      })
      const unrelatedId = unrelated[0].id

      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "reset" },
      })

      const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "product",
        fields: ["id", "handle"],
        filters: { id: [unrelatedId] },
      })
      expect(data).toHaveLength(1)
      const stateAfterReset =
        await container
          .resolve<MockBricklinkModuleService>(MOCK_BRICKLINK_MODULE)
          .listForTenant(tenantId)
      expect(stateAfterReset).toHaveLength(0)
      expect(
        await container
          .resolve<MockBricklinkModuleService>(MOCK_BRICKLINK_MODULE)
          .listRunsForTenant(tenantId),
      ).not.toHaveLength(0)
    })

    it("rolls back every batch write when a later selected group hits an unowned handle", async () => {
      const container = getContainer()
      const importService =
        container.resolve<MockBricklinkModuleService>(MOCK_BRICKLINK_MODULE)
      const ids = matchedInventoryIds().slice(0, 2)
      await mockBricklinkImportWorkflow(container).run({
        input: {
          tenant_id: tenantId,
          action: "select",
          inventory_ids: [ids[0]],
        },
      })
      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "confirm" },
      })
      const states = await importService.listForTenant(tenantId)
      const firstState = states.find((item) => item.inventory_id === ids[0])!
      const secondState = states.find((item) => item.inventory_id === ids[1])!
      const firstProduct = await getProduct(container, firstState.product_id!)
      const firstVariant = firstProduct.variants?.[0]
      const firstInventoryItemId =
        firstVariant?.inventory_items?.[0]?.inventory_item_id ??
        firstVariant?.inventory_items?.[0]?.id
      const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
      const firstLevels = await query.graph({
        entity: "inventory_level",
        fields: ["id", "inventory_item_id", "location_id", "stocked_quantity"],
        filters: { inventory_item_id: [firstInventoryItemId] },
      })
      const firstLevel = firstLevels.data[0] as {
        id: string
        inventory_item_id: string
        location_id: string
      }
      await updateProductsWorkflow(container).run({
        input: {
          products: [
            {
              id: firstProduct.id,
              variants: [
                {
                  id: firstVariant!.id,
                  prices: [{ amount: 0.99, currency_code: "eur" }],
                },
              ],
            },
          ],
        },
      })
      await updateInventoryLevelsWorkflow(container).run({
        input: {
          updates: [{ ...firstLevel, stocked_quantity: 77 }],
        },
      })
      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "select", inventory_ids: ids },
      })

      const secondFixture = MOCK_BRICKLINK_FIXTURE.find(
        (item) => String(item.inventory_id) === ids[1],
      )!
      const secondGroupKey = JSON.stringify([
        tenantId,
        secondState.catalog_part_id,
        secondFixture.color_id,
        secondFixture.new_or_used,
        secondFixture.unit_price,
      ])
      const tenantHash = createHash("sha256")
        .update(tenantId)
        .digest("hex")
        .slice(0, 10)
      const groupHash = createHash("sha256")
        .update(secondGroupKey)
        .digest("hex")
        .slice(0, 20)
      const collisionHandle = `mock-bricklink-${tenantHash}-${groupHash}`
      const { result: brokenProducts } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "Injected invalid existing import",
              handle: collisionHandle,
              status: ProductStatus.DRAFT,
              options: [{ title: "Size", values: ["One"] }],
              variants: [
                {
                  title: "One",
                  sku: collisionHandle,
                  options: { Size: "One" },
                  manage_inventory: false,
                  prices: [{ amount: 1, currency_code: "eur" }],
                },
              ],
            },
          ],
        },
      })
      expect(brokenProducts[0]?.handle).toBe(collisionHandle)
      const collisionQueryResult = await query.graph({
        entity: "product",
        fields: ["id", "handle"],
        filters: { handle: [collisionHandle] },
      })
      expect(
        (collisionQueryResult.data as Array<{ id: string }>).map(
          (product) => product.id,
        ),
      ).toContain(brokenProducts[0]?.id)

      let ownershipError: unknown
      try {
        await mockBricklinkImportWorkflow(container).run({
          input: { tenant_id: tenantId, action: "confirm" },
        })
      } catch (error) {
        ownershipError = error
      }
      expect(ownershipError).toMatchObject({
        message: expect.stringContaining("not owned by this import group"),
      })

      expect(
        (await importService.listRunsForTenant(tenantId))[0],
      ).toMatchObject({
        status: "failed",
        selected_count: 2,
        completed_count: 1,
        failure_message: expect.stringContaining(
          "not owned by this import group",
        ),
        rollback_failure_message: null,
      })

      const afterFailure = await importService.listForTenant(tenantId)
      expect(
        afterFailure.find((item) => item.inventory_id === ids[0])?.product_id,
      ).toBe(firstState.product_id)
      expect(
        afterFailure.find((item) => item.inventory_id === ids[1])?.product_id,
      ).toBeNull()
      expect(
        afterFailure.find((item) => item.inventory_id === ids[0])?.group_id,
      ).toBe(firstState.group_id)
      expect(
        afterFailure.find((item) => item.inventory_id === ids[1])?.group_id,
      ).toBeNull()
      expect(await importService.listGroupsForTenant(tenantId)).toHaveLength(1)
      const restoredProduct = await getProduct(container, firstProduct.id)
      expect(
        restoredProduct.variants?.[0]?.calculated_price?.calculated_amount,
      ).toBe(0.99)
      expect(
        await getInventoryQuantity(container, firstInventoryItemId!),
      ).toBe(77)
      const persistedCollision = await getProductByHandle(
        container,
        collisionHandle,
      )
      expect(persistedCollision?.id).toBe(brokenProducts[0].id)
      const link = container.resolve(
        ContainerRegistrationKeys.LINK,
      ) as Parameters<typeof applyImportGroup>[0]["link"]
      expect(
        await link.list(
          {
            [Modules.PRODUCT]: { product_id: firstProduct.id },
            [TENANT_MODULE]: { tenant_id: tenantId },
          },
          { asLinkDefinition: true },
        ),
      ).toHaveLength(1)
      expect(
        await link.list(
          {
            [Modules.PRODUCT]: { product_id: brokenProducts[0].id },
            [TENANT_MODULE]: { tenant_id: tenantId },
          },
          { asLinkDefinition: true },
        ),
      ).toHaveLength(0)
      await mockBricklinkImportWorkflow(container).run({
        input: { tenant_id: tenantId, action: "reset" },
      })
    })
  },
})

jest.setTimeout(60_000)

function matchedInventoryIds() {
  return MOCK_BRICKLINK_FIXTURE
    .filter((item) => item.item.no !== "MOCK-FAKE-PART")
    .map((item) => String(item.inventory_id))
}

async function ensureCatalogFixtures(container: MedusaContainer) {
  const catalog = container.resolve<CatalogModuleService>(CATALOG_MODULE)
  const partNumbers = [
    ...new Set(
      MOCK_BRICKLINK_FIXTURE
        .filter((item) => item.item.no !== "MOCK-FAKE-PART")
        .map((item) => item.item.no),
    ),
  ]
  const existingParts = await catalog.listCatalogParts({
    part_number: partNumbers,
  })
  const existingPartNumbers = new Set(
    existingParts.map((part) => part.part_number),
  )
  const missingParts = partNumbers.filter(
    (partNumber) => !existingPartNumbers.has(partNumber),
  )
  if (missingParts.length) {
    await catalog.createCatalogParts(
      missingParts.map((partNumber) => ({
        part_number: partNumber,
        name: `Integration catalog part ${partNumber}`,
        category_id: "integration",
        category_name: "Integration",
        source_import_id: "mock-bricklink-integration",
      })),
    )
  }

  const colorIds = [
    ...new Set(
      Object.values(BRICKLINK_TO_REBRICKABLE_COLOR_ID),
    ),
  ]
  const existingColors = await catalog.listCatalogColors({
    rebrickable_id: colorIds,
  })
  const existingColorIds = new Set(
    existingColors.map((color) => color.rebrickable_id),
  )
  const missingColorIds = colorIds.filter(
    (colorId) => !existingColorIds.has(colorId),
  )
  if (missingColorIds.length) {
    await catalog.createCatalogColors(
      missingColorIds.map((rebrickableId) => ({
        rebrickable_id: rebrickableId,
        name: `Integration color ${rebrickableId}`,
        rgb: "FFFFFF",
        is_transparent: false,
        source_import_id: "mock-bricklink-integration",
      })),
    )
  }
}

async function ensureCommercePrerequisites(container: MedusaContainer) {
  const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
  const [channelResult, profileResult, locationResult, storeResult] =
    await Promise.all([
      query.graph({ entity: "sales_channel", fields: ["id"] }),
      query.graph({ entity: "shipping_profile", fields: ["id"] }),
      query.graph({ entity: "stock_location", fields: ["id"] }),
      query.graph({
        entity: "store",
        fields: ["id", "supported_currencies.currency_code", "supported_currencies.is_default"],
      }),
    ])
  let salesChannel = channelResult.data[0] as { id: string } | undefined
  if (!salesChannel) {
    const created = await createSalesChannelsWorkflow(container).run({
      input: { salesChannelsData: [{ name: "Mock import integration channel" }] },
    })
    salesChannel = created.result[0]
  }
  if (!profileResult.data.length) {
    await createShippingProfilesWorkflow(container).run({
      input: {
        data: [{ name: "Mock import integration profile", type: "default" }],
      },
    })
  }
  if (!locationResult.data.length) {
    await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: "Mock import integration location",
            address: { city: "Copenhagen", country_code: "DK", address_1: "" },
          },
        ],
      },
    })
  }
  if (!storeResult.data.length) {
    await createStoresWorkflow(container).run({
      input: {
        stores: [
          {
            name: "Mock import integration store",
            default_sales_channel_id: salesChannel.id,
            supported_currencies: [
              { currency_code: "eur", is_default: true },
            ],
          },
        ],
      },
    })
  }
}

async function getImportedProducts(
  container: MedusaContainer,
  tenantId: string,
) {
  const states = await container
    .resolve<MockBricklinkModuleService>(MOCK_BRICKLINK_MODULE)
    .listForTenant(tenantId)
  const ids = states
    .map((state) => state.product_id)
    .filter((id): id is string => Boolean(id))
  const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "variants.id",
      "variants.calculated_price.calculated_amount",
      "variants.inventory_items.inventory_item_id",
    ],
    filters: { id: ids },
    context: {
      variants: {
        calculated_price: QueryContext({ currency_code: "eur" }),
      },
    },
  })
  return data as ProductRecord[]
}

async function getProduct(container: MedusaContainer, productId: string) {
  const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "variants.id",
      "variants.calculated_price.calculated_amount",
      "variants.inventory_items.inventory_item_id",
    ],
    filters: { id: [productId] },
    context: {
      variants: {
        calculated_price: QueryContext({ currency_code: "eur" }),
      },
    },
  })
  return (data as ProductRecord[])[0]
}

async function getProductByHandle(
  container: MedusaContainer,
  handle: string,
) {
  const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: ["id", "handle"],
    filters: { handle: [handle] },
  })
  return (data as ProductRecord[])[0] ?? null
}

async function getInventoryQuantity(
  container: MedusaContainer,
  inventoryItemId: string,
) {
  const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "inventory_level",
    fields: ["stocked_quantity"],
    filters: { inventory_item_id: [inventoryItemId] },
  })
  return (data[0] as { stocked_quantity: number } | undefined)?.stocked_quantity
}
