import { model } from "@medusajs/framework/utils"

const CatalogColor = model.define("catalog_color", {
  id: model.id().primaryKey(),
  rebrickable_id: model.number().unique(),
  name: model.text(),
  rgb: model.text(),
  is_transparent: model.boolean(),
  source_import_id: model.text(),
})

export default CatalogColor
