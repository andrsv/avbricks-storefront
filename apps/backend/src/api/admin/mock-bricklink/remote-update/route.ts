import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { createMockBricklinkAdminHandlers } from "../route"

const handlers = createMockBricklinkAdminHandlers()

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await handlers.rejectRemoteUpdate(req as never)
  res.status(204).end()
}
