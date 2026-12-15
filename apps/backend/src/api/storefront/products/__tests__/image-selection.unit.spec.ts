import { expect, test } from "@jest/globals"
import {
  resolveProductCatalogImage,
  selectCatalogImageAsset,
} from "../image-selection"

const image = (
  id: string,
  rebrickable_color_id: number | null,
  commercial_use = true,
  attribution = "Rebrickable",
) => ({
  id,
  part_number: "3001",
  rebrickable_color_id,
  commercial_use,
  attribution,
})

test("selects the exact color asset before a generic image", () => {
  const selected = selectCatalogImageAsset(
    [image("generic", null), image("red", 5), image("blue", 6)],
    5,
  )

  expect(selected?.id).toBe("red")
})

test("uses a generic image when the product has no matching color asset", () => {
  const selected = selectCatalogImageAsset(
    [image("blue", 6), image("generic", null)],
    5,
  )

  expect(selected?.id).toBe("generic")
})

test("does not show another color or an asset without approved attribution", () => {
  const selected = selectCatalogImageAsset(
    [
      image("blue", 6),
      image("unattributed", 5, true, " "),
      image("unapproved", 5, false),
    ],
    5,
  )

  expect(selected).toBeUndefined()
})

test("resolves the catalog color ID before selecting the product image", async () => {
  const catalog = {
    listCatalogParts: async () => [
      {
        id: "part-3001",
        part_number: "3001",
        name: "Brick",
        source_import_id: "import-1",
      },
    ],
    listCatalogColors: async () => [{ rebrickable_id: 5 }],
    listCatalogImageAssets: async () => [
      image("generic", null),
      image("blue", 6),
      image("red", 5),
    ],
  }

  const result = await resolveProductCatalogImage(catalog, {
    catalog_part_number: "3001",
    catalog_color_id: "color-5",
  })

  expect(result.catalogPart?.part_number).toBe("3001")
  expect(result.image?.id).toBe("red")
})
