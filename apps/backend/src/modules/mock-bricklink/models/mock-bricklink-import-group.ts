import { model } from "@medusajs/framework/utils"

const MockBricklinkImportGroup = model
  .define("mock_bricklink_import_group", {
    id: model.id().primaryKey(),
    tenant_id: model.text(),
    catalog_part_id: model.text(),
    color_id: model.number(),
    new_or_used: model.enum(["N", "U"]),
    unit_price: model.text(),
    product_id: model.text().nullable(),
  })
  .indexes([
    {
      on: ["tenant_id"],
    },
    {
      on: [
        "tenant_id",
        "catalog_part_id",
        "color_id",
        "new_or_used",
        "unit_price",
      ],
      unique: true,
    },
  ])

export default MockBricklinkImportGroup
