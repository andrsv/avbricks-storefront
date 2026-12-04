import { headers } from "next/headers"
import { listProducts } from "@lib/data/products"
import { listRegions } from "@lib/data/regions"
import { getSiteOrigin, listCountryCodes } from "@lib/util/site"
import type { MetadataRoute } from "next"

const STATIC_PATHS = [
  "",
  "/store",
  "/shipping",
  "/returns",
  "/terms",
  "/privacy",
  "/contact",
]
const PAGE_SIZE = 100

type Page<T> = { items: T[]; count: number }

async function listAll<T>(fetchPage: (offset: number) => Promise<Page<T>>) {
  const all: T[] = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { items, count } = await fetchPage(offset)
    all.push(...items)
    if (offset + PAGE_SIZE >= count || !items.length) {
      return all
    }
  }
}

type Entry = { handle?: string | null; updated_at?: string | Date | null }

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const requestHeaders = await headers()
  const host = requestHeaders.get("x-storefront-host") ?? requestHeaders.get("host")
  const protocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0].trim()
  const origin = host
    ? `${protocol === "http" ? "http" : "https"}://${host}`
    : await getSiteOrigin()
  const regions = await listRegions()
  const countryCodes = listCountryCodes(regions)
  const countryCode = countryCodes[0]
  const products = countryCode
    ? await listAll<Entry>(async (offset) => {
        const { response } = await listProducts({
          countryCode,
          queryParams: { limit: PAGE_SIZE, offset },
        })
        return { items: response.products, count: response.count }
      })
    : []

  const toEntries = (base: string, prefix: string, items: Entry[]) =>
    items
      .filter((item) => item.handle)
      .map((item) => ({
        url: `${base}/${prefix}/${item.handle}`,
        lastModified: item.updated_at ? new Date(item.updated_at) : undefined,
      }))

  return listCountryCodes(regions).flatMap((countryCode) => {
    const base = `${origin}/${countryCode}`
    return [
      ...STATIC_PATHS.map((path) => ({ url: `${base}${path}` })),
      ...toEntries(base, "products", products),
    ]
  })
}
