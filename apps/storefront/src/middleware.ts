import { HttpTypes } from "@medusajs/types"
import { NextRequest, NextResponse } from "next/server"
import {
  createTenantForwardingHeaders,
  getLocalTenantRedirectUrl,
} from "@lib/tenant-context"

const BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
const PUBLISHABLE_API_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
const DEFAULT_REGION = process.env.NEXT_PUBLIC_DEFAULT_REGION || "dk"

const regionMapCache = {
  regionMap: new Map<string, HttpTypes.StoreRegion>(),
  regionMapUpdated: Date.now(),
}

async function getRegionMap(
  cacheId: string,
  tenantHeaders: Record<string, string>,
) {
  const { regionMap, regionMapUpdated } = regionMapCache

  if (!BACKEND_URL) {
    throw new Error("NEXT_PUBLIC_MEDUSA_BACKEND_URL must be configured")
  }

  if (
    !regionMap.keys().next().value ||
    regionMapUpdated < Date.now() - 3600 * 1000
  ) {
    const response = await fetch(`${BACKEND_URL}/store/regions`, {
      method: "GET",
      headers: {
        ...tenantHeaders,
        "x-publishable-api-key": PUBLISHABLE_API_KEY!,
      },
      next: {
        revalidate: 3600,
        tags: [`regions-${cacheId}`],
      },
      cache: "force-cache",
    })

    if (!response.ok) {
      throw new Error(`Backend returned ${response.status} while loading regions`)
    }

    const { regions } = await response.json()
    if (!regions?.length) {
      return new Map<string, HttpTypes.StoreRegion>()
    }

    regions.forEach((region: HttpTypes.StoreRegion) => {
      region.countries?.forEach((country) => {
        regionMapCache.regionMap.set(country.iso_2 ?? "", region)
      })
    })
    regionMapCache.regionMapUpdated = Date.now()
  }

  return regionMapCache.regionMap
}

async function getCountryCode(
  request: NextRequest,
  regionMap: Map<string, HttpTypes.StoreRegion>,
) {
  const urlCountryCode = request.nextUrl.pathname.split("/")[1]?.toLowerCase()
  if (urlCountryCode && regionMap.has(urlCountryCode)) return urlCountryCode
  if (regionMap.has(DEFAULT_REGION)) return DEFAULT_REGION
  return regionMap.keys().next().value
}

function getDownstreamHeaders(request: NextRequest, host: string, signature: string) {
  const headers = new Headers(request.headers)
  headers.set("x-storefront-host", host)
  headers.set("x-storefront-signature", signature)
  return headers
}

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host")
  const localTenantRedirect = getLocalTenantRedirectUrl(
    request.nextUrl,
    host,
    process.env.NODE_ENV === "development",
  )
  if (localTenantRedirect) {
    return NextResponse.redirect(localTenantRedirect)
  }

  if (!host || !BACKEND_URL) {
    return NextResponse.json({ error: "Storefront host could not be validated" }, { status: 503 })
  }

  let forwardedHeaders: Awaited<ReturnType<typeof createTenantForwardingHeaders>>
  try {
    forwardedHeaders = await createTenantForwardingHeaders(host)
  } catch {
    return NextResponse.json({ error: "Storefront host could not be validated" }, { status: 503 })
  }

  let tenantResponse: Response
  try {
    tenantResponse = await fetch(`${BACKEND_URL}/storefront/tenant`, {
      method: "GET",
      headers: forwardedHeaders,
      cache: "no-store",
    })
  } catch {
    return NextResponse.json({ error: "Storefront host validation is unavailable" }, { status: 503 })
  }
  if (!tenantResponse.ok) {
    const status = tenantResponse.status === 404 ? 404 : 503
    return NextResponse.json({ error: "No storefront is registered for this host" }, { status })
  }

  const downstreamHeaders = getDownstreamHeaders(
    request,
    host,
    forwardedHeaders["x-storefront-signature"],
  )
  const cacheIdCookie = request.cookies.get("_medusa_cache_id")
  const cacheId = cacheIdCookie?.value || crypto.randomUUID()
  const regionMap = await getRegionMap(cacheId, forwardedHeaders)
  const countryCode = await getCountryCode(request, regionMap)
  const country = countryCode || DEFAULT_REGION
  const firstPathSegment = request.nextUrl.pathname.split("/")[1]?.toLowerCase()
  const urlHasCountry = firstPathSegment === country.toLowerCase()
  const next = () => NextResponse.next({ request: { headers: downstreamHeaders } })

  if (urlHasCountry || request.nextUrl.pathname === "/") {
    const response = urlHasCountry
      ? next()
      : NextResponse.rewrite(new URL(`/${country}`, request.url), {
          request: { headers: downstreamHeaders },
        })
    if (!cacheIdCookie) {
      response.cookies.set("_medusa_cache_id", cacheId, {
        maxAge: 60 * 60 * 24,
      })
    }
    return response
  }

  const redirectPath = request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname
  const redirectUrl = `${request.nextUrl.origin}/${country}${redirectPath}${request.nextUrl.search}`
  return NextResponse.redirect(redirectUrl, 307)
}

export const config = {
  matcher: [
    "/((?!api|ucp|buy|storefront/catalog-images|_next/static|_next/image|favicon.ico|images|assets|png|svg|jpg|jpeg|gif|webp).*)",
  ],
}
