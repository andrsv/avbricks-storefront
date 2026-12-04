export type TenantProductRecord = {
  id?: string
  title?: string
  handle?: string
  description?: string | null
  status?: string
  tenant_link?: { tenant_id?: string } | null
  collection_id?: string | null
  categories?: { id?: string }[]
  variants?: { id?: string; options?: { value?: string }[] }[]
}

export type TenantProductFilters = {
  ids?: readonly string[]
  handles?: readonly string[]
  variantIds?: readonly string[]
  collectionIds?: readonly string[]
  categoryIds?: readonly string[]
  optionValues?: readonly string[]
  query?: string
}

export function filterTenantProducts<T extends TenantProductRecord>(
  products: readonly T[],
  tenantId: string,
  filters: TenantProductFilters = {},
) {
  const query = filters.query?.trim().toLowerCase()

  return products.filter((product) => {
    if (product.status !== "published" || product.tenant_link?.tenant_id !== tenantId) {
      return false
    }
    if (filters.ids?.length && (!product.id || !filters.ids.includes(product.id))) {
      return false
    }
    if (filters.handles?.length && (!product.handle || !filters.handles.includes(product.handle))) {
      return false
    }
    if (filters.variantIds?.length && !product.variants?.some((variant) =>
      variant.id && filters.variantIds?.includes(variant.id)
    )) {
      return false
    }
    if (filters.collectionIds?.length &&
      (!product.collection_id || !filters.collectionIds.includes(product.collection_id))
    ) {
      return false
    }
    if (filters.categoryIds?.length && !product.categories?.some((category) =>
      category.id && filters.categoryIds?.includes(category.id)
    )) {
      return false
    }
    if (filters.optionValues?.length && !product.variants?.some((variant) =>
      variant.options?.some((option) => option.value && filters.optionValues?.includes(option.value))
    )) {
      return false
    }
    return !query || [product.title, product.handle, product.description ?? ""]
      .some((value) => value?.toLowerCase().includes(query))
  })
}
