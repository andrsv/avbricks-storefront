import { model } from "@medusajs/framework/utils"

const CatalogImportException = model.define("catalog_import_exception", {
  id: model.id().primaryKey(),
  catalog_import_id: model.text(),
  source_file: model.text(),
  source_row: model.number(),
  source_key: model.text(),
  source_version: model.text(),
  validation_reason: model.text(),
  status: model.enum(["held", "rejected", "resolved"]),
})

export default CatalogImportException
