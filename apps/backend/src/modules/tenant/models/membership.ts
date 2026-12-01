import { model } from "@medusajs/framework/utils"

const TenantMembership = model
  .define("tenant_membership", {
    id: model.id().primaryKey(),
    tenant_id: model.text().index(),
    seller_id: model.text().index(),
    role: model.enum(["owner", "staff"]),
    status: model.enum(["active", "suspended"]).default("active"),
  })
  .indexes([
    {
      on: ["tenant_id", "seller_id"],
      unique: true,
    },
  ])

export default TenantMembership
