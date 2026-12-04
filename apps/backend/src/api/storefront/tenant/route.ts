import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getTenantContext } from "../../utils/tenant-context"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const tenant = getTenantContext(req)
  res.json({ tenant: { id: tenant.id, slug: tenant.slug, domain: tenant.domain } })
}
