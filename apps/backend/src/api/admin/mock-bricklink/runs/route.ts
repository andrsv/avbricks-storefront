import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { createMockBricklinkAdminHandlers } from "../route"

const handlers = createMockBricklinkAdminHandlers()

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  await handlers.history(req as never, res)
}
