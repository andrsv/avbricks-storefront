import { expect, test } from "@jest/globals"
import {
  resolveCatalogProductImageFields,
  type CatalogProductImageSource,
} from "../product-image-sync"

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
    {
      id: "red",
      part_number: "3001",
      rebrickable_color_id: 5,
      commercial_use: true,
      attribution: "Data sourced from Rebrickable.",
    },
  ],
}

const product: CatalogProductImageSource = {
  metadata: {
    catalog_part_number: "3001",
    catalog_color_id: "color-5",
  },
}

test("builds Admin thumbnail and image fields from the matching color asset", async () => {
  await expect(resolveCatalogProductImageFields(catalog, product)).resolves.toEqual({
    thumbnail: "/catalog-images/red",
    images: [{ url: "/catalog-images/red" }],
  })
})

test("does not replace a manually assigned product image", async () => {
  await expect(
    resolveCatalogProductImageFields(catalog, {
      ...product,
      thumbnail: "https://images.example.test/custom.png",
    }),
  ).resolves.toBeUndefined()
})

test("does not repeat an already synchronized catalog image", async () => {
  await expect(
    resolveCatalogProductImageFields(catalog, {
      ...product,
      thumbnail: "/catalog-images/red",
      images: [{ id: "img_1", url: "/catalog-images/red" }],
    }),
  ).resolves.toBeUndefined()
})
