import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { getTenantContext } from "../../../utils/tenant-context"
import acceptTenantInvitationWorkflow from "../../../../workflows/accept-tenant-invitation"

const acceptInvitationSchema = z.object({
  invitation_id: z.string().min(1),
  token: z.string().min(1),
})

type AcceptInvitationRequest = AuthenticatedMedusaRequest<
  z.infer<typeof acceptInvitationSchema>
>

export async function POST(
  req: AcceptInvitationRequest,
  res: MedusaResponse,
): Promise<void> {
  const input = acceptInvitationSchema.parse(req.body)
  const email = req.auth_context.user_metadata.email
  if (typeof email !== "string") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "The seller authentication identity must include an email",
    )
  }

  const tenant = getTenantContext(req)
  const { result: membership } = await acceptTenantInvitationWorkflow(
    req.scope,
  ).run({
    input: {
      invitationId: input.invitation_id,
      tenantId: tenant.id,
      token: input.token,
      sellerId: req.auth_context.auth_identity_id,
      email,
    },
  })

  res.status(200).json({ membership })
}
