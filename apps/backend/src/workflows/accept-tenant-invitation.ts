import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { Modules } from "@medusajs/framework/utils"
import { TENANT_MODULE } from "../modules/tenant"
import TenantModuleService, {
  type AcceptInvitationInput,
} from "../modules/tenant/service"

type AcceptTenantInvitationInput = AcceptInvitationInput & {
  sellerId: string
}

const acceptTenantInvitationStep = createStep(
  "accept-tenant-invitation",
  async (input: AcceptTenantInvitationInput, { container }) => {
    const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
    const membership = await tenantService.acceptInvitation(input)
    const authModule = container.resolve(Modules.AUTH)
    await authModule.updateAuthIdentities({
      id: input.sellerId,
      app_metadata: {
        seller_id: input.sellerId,
      },
    })

    return new StepResponse(membership)
  },
)

const acceptTenantInvitationWorkflow = createWorkflow(
  "accept-tenant-invitation",
  (input: AcceptTenantInvitationInput) => {
    const membership = acceptTenantInvitationStep(input)
    return new WorkflowResponse(membership)
  },
)

export default acceptTenantInvitationWorkflow
