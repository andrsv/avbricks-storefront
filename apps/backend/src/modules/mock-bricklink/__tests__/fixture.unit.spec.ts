import { expect, test } from "@jest/globals"
import {
  BRICKLINK_TO_REBRICKABLE_COLOR_ID,
  MOCK_BRICKLINK_FIXTURE,
  matchMockBricklinkFixture,
} from "../fixture"

const catalogParts = MOCK_BRICKLINK_FIXTURE.filter(
  (item) => item.item.no !== "MOCK-FAKE-PART",
).map((item) => ({
  id: `catalog_${item.item.no}`,
  part_number: item.item.no,
  name: `Part ${item.item.no}`,
}))

const catalogColors = Object.values(BRICKLINK_TO_REBRICKABLE_COLOR_ID).map(
  (rebrickable_id) => ({
    id: `color_${rebrickable_id}`,
    rebrickable_id,
  }),
)

test("provides 20 BrickLink-shaped records with stable inventory identities", () => {
  expect(MOCK_BRICKLINK_FIXTURE).toHaveLength(20)
  expect(new Set(MOCK_BRICKLINK_FIXTURE.map((item) => item.inventory_id)).size).toBe(20)

  for (const item of MOCK_BRICKLINK_FIXTURE) {
    expect(item.inventory_id).toEqual(expect.any(Number))
    expect(item.item).toEqual({
      no: expect.any(String),
      type: "PART",
    })
    expect(item.color_id).toEqual(expect.any(Number))
    expect(item.quantity).toEqual(expect.any(Number))
    expect(item.unit_price).toMatch(/^\d+\.\d{2}$/)
    expect(["N", "U"]).toContain(item.new_or_used)
  }
})

test("matches exactly 19 catalog parts and maps BrickLink colors explicitly", () => {
  const matched = matchMockBricklinkFixture(catalogParts, catalogColors)

  expect(matched.filter((item) => !item.disabled_reason)).toHaveLength(19)
  expect(matched.filter((item) => item.disabled_reason)).toHaveLength(1)
  expect(matched[0]).toMatchObject({
    catalog_part_id: "catalog_3001",
    catalog_color_id: "color_0",
    disabled_reason: null,
  })
})

test("keeps the deliberately fake inventory identity disabled and unmatched", () => {
  const fake = matchMockBricklinkFixture(catalogParts, catalogColors).find(
    (item) => item.source.item.no === "MOCK-FAKE-PART",
  )

  expect(fake).toMatchObject({
    source: { inventory_id: 199999 },
    catalog_part_id: null,
    catalog_color_id: "color_0",
    disabled_reason: "No catalog part matches this BrickLink identity",
  })
})

test("disables a matched part when its explicit color mapping is unavailable", () => {
  const matched = matchMockBricklinkFixture(catalogParts, [])

  expect(matched[0]).toMatchObject({
    catalog_part_id: "catalog_3001",
    catalog_color_id: null,
    disabled_reason: "BrickLink color has no catalog color mapping",
  })
})
