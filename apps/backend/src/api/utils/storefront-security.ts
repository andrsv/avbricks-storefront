import { createHmac, timingSafeEqual } from "node:crypto"
import { MedusaError } from "@medusajs/framework/utils"

type HeaderValues = Record<string, string | string[] | undefined>
type TenantCart = { metadata?: unknown } | null | undefined

export function signTenantHost(host: string, secret: string) {
  return createHmac("sha256", secret).update(host).digest("hex")
}

export function getTenantForwardedHost(headers: HeaderValues, secret: string | undefined) {
  const forwardedHost = headers["x-storefront-host"]
  const signature = headers["x-storefront-signature"]

  if (!secret || secret.length < 32) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "TENANT_CONTEXT_SIGNING_SECRET must contain at least 32 characters",
    )
  }

  if (typeof forwardedHost !== "string" || typeof signature !== "string") {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "A valid signed storefront host is required")
  }

  const expected = Buffer.from(signTenantHost(forwardedHost, secret), "hex")
  const received = Buffer.from(signature, "hex")
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "A valid signed storefront host is required")
  }

  return forwardedHost
}

export function assertTenantCart(cart: TenantCart, tenantId: string) {
  const metadata = cart?.metadata && typeof cart.metadata === "object"
    ? (cart.metadata as Record<string, unknown>)
    : undefined

  if (!metadata || metadata.tenant_id !== tenantId) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Cart was not found for this storefront")
  }
}

export function assertTenantProduct(linkedTenantId: string | undefined, tenantId: string) {
  if (!linkedTenantId || linkedTenantId !== tenantId) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product was not found for this storefront")
  }
}

export function assertPaymentsDisabled(): never {
  throw new MedusaError(
    MedusaError.Types.NOT_ALLOWED,
    "Payment authorization and capture are disabled until a provider is configured",
  )
}
