import { model } from "@medusajs/framework/utils"

const CatalogImport = model.define("catalog_import", {
  id: model.id().primaryKey(),
  source_name: model.text(),
  source_url: model.text(),
  retrieved_at: model.dateTime(),
  source_version: model.text(),
  source_hash: model.text(),
  license: model.text(),
  attribution: model.text(),
  imported_count: model.number(),
  updated_count: model.number(),
  held_count: model.number(),
  rejected_count: model.number(),
  unmatched_count: model.number(),
})

export default CatalogImport
