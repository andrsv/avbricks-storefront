import type { MedusaRequest } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"

export type TenantContext = {
  id: string
  slug: string
  domain: string
}

type TenantLookup = (domain: string) => Promise<TenantContext | null>

function normalizeHostname(value: string, allowPort = true) {
  if (
    !value ||
    value !== value.trim() ||
    /[/\\?#@]/.test(value) ||
    (!allowPort && value.includes(":"))
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No tenant is registered for this host",
    )
  }

  let parsed: URL
  try {
    parsed = new URL(`http://${value}`)
  } catch {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No tenant is registered for this host",
    )
  }

  if (
    parsed.username ||
    parsed.password ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No tenant is registered for this host",
    )
  }
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "")

  const isDnsHostname =
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(
      hostname,
    )
  if (hostname.length > 253 || (hostname !== "localhost" && !isDnsHostname)) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No tenant is registered for this host",
    )
  }

  return hostname
}

export function validateTenantDomain(domain: string, platformDomain: string) {
  const normalizedDomain = normalizeHostname(domain, false)
  const normalizedPlatformDomain = normalizeHostname(platformDomain, false)
  if (
    normalizedDomain === normalizedPlatformDomain ||
    !normalizedDomain.endsWith(`.${normalizedPlatformDomain}`)
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Tenant domains must be subdomains of the configured platform domain",
    )
  }

  return normalizedDomain
}

export async function resolveTenantFromHost(
  host: string | undefined,
  platformDomain: string,
  getByDomain: TenantLookup,
): Promise<TenantContext> {
  const normalizedPlatformDomain = normalizeHostname(platformDomain, false)
  if (!host) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No tenant is registered for this host",
    )
  }

  const hostname = normalizeHostname(host)
  if (
    hostname === normalizedPlatformDomain ||
    !hostname.endsWith(`.${normalizedPlatformDomain}`)
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No tenant is registered for this host",
    )
  }

  const tenant = await getByDomain(hostname)
  if (!tenant || tenant.domain !== hostname || !tenant.id || !tenant.slug) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No tenant is registered for this host",
    )
  }

  return {
    id: tenant.id,
    slug: tenant.slug,
    domain: tenant.domain,
  }
}

export function getTenantContext(req: MedusaRequest): TenantContext {
  if (!("tenant" in req)) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Tenant context is required for this request",
    )
  }

  const tenant = req.tenant
  if (
    !tenant ||
    typeof tenant !== "object" ||
    !("id" in tenant) ||
    !("slug" in tenant) ||
    !("domain" in tenant) ||
    typeof tenant.id !== "string" ||
    typeof tenant.slug !== "string" ||
    typeof tenant.domain !== "string"
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Tenant context is required for this request",
    )
  }

  return {
    id: tenant.id,
    slug: tenant.slug,
    domain: tenant.domain,
  }
}
