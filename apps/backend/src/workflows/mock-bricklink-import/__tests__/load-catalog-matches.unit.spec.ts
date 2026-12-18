import { expect, test } from "@jest/globals"
import {
  BRICKLINK_TO_REBRICKABLE_COLOR_ID,
  MOCK_BRICKLINK_FIXTURE,
} from "../../../modules/mock-bricklink/fixture"
import { loadCatalogMatches } from "../index"

const catalog = {
  listCatalogParts: async () =>
    MOCK_BRICKLINK_FIXTURE.filter(
      (item) => item.item.no !== "MOCK-FAKE-PART",
    ).map((item) => ({
      id: `catalog_${item.item.no}`,
      part_number: item.item.no,
      name: `Part ${item.item.no}`,
    })),
  listCatalogColors: async () =>
    [...new Set(Object.values(BRICKLINK_TO_REBRICKABLE_COLOR_ID))].map(
      (rebrickable_id) => ({
        id: `color_${rebrickable_id}`,
        rebrickable_id,
      }),
    ),
}

test("accepts every valid product in the fixed fixture", async () => {
  const matches = await loadCatalogMatches(catalog)

  expect(matches).toHaveLength(22)
  expect(matches.filter((item) => !item.disabled_reason)).toHaveLength(21)
})
