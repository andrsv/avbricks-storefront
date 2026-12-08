import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { CATALOG_MODULE } from "../../../../modules/catalog"
import type CatalogModuleService from "../../../../modules/catalog/service"

const reviewSchema = z
  .object({
    action: z.enum(["reject", "resolve"]),
  })
  .strict()

function requireAdminActor(req: AuthenticatedMedusaRequest) {
  const authContext = req.auth_context
  if (
    !authContext ||
    authContext.actor_type !== "user" ||
    !authContext.actor_id
  ) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Authenticated Medusa Admin user access is required",
    )
  }

  return authContext.actor_id
}

type ReviewRequest = AuthenticatedMedusaRequest<
  z.infer<typeof reviewSchema>
>

export async function PATCH(
  req: ReviewRequest,
  res: MedusaResponse,
): Promise<void> {
  const actorId = requireAdminActor(req)
  const id = req.params.id
  if (!id) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "A catalog exception ID is required",
    )
  }

  const input = reviewSchema.safeParse(req.body)
  if (!input.success) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Action must be either reject or resolve",
    )
  }

  const catalogService = req.scope.resolve<CatalogModuleService>(CATALOG_MODULE)
  const exception = await catalogService.reviewImportException({
    exceptionId: id,
    actorId,
    action: input.data.action,
  })

  res.status(200).json({ catalog_exception: exception })
}
