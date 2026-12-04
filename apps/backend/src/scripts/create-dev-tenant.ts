import type { ExecArgs } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { TENANT_MODULE } from "../modules/tenant"
import TenantModuleService from "../modules/tenant/service"
import { validateTenantDomain } from "../api/utils/tenant-context"
import createTenantWorkflow from "../workflows/create-tenant"

export default async function createDevTenant({ container, args }: ExecArgs) {
  const platformDomain = process.env.TENANT_PLATFORM_DOMAIN
  if (!platformDomain) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "TENANT_PLATFORM_DOMAIN must be configured",
    )
  }

  const [name = "AV Bricks", slug = "avbricks", subdomain = "shop"] = args ?? []
  const domain = validateTenantDomain(
    `${subdomain}.${platformDomain}`,
    platformDomain,
  )

  const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
  const existing = await tenantService.getByDomain(domain)
  if (existing) {
    console.log(`Tenant already exists for ${domain}`)
    return
  }

  await createTenantWorkflow(container).run({
    input: { name, slug, domain, status: "active" },
  })
  console.log(`Created tenant "${name}" at ${domain}`)
}
