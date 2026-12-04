import { createTenantForwardingHeaders } from "./tenant-context"

const supportedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
])

export async function proxyCatalogImage(id: string, host: string | null) {
  const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  if (!backendUrl) {
    throw new Error("NEXT_PUBLIC_MEDUSA_BACKEND_URL must be configured")
  }
  if (!host) {
    throw new Error("A storefront host is required for catalog image requests")
  }

  const url = new URL(
    `/storefront/catalog-images/${encodeURIComponent(id)}`,
    backendUrl,
  )
  const upstream = await fetch(url, {
    method: "GET",
    headers: await createTenantForwardingHeaders(host),
    cache: "no-store",
  })

  if (!upstream.ok) {
    return new Response(null, { status: upstream.status })
  }

  const contentType = upstream.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase()
  if (!contentType || !supportedImageTypes.has(contentType)) {
    return new Response(null, { status: 502 })
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  })
}
