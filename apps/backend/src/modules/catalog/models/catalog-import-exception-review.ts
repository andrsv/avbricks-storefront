import { model } from "@medusajs/framework/utils"

const CatalogImportExceptionReview = model.define(
  "catalog_import_exception_review",
  {
    id: model.id().primaryKey(),
    exception_id: model.text(),
    actor_id: model.text(),
    action: model.enum(["reject", "resolve"]),
    resulting_status: model.enum(["rejected", "resolved"]),
  },
)

export default CatalogImportExceptionReview
