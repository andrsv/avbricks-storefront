export type MockBricklinkReviewRecord = {
  inventory_id: string
  storage_position?: string | null
  source: {
    inventory_id: number
    item: { no: string; type: "PART" }
    color_id: number
    quantity: number
    unit_price: string
    new_or_used: "N" | "U"
    storage_position?: string | null
  }
  catalog_part_id: string | null
  catalog_color_id: string | null
  disabled_reason: string | null
  selected: boolean
  local: {
    product_id: string
    unit_price: string | null
    quantity: number | null
    currency_code: string
    managed_by_mock_import?: boolean
  } | null
  differences: Array<{
    field: "unit_price" | "quantity"
    source_value: string | number
    local_value: string | number | null
  }>
}

export type MockBricklinkLocalProductRecord = {
  inventory_id: string
  product_id: string
  title: string
  handle?: string
  local: MockBricklinkReviewRecord["local"]
  selected: boolean
  shared_channel_only: boolean
}

export type MockBricklinkRole = "master" | "slave"

export type MockBricklinkRunRecord = {
  id: string
  status: "running" | "completed" | "failed" | "rollback_failed"
  selected_count: number
  completed_count: number
  failure_message: string | null
  rollback_failure_message: string | null
  created_at?: Date | string
}

export function toMockBricklinkViewModel(
  items: MockBricklinkReviewRecord[],
  role: MockBricklinkRole,
  runs: MockBricklinkRunRecord[] = [],
  localProducts: MockBricklinkLocalProductRecord[] = [],
) {
  const recommendation =
    role === "master"
      ? "Update remote data from store data"
      : "Update store data from received mock data"

  const grouped = new Map<string, MockBricklinkReviewRecord[]>()
  for (const item of items) {
    const identity = JSON.stringify([
      item.catalog_part_id,
      item.catalog_color_id,
      item.source.color_id,
      item.source.new_or_used,
      item.source.unit_price,
    ])
    const group = grouped.get(identity) ?? []
    group.push(item)
    grouped.set(identity, group)
  }

  const rows = [...grouped.values()].map((records) => {
    const first = records[0]
    const inventoryIds = records.map((record) => record.inventory_id)
    const positions = [
      ...new Set(
        records
          .map(
            (record) =>
              record.storage_position ?? record.source.storage_position ?? null,
          )
          .filter((position): position is string => Boolean(position)),
      ),
    ].sort()
    const quantity = records.reduce(
      (total, record) => total + record.source.quantity,
      0,
    )
    const local = records.find((record) => record.local)?.local ?? null
    const differences: MockBricklinkReviewRecord["differences"] = []

    if (!local || local.unit_price !== first.source.unit_price) {
      differences.push({
        field: "unit_price",
        source_value: first.source.unit_price,
        local_value: local?.unit_price ?? null,
      })
    }
    if (!local || local.quantity !== quantity) {
      differences.push({
        field: "quantity",
        source_value: quantity,
        local_value: local?.quantity ?? null,
      })
    }

    return {
      ...first,
      inventory_ids: inventoryIds,
      source_lots: records.map((record) => ({
        inventory_id: record.inventory_id,
        quantity: record.source.quantity,
        storage_position:
          record.storage_position ?? record.source.storage_position ?? null,
      })),
      positions,
      source: { ...first.source, quantity },
      selected: records.every((record) => record.selected),
      local,
      differences,
      kind: first.disabled_reason
        ? ("disabled" as const)
        : local
          ? ("existing" as const)
          : ("add" as const),
      canSelect: Boolean(first.catalog_part_id) &&
        records.every((record) => !record.disabled_reason) &&
        (!local || local.managed_by_mock_import === true),
      differenceFields: differences.map((difference) => difference.field),
      disabledReason: records.find((record) => record.disabled_reason)
        ?.disabled_reason ?? null,
    }
  })

  return {
    role,
    recommendation,
    storeUpdateEnabled: true,
    remoteUpdateEnabled: false,
    rows,
    addRows: rows.filter((row) => row.kind === "add"),
    existingRows: rows.filter((row) => row.kind === "existing"),
    disabledRows: rows.filter((row) => row.kind === "disabled"),
    localOnlyRows: localProducts.map((product) => ({
      ...product,
      inventory_ids: [product.inventory_id],
      kind: "remove" as const,
      canSelect: true,
    })),
    runs: runs.map((run) => ({
      ...run,
      progress: `${run.completed_count}/${run.selected_count}`,
    })),
  }
}
