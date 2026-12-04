export const PRODUCT_INDEX_NAME = "product"

/**
 * The currencies the product index holds prices in, one field set each. Keep
 * in sync with `PRICE_CURRENCIES` in the backend's `src/search/product.ts`.
 */
export const SEARCH_PRICE_CURRENCIES = ["eur", "usd"]

export type PriceField =
  | "min_price"
  | "max_price"
  | "original_price"
  | "on_sale"

/**
 * The indexed currency to read prices in for a region. A region whose currency
 * the index doesn't hold falls back to the first one, so the listing still
 * shows a price rather than none.
 */
export const indexedCurrency = (currencyCode: string) => {
  const code = currencyCode.toLowerCase()
  return SEARCH_PRICE_CURRENCIES.includes(code)
    ? code
    : SEARCH_PRICE_CURRENCIES[0]
}

export const priceAttribute = (field: PriceField, currencyCode: string) =>
  `${field}_${indexedCurrency(currencyCode)}`

/**
 * Tenant-scoped client for the navbar search drawer. Empty queries still
 * request the first catalog page, matching InstantSearch initialization.
 */
type SearchRequest = {
  indexName: string
  params?: {
    query?: string
    hitsPerPage?: number
    page?: number
  }
}

type TenantSearchProduct = {
  id: string
  title: string | null
  handle: string | null
  thumbnail: string | null
}

const getCountryCode = () => {
  const countryCode = window.location.pathname.split("/").filter(Boolean)[0]
  if (!countryCode) {
    throw new Error("A storefront country code is required for tenant search")
  }

  return countryCode
}

export const searchClient = {
  async search(requests: SearchRequest[]) {
    const results = await Promise.all(
      requests.map(async ({ params = {} }) => {
        const query = params.query ?? ""
        const hitsPerPage = Math.min(Math.max(params.hitsPerPage ?? 12, 1), 100)
        const page = Math.max(params.page ?? 0, 0)
        const offset = page * hitsPerPage
        const searchParams = new URLSearchParams({
          countryCode: getCountryCode(),
          q: query,
          limit: String(hitsPerPage),
          offset: String(offset),
        })
        const response = await fetch(`/api/storefront/search?${searchParams}`, {
          cache: "no-store",
        })

        if (!response.ok) {
          throw new Error(`Tenant search failed (${response.status})`)
        }

        const { products, count } = (await response.json()) as {
          products: TenantSearchProduct[]
          count: number
        }
        const hits = products.map(({ id, title, handle, thumbnail }, index) => ({
          objectID: id,
          __position: offset + index + 1,
          title,
          handle,
          thumbnail,
        }))

        return {
          hits,
          nbHits: count,
          page,
          nbPages: Math.ceil(count / hitsPerPage),
          hitsPerPage,
          processingTimeMS: 0,
          query,
          params: searchParams.toString(),
          exhaustiveNbHits: true,
        }
      }),
    )

    return { results }
  },
}
