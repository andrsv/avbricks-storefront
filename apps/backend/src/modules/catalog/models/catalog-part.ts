import { model } from "@medusajs/framework/utils"

const CatalogPart = model.define("catalog_part", {
  id: model.id().primaryKey(),
  part_number: model.text().unique(),
  name: model.text(),
  category_id: model.text(),
  category_name: model.text(),
  source_import_id: model.text(),
})

export default CatalogPart
