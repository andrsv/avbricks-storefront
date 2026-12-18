import type { MatchedMockBricklinkItem } from "../../modules/mock-bricklink/fixture"
import { MedusaError } from "@medusajs/framework/utils"

export type SyncRole = "master" | "slave"
export type DifferenceField = "unit_price" | "quantity"
export const REMOVED_FROM_TENANT_REASON =
  "Removed from tenant storefront by mock BrickLink import"

export type LocalImportValues = {
  product_id: string
  unit_price: string | null
  quantity: number | null
  currency_code: string
  managed_by_mock_import?: boolean
}

export type TenantStoreProductSnapshot = {
  id: string
  title: string
  handle?: string
  tenant_linked?: boolean
  catalog_part_id?: string | null
  catalog_part_number?: string | null
  catalog_color_id?: string | null
  new_or_used?: "N" | "U" | null
  local: LocalImportValues | null
  managed_by_mock_import: boolean
}

export type InternalStoreProduct = {
  id: string
  status?: string
  tenant_link?: { tenant_id?: string } | null
  sales_channels?: Array<{ id?: string }>
}

export type LocalOnlyProductReview = {
  inventory_id: string
  product_id: string
  title: string
  handle?: string
  local: LocalImportValues | null
  selected: boolean
  shared_channel_only: boolean
}

export type MockImportReviewRow = {
  inventory_id: string
  storage_position?: string | null
  source: MatchedMockBricklinkItem["source"]
  catalog_part_id: string | null
  catalog_color_id: string | null
  disabled_reason: string | null
  selected: boolean
  local: LocalImportValues | null
  differences: Array<{
    field: DifferenceField
    source_value: string | number
    local_value: string | number | null
  }>
}

export type ImportStateRecord = {
  inventory_id: string
  selected: boolean
  disabled_reason: string | null
  catalog_part_id: string | null
  product_id: string | null
  group_id?: string | null
  storage_position?: string | null
  removed_tenant_link?: boolean
  removed_sales_channel_id?: string | null
}

export type GroupedMockImport = {
  key: string
  tenant_id: string
  catalog_part_id: string
  color_id: number
  new_or_used: "N" | "U"
  unit_price: string
  quantity: number
  positions: string[]
  matches: MatchedMockBricklinkItem[]
}

export type MockBricklinkImportRunStatus =
  | "running"
  | "completed"
  | "failed"
  | "rollback_failed"

export type MockBricklinkImportRun = {
  id: string
  tenant_id: string
  status: MockBricklinkImportRunStatus
  selected_count: number
  completed_count: number
  failure_message: string | null
  rollback_failure_message: string | null
  created_at?: Date | string
}

export type ImportRunUpdate = Partial<
  Pick<
    MockBricklinkImportRun,
    | "status"
    | "completed_count"
    | "failure_message"
    | "rollback_failure_message"
  >
>

export function assertProductHandleAvailable(
  handle: string,
  existingProducts: Array<{ id: string }>,
) {
  if (existingProducts.length) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      `Product handle ${handle} is already in use by a record not owned by this import group`,
    )
  }
}

export function assertTenantGroupOwnsProduct(
  metadata: Record<string, unknown> | null | undefined,
  tenantId: string,
  groupId: string,
) {
  if (
    metadata?.mock_bricklink_import_group_id !== groupId ||
    metadata?.mock_bricklink_tenant_id !== tenantId
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "The import group does not prove ownership of its Product",
    )
  }
}

export function filterInternalStoreProducts<T extends InternalStoreProduct>(
  products: T[],
  tenantId: string,
  salesChannelId: string,
): T[] {
  return products.filter(
    (product) =>
      product.status === "published" &&
      product.sales_channels?.some(
        (salesChannel) => salesChannel.id === salesChannelId,
      ) &&
      (!product.tenant_link?.tenant_id ||
        product.tenant_link.tenant_id === tenantId),
  )
}

export function getRoleRecommendation(role: SyncRole) {
  if (role === "master") {
    return {
      role,
      direction: "update_remote_from_store" as const,
      remote_update_enabled: false,
      store_update_enabled: true,
    }
  }
  return {
    role,
    direction: "update_store_from_remote" as const,
    remote_update_enabled: false,
    store_update_enabled: true,
  }
}

export function buildMockImportReview(
  matchedItems: MatchedMockBricklinkItem[],
  states: ImportStateRecord[],
  localValues: Map<string, LocalImportValues>,
) {
  const statesByInventoryId = new Map(
    states.map((state) => [state.inventory_id, state]),
  )

  return matchedItems.map((match): MockImportReviewRow => {
    const inventoryId = String(match.source.inventory_id)
    const state = statesByInventoryId.get(inventoryId)
    const local = localValues.get(inventoryId) ?? null
    const differences: MockImportReviewRow["differences"] = []

    if (!local || local.unit_price !== match.source.unit_price) {
      differences.push({
        field: "unit_price",
        source_value: match.source.unit_price,
        local_value: local?.unit_price ?? null,
      })
    }
    if (!local || local.quantity !== match.source.quantity) {
      differences.push({
        field: "quantity",
        source_value: match.source.quantity,
        local_value: local?.quantity ?? null,
      })
    }

    return {
      inventory_id: inventoryId,
      storage_position:
        state?.storage_position ?? match.source.storage_position ?? null,
      source: match.source,
      catalog_part_id: match.catalog_part_id,
      catalog_color_id: match.catalog_color_id,
      disabled_reason: match.disabled_reason,
      selected: Boolean(state?.selected) && !match.disabled_reason,
      local,
      differences,
    }
  })
}

export function localProductInventoryId(productId: string) {
  return `local-product:${productId}`
}

export function getDefaultMockImportSelection(item: MockImportReviewRow) {
  return (
    !item.disabled_reason &&
    (!item.local ||
      (item.local.managed_by_mock_import === true &&
        item.differences.length > 0))
  )
}

export function reconcileTenantProducts(
  matchedItems: MatchedMockBricklinkItem[],
  states: ImportStateRecord[],
  products: TenantStoreProductSnapshot[],
) {
  const statesByInventoryId = new Map(
    states.map((state) => [state.inventory_id, state]),
  )
  const productsById = new Map(products.map((product) => [product.id, product]))
  const remoteConditionsByIdentity = new Map<string, Set<"N" | "U">>()
  for (const match of matchedItems) {
    if (!match.catalog_part_id || !match.catalog_color_id) {
      continue
    }
    const identity = JSON.stringify([
      match.catalog_part_id,
      match.catalog_color_id,
    ])
    const conditions = remoteConditionsByIdentity.get(identity) ?? new Set()
    conditions.add(match.source.new_or_used)
    remoteConditionsByIdentity.set(identity, conditions)
  }

  const matchedProductIds = new Set<string>()
  const localValuesByInventoryId = new Map<string, LocalImportValues>()
  const productByIdentity = new Map<string, TenantStoreProductSnapshot>()

  for (const match of matchedItems) {
    if (!match.catalog_part_id || !match.catalog_color_id) {
      continue
    }
    const inventoryId = String(match.source.inventory_id)
    const stateProduct = productsById.get(
      statesByInventoryId.get(inventoryId)?.product_id ?? "",
    )
    const identity = JSON.stringify([
      match.catalog_part_id,
      match.catalog_color_id,
      match.source.new_or_used,
    ])
    const product =
      stateProduct ??
      productByIdentity.get(identity) ??
      products.find((candidate) => {
        const partMatches =
          candidate.catalog_part_id
            ? candidate.catalog_part_id === match.catalog_part_id
            : candidate.catalog_part_number === match.source.item.no
        const colorMatches =
          candidate.catalog_color_id === match.catalog_color_id
        const pairIdentity = JSON.stringify([
          match.catalog_part_id,
          match.catalog_color_id,
        ])
        const hasSingleRemoteCondition =
          remoteConditionsByIdentity.get(pairIdentity)?.size === 1
        const conditionMatches =
          candidate.new_or_used === match.source.new_or_used ||
          (candidate.new_or_used == null && hasSingleRemoteCondition)
        return partMatches && colorMatches && conditionMatches
      })

    if (!product) {
      continue
    }
    matchedProductIds.add(product.id)
    productByIdentity.set(identity, product)
    if (product.local) {
      localValuesByInventoryId.set(inventoryId, product.local)
    }
  }

  return {
    localValuesByInventoryId,
    localOnlyProducts: products
      .filter((product) => !matchedProductIds.has(product.id))
      .map((product) => ({
        inventory_id: localProductInventoryId(product.id),
        product_id: product.id,
        title: product.title,
        handle: product.handle,
        local: product.local,
        selected: true,
        shared_channel_only: !product.tenant_linked,
      })),
  }
}

export function getSelectedImportableItems<T extends {
  source: MatchedMockBricklinkItem["source"]
  disabled_reason: string | null
}>(
  matchedItems: T[],
  states: ImportStateRecord[],
) {
  const statesByInventoryId = new Map(
    states.map((state) => [state.inventory_id, state]),
  )
  return matchedItems.filter((match) => {
    const state = statesByInventoryId.get(String(match.source.inventory_id))
    return Boolean(state?.selected) && !match.disabled_reason
  })
}

export function groupMockImportItems(
  tenantId: string,
  matchedItems: MatchedMockBricklinkItem[],
): GroupedMockImport[] {
  const grouped = new Map<string, GroupedMockImport>()
  for (const match of matchedItems) {
    if (!match.catalog_part_id || !match.catalog_color_id) {
      continue
    }

    const identity = {
      tenant_id: tenantId,
      catalog_part_id: match.catalog_part_id,
      color_id: match.source.color_id,
      new_or_used: match.source.new_or_used,
      unit_price: match.source.unit_price,
    }
    const key = JSON.stringify(Object.values(identity))
    const group = grouped.get(key) ?? {
      key,
      ...identity,
      quantity: 0,
      positions: [],
      matches: [],
    }
    group.matches.push(match)
    group.quantity += match.source.quantity
    if (match.source.storage_position) {
      group.positions.push(match.source.storage_position)
    }
    grouped.set(key, group)
  }

  return [...grouped.values()].map((group) => ({
    ...group,
    positions: [...new Set(group.positions)].sort(),
  }))
}

export async function runCompensableBatch<T>(
  selectedItems: T[],
  run: MockBricklinkImportRun,
  updateRun: (
    runId: string,
    update: ImportRunUpdate,
  ) => Promise<MockBricklinkImportRun>,
  applyItem: (
    item: T,
    registerCompensation: (compensation: () => Promise<void>) => void,
  ) => Promise<unknown>,
) {
  const compensations: Array<() => Promise<void>> = []
  let completedCount = 0

  try {
    for (const item of selectedItems) {
      await applyItem(item, (compensation) => compensations.push(compensation))
      completedCount += 1
      await updateRun(run.id, { completed_count: completedCount })
    }

    const completedRun = await updateRun(run.id, {
      status: "completed",
      completed_count: completedCount,
    })
    return {
      processed_count: completedCount,
      run: completedRun,
    }
  } catch (error) {
    const failureMessage = getErrorMessage(error)
    const compensationFailures: string[] = []

    for (const compensate of compensations.reverse()) {
      try {
        await compensate()
      } catch (compensationError) {
        compensationFailures.push(getErrorMessage(compensationError))
      }
    }

    if (compensationFailures.length) {
      const rollbackFailureMessage = compensationFailures.join("; ")
      await updateRun(run.id, {
        status: "rollback_failed",
        completed_count: completedCount,
        failure_message: failureMessage,
        rollback_failure_message: rollbackFailureMessage,
      })
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Mock BrickLink import failed: ${failureMessage}. Compensation failed: ${rollbackFailureMessage}`,
      )
    }

    await updateRun(run.id, {
      status: "failed",
      completed_count: completedCount,
      failure_message: failureMessage,
      rollback_failure_message: null,
    })
    throw error
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}
