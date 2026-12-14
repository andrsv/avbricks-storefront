import type { ExecArgs } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { MOCK_BRICKLINK_TENANT_SLUG } from "../api/admin/mock-bricklink/config"
import { TENANT_MODULE } from "../modules/tenant"
import TenantModuleService from "../modules/tenant/service"
import { mockBricklinkImportWorkflow } from "../workflows/mock-bricklink-import"

export default async function resetMockBricklinkDemo({
  container,
}: ExecArgs) {
  const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
  const tenants = await tenantService.listTenants({
    slug: MOCK_BRICKLINK_TENANT_SLUG,
    status: "active",
  })
  const tenant = tenants[0]
  if (!tenant) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "The reusable mock BrickLink demo tenant was not found",
    )
  }

  await mockBricklinkImportWorkflow(container).run({
    input: { tenant_id: tenant.id, action: "reset" },
  })
}
