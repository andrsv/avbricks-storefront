import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { validateTenantDomain } from "../../utils/tenant-context"
import createTenantWorkflow from "../../../workflows/create-tenant"

const createTenantSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  domain: z.string().trim().min(1),
})

export async function POST(
  req: MedusaRequest,
  res: MedusaResponse,
): Promise<void> {
  const input = createTenantSchema.safeParse(req.body)
  if (!input.success) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Tenant name, slug, or domain is invalid",
    )
  }

  const platformDomain = process.env.TENANT_PLATFORM_DOMAIN
  if (!platformDomain) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "TENANT_PLATFORM_DOMAIN must be configured",
    )
  }

  const domain = validateTenantDomain(input.data.domain, platformDomain)
  const { result: tenant } = await createTenantWorkflow(req.scope).run({
    input: {
      name: input.data.name,
      slug: input.data.slug,
      domain,
      status: "active",
    },
  })

  res.status(201).json({ tenant })
}
