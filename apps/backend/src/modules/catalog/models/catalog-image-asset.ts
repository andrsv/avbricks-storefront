import { model } from "@medusajs/framework/utils"

const CatalogImageAsset = model.define("catalog_image_asset", {
  id: model.id().primaryKey(),
  part_number: model.text(),
  rebrickable_color_id: model.number().nullable(),
  storage_key: model.text().unique(),
  source_url: model.text(),
  license: model.text(),
  license_url: model.text(),
  attribution: model.text(),
  commercial_use: model.boolean(),
  source_import_id: model.text(),
})

export default CatalogImageAsset
