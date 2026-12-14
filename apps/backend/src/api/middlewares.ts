import {
  authenticate,
  defineMiddlewares,
  type MedusaRequestHandler,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { TENANT_MODULE } from "../modules/tenant"
import TenantModuleService from "../modules/tenant/service"
import { assertPaymentsDisabled, assertTenantCart, assertTenantProduct, getTenantForwardedHost } from "./utils/storefront-security"
import { getTenantContext, resolveTenantFromHost } from "./utils/tenant-context"

const ACCEPT_INVITATION_PATH = "/seller/invitations/accept"

const attachTenantContext: MedusaRequestHandler = async (req, _res, next) => {
  try {
    if (req.path === "/store/regions") {
      next()
      return
    }

    const platformDomain = process.env.TENANT_PLATFORM_DOMAIN
    if (!platformDomain) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "TENANT_PLATFORM_DOMAIN must be configured")
    }

    const tenantService = req.scope.resolve<TenantModuleService>(TENANT_MODULE)
    const tenant = await resolveTenantFromHost(
      getTenantForwardedHost(req.headers, process.env.TENANT_CONTEXT_SIGNING_SECRET),
      platformDomain,
      (domain) => tenantService.getByDomain(domain),
    )
    Object.assign(req, { tenant })
    next()
  } catch (error) {
    next(error)
  }
}

const requireTenantMembership: MedusaRequestHandler = async (req, _res, next) => {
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
      throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Seller authentication is required")
    }

    const tenant = getTenantContext(req)
    const tenantService = req.scope.resolve<TenantModuleService>(TENANT_MODULE)
    await tenantService.assertMembership(authContext.auth_identity_id, tenant.id, ["owner", "staff"])
    next()
  } catch (error) {
    next(error)
  }
}

type CartRecord = {
  metadata?: unknown
  items?: Array<{ variant?: { product?: { tenant_link?: { tenant_id?: string } | null } | null } | null }>
}

const requireTenantCart: MedusaRequestHandler = async (req, _res, next) => {
  try {
    const tenant = getTenantContext(req)
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "cart",
      fields: ["id", "metadata", "items.variant.product.tenant_link.tenant_id"],
      filters: { id: req.params.id },
    })
    const cart = data[0] as CartRecord | undefined
    assertTenantCart(cart, tenant.id)
    for (const item of cart?.items ?? []) {
      assertTenantProduct(item.variant?.product?.tenant_link?.tenant_id, tenant.id)
    }
    next()
  } catch (error) {
    next(error)
  }
}

const secureCartBody = (body: unknown, tenantId: string) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return body
  const bodyRecord = body as Record<string, unknown>
  const metadata = bodyRecord.metadata && typeof bodyRecord.metadata === "object" && !Array.isArray(bodyRecord.metadata)
    ? (bodyRecord.metadata as Record<string, unknown>)
    : {}
  return { ...bodyRecord, metadata: { ...metadata, tenant_id: tenantId } }
}

const stampTenantOnCartCreation: MedusaRequestHandler = (req, _res, next) => {
  try {
    const tenant = getTenantContext(req)
    req.body = secureCartBody(req.body, tenant.id)
    if ("validatedBody" in req && req.validatedBody) Object.assign(req.validatedBody, req.body)
    next()
  } catch (error) {
    next(error)
  }
}

const preserveTenantOnCartUpdate: MedusaRequestHandler = (req, _res, next) => {
  try {
    const tenant = getTenantContext(req)
    req.body = secureCartBody(req.body, tenant.id)
    if ("validatedBody" in req && req.validatedBody) {
      Object.assign(req.validatedBody, secureCartBody(req.validatedBody, tenant.id))
    }
    next()
  } catch (error) {
    next(error)
  }
}

const requireTenantLineItem: MedusaRequestHandler = async (req, _res, next) => {
  try {
    const variantId = (req.body as Record<string, unknown>).variant_id
    if (typeof variantId !== "string") {
      next()
      return
    }
    const tenant = getTenantContext(req)
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "product_variant",
      fields: ["id", "product.tenant_link.tenant_id"],
      filters: { id: variantId },
    })
    const variant = data[0] as { product?: { tenant_link?: { tenant_id?: string } | null } | null } | undefined
    assertTenantProduct(variant?.product?.tenant_link?.tenant_id, tenant.id)
    next()
  } catch (error) {
    next(error)
  }
}

const rejectPaymentRequests: MedusaRequestHandler = (_req, _res, next) => {
  try {
    assertPaymentsDisabled()
  } catch (error) {
    next(error)
  }
}

const rejectGlobalProductAccess: MedusaRequestHandler = (_req, _res, next) => {
  next(new MedusaError(MedusaError.Types.NOT_FOUND, "Use the tenant-scoped storefront catalog"))
}

export default defineMiddlewares({
  routes: [
    { matcher: "/store/{*path}", middlewares: [attachTenantContext] },
    { matcher: "/storefront/{*path}", middlewares: [attachTenantContext] },
    {
      matcher: "/seller/{*path}",
      middlewares: [attachTenantContext, authenticate("seller", ["session", "bearer"], { allowUnregistered: true }), requireTenantMembership],
    },
    { method: ["POST"], matcher: "/store/carts", middlewares: [stampTenantOnCartCreation] },
    { method: ["POST"], matcher: "/store/carts/:id", middlewares: [requireTenantCart, preserveTenantOnCartUpdate] },
    { matcher: "/store/carts/:id", middlewares: [requireTenantCart] },
    { matcher: "/store/carts/:id/{*path}", middlewares: [requireTenantCart] },
    { method: ["POST"], matcher: "/store/carts/:id/line-items", middlewares: [requireTenantLineItem] },
    { method: ["POST"], matcher: "/store/carts/:id/complete", middlewares: [rejectPaymentRequests] },
    { method: ["POST"], matcher: "/store/carts/:id/payment-sessions", middlewares: [rejectPaymentRequests] },
    { method: ["POST"], matcher: "/store/carts/:id/payment-sessions/{*path}", middlewares: [rejectPaymentRequests] },
    { method: ["POST"], matcher: "/store/payment-collections", middlewares: [rejectPaymentRequests] },
    { method: ["POST"], matcher: "/store/payment-collections/:id", middlewares: [rejectPaymentRequests] },
    { method: ["POST"], matcher: "/store/payment-collections/:id/payment-sessions", middlewares: [rejectPaymentRequests] },
    { method: ["POST"], matcher: "/store/payment-collections/:id/{*path}", middlewares: [rejectPaymentRequests] },
    { method: ["POST"], matcher: "/store/payment-sessions/{*path}", middlewares: [rejectPaymentRequests] },
    { method: ["GET"], matcher: "/store/products", middlewares: [rejectGlobalProductAccess] },
    { method: ["GET"], matcher: "/store/products/:id", middlewares: [rejectGlobalProductAccess] },
    { method: ["POST"], matcher: "/store/search", middlewares: [rejectGlobalProductAccess] },
    { matcher: "/admin/tenants", method: ["POST"], middlewares: [authenticate("user", ["session", "bearer"]) ] },
    { matcher: "/admin/tenants/:id/invitations", method: ["POST"], middlewares: [authenticate("user", ["session", "bearer"]) ] },
    {
      matcher: "/admin/catalog-exceptions",
      method: ["GET"],
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
    {
      matcher: "/admin/catalog-exceptions/:id",
      method: ["PATCH"],
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
    {
      matcher: "/admin/mock-bricklink",
      method: ["GET", "POST"],
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
    {
      matcher: "/admin/mock-bricklink/{*path}",
      method: ["POST"],
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
  ],
})
