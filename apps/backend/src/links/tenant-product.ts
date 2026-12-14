import { defineLink } from "@medusajs/framework/utils"
import ProductModule from "@medusajs/medusa/product"
import TenantModule from "../modules/tenant"

export default defineLink(
  {
    linkable: ProductModule.linkable.product,
    // Tenant exposes its Products as a list; each Product has one owner.
    isList: true,
  },
  TenantModule.linkable.tenant,
)
