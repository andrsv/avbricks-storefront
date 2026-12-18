import { model } from "@medusajs/framework/utils"

const MockBricklinkImportItem = model
  .define("mock_bricklink_import_item", {
    id: model.id().primaryKey(),
    tenant_id: model.text().index(),
    inventory_id: model.text(),
    catalog_part_id: model.text().nullable(),
    selected: model.boolean().default(false),
    disabled_reason: model.text().nullable(),
    product_id: model.text().nullable(),
    group_id: model.text().nullable(),
    storage_position: model.text().nullable(),
    removed_tenant_link: model.boolean().default(false),
    removed_sales_channel_id: model.text().nullable(),
  })
  .indexes([
    {
      on: ["group_id"],
    },
    {
      on: ["tenant_id", "inventory_id"],
      unique: true,
    },
  ])

export default MockBricklinkImportItem
