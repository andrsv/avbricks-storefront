import { model } from "@medusajs/framework/utils"

export const TENANT_SYNC_ROLES = ["master", "slave"] as const
export const DEFAULT_TENANT_SYNC_ROLE = "slave"

const Tenant = model.define("tenant", {
  id: model.id().primaryKey(),
  name: model.text(),
  slug: model.text().unique(),
  domain: model.text().unique(),
  status: model.enum(["active", "suspended"]).default("active"),
  sync_role: model
    .enum([...TENANT_SYNC_ROLES])
    .default(DEFAULT_TENANT_SYNC_ROLE),
})

export default Tenant
