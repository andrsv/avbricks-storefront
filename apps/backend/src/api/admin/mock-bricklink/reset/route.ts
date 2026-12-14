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
  await handlers.reset(req as never, res)
}
