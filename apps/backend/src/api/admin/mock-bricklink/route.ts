import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import {
  mockBricklinkImportWorkflow,
  type MockBricklinkImportInput,
} from "../../../workflows/mock-bricklink-import"
import { TENANT_MODULE } from "../../../modules/tenant"
import TenantModuleService from "../../../modules/tenant/service"
import { MOCK_BRICKLINK_TENANT_SLUG } from "./config"

type RequestBody = {
  action?: unknown
  inventory_ids?: unknown
}

type ImportRouteRequest = AuthenticatedMedusaRequest<RequestBody>
type WorkflowResult = { result: unknown }

type RouteDependencies = {
  resolveTenantId: (req: ImportRouteRequest) => Promise<string>
  runWorkflow: (
    container: MedusaContainer,
    input: MockBricklinkImportInput,
  ) => Promise<WorkflowResult>
}

function requireAdminActor(req: ImportRouteRequest) {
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
}

const defaultDependencies: RouteDependencies = {
  async resolveTenantId(req) {
    const tenantService = req.scope.resolve<TenantModuleService>(TENANT_MODULE)
    const tenants = await tenantService.listTenants({
      slug: MOCK_BRICKLINK_TENANT_SLUG,
      status: "active",
    })
    const tenant = tenants[0]
    if (!tenant) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `The active demo tenant "${MOCK_BRICKLINK_TENANT_SLUG}" was not found`,
      )
    }
    return tenant.id
  },
  async runWorkflow(container, input) {
    return mockBricklinkImportWorkflow(container).run({ input })
  },
}

export function createMockBricklinkAdminHandlers(
  dependencies: RouteDependencies = defaultDependencies,
) {
  return {
    async preview(req: ImportRouteRequest, res: MedusaResponse) {
      requireAdminActor(req)
      const tenantId = await dependencies.resolveTenantId(req)
      const { result } = await dependencies.runWorkflow(req.scope, {
        tenant_id: tenantId,
        action: "preview",
      })
      res.status(200).json(result)
    },

    async updateSelection(req: ImportRouteRequest, res: MedusaResponse) {
      requireAdminActor(req)
      const body = req.body as RequestBody | undefined
      if (
        !Array.isArray(body?.inventory_ids) ||
        body.inventory_ids.some((id) => typeof id !== "string")
      ) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "inventory_ids must be an array of inventory_id strings",
        )
      }
      const tenantId = await dependencies.resolveTenantId(req)
      const { result } = await dependencies.runWorkflow(req.scope, {
        tenant_id: tenantId,
        action: "select",
        inventory_ids: body.inventory_ids as string[],
      })
      res.status(200).json(result)
    },

    async confirm(req: ImportRouteRequest, res: MedusaResponse) {
      requireAdminActor(req)
      const body = req.body as RequestBody | undefined
      if (body?.action === "remote_update") {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Remote BrickLink updates are disabled for this mock-only import",
        )
      }
      if (body?.action !== undefined && body.action !== "confirm") {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Confirmation action must be confirm",
        )
      }
      const tenantId = await dependencies.resolveTenantId(req)
      const { result } = await dependencies.runWorkflow(req.scope, {
        tenant_id: tenantId,
        action: "confirm",
      })
      res.status(200).json(result)
    },

    async reset(req: ImportRouteRequest, res: MedusaResponse) {
      requireAdminActor(req)
      const tenantId = await dependencies.resolveTenantId(req)
      const { result } = await dependencies.runWorkflow(req.scope, {
        tenant_id: tenantId,
        action: "reset",
      })
      res.status(200).json(result)
    },

    async history(req: ImportRouteRequest, res: MedusaResponse) {
      requireAdminActor(req)
      const tenantId = await dependencies.resolveTenantId(req)
      const { result } = await dependencies.runWorkflow(req.scope, {
        tenant_id: tenantId,
        action: "runs",
      })
      res.status(200).json(result)
    },

    async rejectRemoteUpdate(req: ImportRouteRequest) {
      requireAdminActor(req)
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Remote BrickLink updates are disabled for this mock-only import",
      )
    },
  }
}

const handlers = createMockBricklinkAdminHandlers()

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  await handlers.preview(req as ImportRouteRequest, res)
}

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  await handlers.confirm(req as ImportRouteRequest, res)
}

export type { ImportRouteRequest, RouteDependencies }
