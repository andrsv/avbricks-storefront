import { model } from "@medusajs/framework/utils"

const Tenant = model.define("tenant", {
  id: model.id().primaryKey(),
  name: model.text(),
  slug: model.text().unique(),
  domain: model.text().unique(),
  status: model.enum(["active", "suspended"]).default("active"),
})

export default Tenant
