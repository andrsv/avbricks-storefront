import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { createMockBricklinkAdminHandlers } from "../route"

const handlers = createMockBricklinkAdminHandlers()

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  await handlers.updateSelection(req as never, res)
}
