import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { TENANT_MODULE } from "../modules/tenant"
import TenantModuleService, {
  type MembershipRole,
} from "../modules/tenant/service"

type CreateTenantInvitationInput = {
  tenantId: string
  email: string
  role: MembershipRole
}

const createTenantInvitationStep = createStep(
  "create-tenant-invitation",
  async (input: CreateTenantInvitationInput, { container }) => {
    const tenantService = container.resolve<TenantModuleService>(TENANT_MODULE)
    const invitation = await tenantService.createInvitation(
      input.tenantId,
      input.email,
      input.role,
    )
    return new StepResponse(invitation)
  },
)

const createTenantInvitationWorkflow = createWorkflow(
  "create-tenant-invitation",
  (input: CreateTenantInvitationInput) => {
    const invitation = createTenantInvitationStep(input)
    return new WorkflowResponse(invitation)
  },
)

export default createTenantInvitationWorkflow
