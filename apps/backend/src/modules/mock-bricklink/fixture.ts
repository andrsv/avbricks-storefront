export type BricklinkCondition = "N" | "U"

export type MockBricklinkInventoryItem = {
  inventory_id: number
  item: {
    no: string
    type: "PART"
  }
  color_id: number
  quantity: number
  unit_price: string
  new_or_used: BricklinkCondition
  storage_position?: string | null
}

export type CatalogPartRecord = {
  id: string
  part_number: string
  name: string
}

export type CatalogColorRecord = {
  id: string
  rebrickable_id: number
}

export type MatchedMockBricklinkItem = {
  source: MockBricklinkInventoryItem
  catalog_part_id: string | null
  catalog_color_id: string | null
  disabled_reason: string | null
}

export const BRICKLINK_TO_REBRICKABLE_COLOR_ID: Readonly<
  Record<number, number>
> = {
  1: 15,
  3: 14,
  5: 4,
  6: 2,
  7: 1,
  11: 0,
  39: 3,
}

export const MOCK_BRICKLINK_UNMATCHED_PART_NUMBER = "MOCK-FAKE-PART"

export const MOCK_BRICKLINK_FIXTURE: readonly MockBricklinkInventoryItem[] = [
  makeItem(100001, "3001", 11, 4, "0.12", "N"),
  makeItem(100002, "3002", 7, 8, "0.08", "N"),
  makeItem(100003, "3003", 6, 6, "0.06", "N"),
  makeItem(100004, "3004", 39, 10, "0.04", "N"),
  makeItem(100005, "3005", 5, 12, "0.03", "N"),
  makeItem(100006, "3008", 3, 2, "0.35", "U"),
  makeItem(100007, "3010", 1, 5, "0.10", "N"),
  makeItem(100008, "3020", 11, 7, "0.09", "N"),
  makeItem(100009, "3021", 7, 3, "0.07", "N"),
  makeItem(100010, "3022", 6, 9, "0.05", "U"),
  makeItem(100011, "3023", 39, 11, "0.03", "N"),
  makeItem(100012, "3024", 5, 15, "0.02", "N"),
  makeItem(100013, "3028", 3, 1, "1.25", "U"),
  makeItem(100014, "3030", 1, 2, "0.42", "N"),
  makeItem(100015, "3031", 11, 4, "0.18", "N"),
  makeItem(100016, "3032", 7, 6, "0.15", "N"),
  makeItem(100017, "3034", 6, 3, "0.22", "U"),
  makeItem(100018, "3035", 39, 2, "0.31", "N"),
  makeItem(100019, "3036", 5, 5, "0.28", "N"),
  makeItem(100020, "3009", 11, 3, "0.11", "N"),
  makeItem(100021, "3622", 39, 5, "0.09", "N"),
  makeItem(199999, MOCK_BRICKLINK_UNMATCHED_PART_NUMBER, 11, 1, "9.99", "N"),
]

export function matchMockBricklinkFixture(
  catalogParts: CatalogPartRecord[],
  catalogColors: CatalogColorRecord[],
): MatchedMockBricklinkItem[] {
  const partsByNumber = new Map(
    catalogParts.map((part) => [part.part_number, part]),
  )
  const colorsByRebrickableId = new Map(
    catalogColors.map((color) => [color.rebrickable_id, color]),
  )

  return MOCK_BRICKLINK_FIXTURE.map((source) => {
    const mappedColorId =
      BRICKLINK_TO_REBRICKABLE_COLOR_ID[source.color_id]
    const part =
      source.item.type === "PART"
        ? partsByNumber.get(source.item.no)
        : undefined
    const color =
      mappedColorId === undefined
        ? undefined
        : colorsByRebrickableId.get(mappedColorId)
    const disabledReason = !part
      ? "No catalog part matches this BrickLink identity"
      : !color
        ? "BrickLink color has no catalog color mapping"
        : null

    return {
      source,
      catalog_part_id: part?.id ?? null,
      catalog_color_id: color?.id ?? null,
      disabled_reason: disabledReason,
    }
  })
}

function makeItem(
  inventoryId: number,
  partNumber: string,
  bricklinkColorId: number,
  quantity: number,
  unitPrice: string,
  condition: BricklinkCondition,
): MockBricklinkInventoryItem {
  return {
    inventory_id: inventoryId,
    item: {
      no: partNumber,
      type: "PART",
    },
    color_id: bricklinkColorId,
    quantity,
    unit_price: unitPrice,
    new_or_used: condition,
  }
}
