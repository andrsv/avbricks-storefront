import { model } from "@medusajs/framework/utils"

const TenantInvitation = model
  .define("tenant_invitation", {
    id: model.id().primaryKey(),
    tenant_id: model.text().index(),
    email: model.text().index(),
    role: model.enum(["owner", "staff"]),
    token_hash: model.text().unique(),
    expires_at: model.dateTime(),
    accepted_at: model.dateTime().nullable(),
  })
  .indexes([
    {
      on: ["tenant_id", "email"],
    },
  ])

export default TenantInvitation
