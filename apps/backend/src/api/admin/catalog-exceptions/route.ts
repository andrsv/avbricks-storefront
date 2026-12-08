import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { CATALOG_MODULE } from "../../../modules/catalog"
import type CatalogModuleService from "../../../modules/catalog/service"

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

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
): Promise<void> {
  requireAdminActor(req)
  const catalogService = req.scope.resolve<CatalogModuleService>(CATALOG_MODULE)
  const exceptions = await catalogService.listImportExceptions("held")

  res.status(200).json({ catalog_exceptions: exceptions })
}
