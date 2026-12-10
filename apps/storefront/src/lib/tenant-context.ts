export function getStorefrontRequestHost(headers: {
  get(name: string): string | null
}) {
  const host = headers.get("host")
  if (!host) {
    throw new Error("A storefront host is required for tenant-scoped requests")
  }

  return host
}

export function getLocalTenantRedirectUrl(
  requestUrl: URL,
  host: string | null,
  isDevelopment: boolean,
) {
  if (!isDevelopment || !host) {
    return
  }

  let hostUrl: URL
  try {
    hostUrl = new URL(`http://${host}`)
  } catch {
    return
  }

  if (
    hostUrl.hostname !== "localhost" ||
    hostUrl.username ||
    hostUrl.password ||
    hostUrl.pathname !== "/" ||
    hostUrl.search ||
    hostUrl.hash
  ) {
    return
  }

  const redirectUrl = new URL(requestUrl)
  redirectUrl.hostname = "shop.localhost"
  return redirectUrl
}

export async function createTenantForwardingHeaders(host: string) {
  const secret = process.env.TENANT_CONTEXT_SIGNING_SECRET
  if (!secret || secret.length < 32) {
    throw new Error("TENANT_CONTEXT_SIGNING_SECRET must contain at least 32 characters")
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(host))
  const encoded = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("")

  return {
    "x-storefront-host": host,
    "x-storefront-signature": encoded,
  }
}
