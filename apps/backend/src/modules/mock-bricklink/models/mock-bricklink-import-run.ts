import { model } from "@medusajs/framework/utils"

const MockBricklinkImportRun = model
  .define("mock_bricklink_import_run", {
    id: model.id().primaryKey(),
    tenant_id: model.text(),
    status: model
      .enum(["running", "completed", "failed", "rollback_failed"])
      .default("running"),
    selected_count: model.number().default(0),
    completed_count: model.number().default(0),
    failure_message: model.text().nullable(),
    rollback_failure_message: model.text().nullable(),
  })
  .indexes([
    {
      on: ["tenant_id", "created_at"],
    },
  ])

export default MockBricklinkImportRun
