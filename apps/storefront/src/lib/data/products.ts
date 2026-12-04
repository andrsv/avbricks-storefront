"use server"

import { sdk } from "@lib/config"
import { OptionValueIds } from "@lib/util/product-option-filters"
import { sortProducts } from "@lib/util/sort-products"
import { HttpTypes } from "@medusajs/types"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import { getAuthHeaders } from "./cookies"
import { getRegion, retrieveRegion } from "./regions"

export type TenantStoreProduct = HttpTypes.StoreProduct & {
  catalogPartNumber?: string | null
  catalogPartName?: string | null
  catalogAttribution?: string | null
}

type ProductListQueryParams = (HttpTypes.FindParams &
  HttpTypes.StoreProductListParams) & {
  options?: string[]
  option_value_id?: string | string[]
  variant_id?: string | string[]
  q?: string
}

export const listProducts = async ({
  pageParam = 1,
  queryParams,
  countryCode,
  regionId,
}: {
  pageParam?: number
  queryParams?: ProductListQueryParams
  countryCode?: string
  regionId?: string
}): Promise<{
  response: { products: TenantStoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: ProductListQueryParams
}> => {
  if (!countryCode && !regionId) {
    throw new Error("Country code or region ID is required")
  }

  const limit = queryParams?.limit || 12
  const _pageParam = Math.max(pageParam, 1)
  const offset = queryParams?.offset ?? (_pageParam - 1) * limit
  const region = countryCode
    ? await getRegion(countryCode)
    : await retrieveRegion(regionId!)

  if (!region) {
    return { response: { products: [], count: 0 }, nextPage: null }
  }

  const { products, count } = await sdk.client.fetch<{
    products: TenantStoreProduct[]
    count: number
  }>("/storefront/products", {
    method: "GET",
    query: { limit, offset, ...queryParams },
    headers: await getAuthHeaders(),
    cache: "no-store",
  })
  const nextPage = count > offset + limit ? _pageParam + 1 : null

  return { response: { products, count }, nextPage, queryParams }
}

export const listProductsWithSort = async ({
  page = 0,
  queryParams,
  sortBy = "created_at",
  countryCode,
  optionValueIds,
}: {
  page?: number
  queryParams?: ProductListQueryParams
  sortBy?: SortOptions
  countryCode: string
  optionValueIds?: OptionValueIds
}): Promise<{
  response: { products: TenantStoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: ProductListQueryParams
}> => {
  const limit = queryParams?.limit || 12
  const optionFilters = Array.from(new Set((optionValueIds || []).filter(Boolean)))
  const { response: { products } } = await listProducts({
    pageParam: 1,
    queryParams: {
      ...queryParams,
      ...(optionFilters.length ? { option_value_id: optionFilters } : {}),
      limit: 100,
    },
    countryCode,
  })
  const sortedProducts = sortProducts(products, sortBy)
  const pageParam = (page - 1) * limit
  const filteredCount = products.length
  const nextPage = filteredCount > pageParam + limit ? pageParam + limit : null

  return {
    response: {
      products: sortedProducts.slice(pageParam, pageParam + limit),
      count: filteredCount,
    },
    nextPage,
    queryParams,
  }
}
