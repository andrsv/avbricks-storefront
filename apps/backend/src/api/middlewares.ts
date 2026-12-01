import {
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  type MedusaRequestHandler,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type { MedusaRequest } from "@medusajs/framework/http"
import { TENANT_MODULE } from "../modules/tenant"
import TenantModuleService from "../modules/tenant/service"
import { getTenantContext, resolveTenantFromHost } from "./utils/tenant-context"

const ACCEPT_INVITATION_PATH = "/seller/invitations/accept"

const attachTenantContext: MedusaRequestHandler = async (req, _res, next) => {
  try {
    const platformDomain = process.env.TENANT_PLATFORM_DOMAIN
    if (!platformDomain) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "TENANT_PLATFORM_DOMAIN must be configured",
      )
    }

    const tenantService = req.scope.resolve<TenantModuleService>(TENANT_MODULE)
    const tenant = await resolveTenantFromHost(
      req.headers.host,
      platformDomain,
      (domain) => tenantService.getByDomain(domain),
    )
    Object.assign(req, { tenant })
    next()
  } catch (error) {
    next(error)
  }
}

const requireTenantMembership: MedusaRequestHandler = async (
  req,
  _res,
  next,
) => {
  if (req.path === ACCEPT_INVITATION_PATH) {
    next()
    return
  }

  try {
    const authContext = "auth_context" in req ? req.auth_context : undefined
    if (
      !authContext ||
      typeof authContext !== "object" ||
      !("auth_identity_id" in authContext) ||
      typeof authContext.auth_identity_id !== "string" ||
      !authContext.auth_identity_id
    ) {
      throw new MedusaError(
        MedusaError.Types.UNAUTHORIZED,
        "Seller authentication is required",
      )
    }

    const tenant = getTenantContext(req)
    const tenantService = req.scope.resolve<TenantModuleService>(TENANT_MODULE)
    await tenantService.assertMembership(
      authContext.auth_identity_id,
      tenant.id,
      ["owner", "staff"],
    )
    next()
  } catch (error) {
    next(error)
  }
}

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/{*path}",
      middlewares: [attachTenantContext],
    },
    {
      matcher: "/seller/{*path}",
      middlewares: [
        attachTenantContext,
        authenticate("seller", ["session", "bearer"], {
          allowUnregistered: true,
        }),
        requireTenantMembership,
      ],
    },
    {
      method: ["POST"],
      matcher: "/store/search",
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    {
      matcher: "/admin/tenants",
      method: ["POST"],
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
    {
      matcher: "/admin/tenants/:id/invitations",
      method: ["POST"],
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
  ],
})
