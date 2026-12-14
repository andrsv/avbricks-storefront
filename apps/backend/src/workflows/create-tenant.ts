import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { TENANT_MODULE } from "../modules/tenant"
import TenantModuleService from "../modules/tenant/service"

type CreateTenantInput = {
  name: string
  slug: string
  domain: string
  status: "active"
  sync_role?: "master" | "slave"
}

const createTenantStep = createStep(
  "create-tenant",
  async (input: CreateTenantInput, { container }) => {
    const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
    const tenant = await tenantService.createTenants(input)
    return new StepResponse(tenant)
  },
)

const createTenantWorkflow = createWorkflow(
  "create-tenant",
  (input: CreateTenantInput) => {
    const tenant = createTenantStep(input)
    return new WorkflowResponse(tenant)
  },
)

export default createTenantWorkflow
