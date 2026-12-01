import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import createTenantInvitationWorkflow from "../../../../../workflows/create-tenant-invitation"

const createInvitationSchema = z.object({
  email: z.string().trim().email().max(254),
  role: z.enum(["owner", "staff"]).default("staff"),
})

type InvitationRequest = MedusaRequest<z.infer<typeof createInvitationSchema>>

export async function POST(
  req: InvitationRequest,
  res: MedusaResponse,
): Promise<void> {
  const input = createInvitationSchema.safeParse(req.body)
  if (!input.success) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Invitation email or role is invalid",
    )
  }

  const { result } = await createTenantInvitationWorkflow(req.scope).run({
    input: {
      tenantId: req.params.id,
      email: input.data.email,
      role: input.data.role,
    },
  })

  res.status(201).json(result)
}
