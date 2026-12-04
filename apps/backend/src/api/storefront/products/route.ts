import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { CATALOG_MODULE } from "../../../modules/catalog"
import CatalogModuleService from "../../../modules/catalog/service"
import { getTenantContext } from "../../utils/tenant-context"
import { filterTenantProducts } from "../../utils/tenant-products"

type CatalogImage = {
  id: string
  part_number: string
  attribution: string
  commercial_use: boolean
}

type ProductRecord = {
  id: string
  title: string
  handle: string
  description?: string | null
  status: string
  metadata?: unknown
  tenant_link?: { tenant_id?: string } | null
  collection_id?: string | null
  categories?: { id?: string }[]
  variants?: { id?: string; options?: { value?: string }[] }[]
  options?: unknown[]
}

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined

const queryString = (value: unknown, name: string) => {
  if (value === undefined) return undefined
  if (typeof value !== "string") {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `${name} must be a string`)
  }
  return value
}

const queryStrings = (value: unknown, name: string) => {
  if (value === undefined) return []
  const values = Array.isArray(value) ? value : [value]
  if (values.some((entry) => typeof entry !== "string")) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `${name} must contain strings`)
  }
  return values as string[]
}

const queryNumber = (value: unknown, fallback: number, name: string, maximum: number) => {
  if (value === undefined) return fallback
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `${name} must be a non-negative integer`)
  }
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed > maximum) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `${name} is out of range`)
  }
  return parsed
}

const decorateProduct = async (
  product: ProductRecord,
  catalog: CatalogModuleService,
) => {
  const metadata = record(product.metadata)
  const partNumber = metadata?.catalog_part_number
  const catalogParts = typeof partNumber === "string"
    ? await catalog.listCatalogParts({ part_number: [partNumber] })
    : []
  const catalogPart = catalogParts[0]
  const assets = catalogPart
    ? await catalog.listCatalogImageAssets({ part_number: [catalogPart.part_number] })
    : []
  const image = assets.find((asset: CatalogImage) =>
    asset.commercial_use && Boolean(asset.attribution.trim())
  )
  const imports = catalogPart
    ? await catalog.listCatalogImports({ id: [catalogPart.source_import_id] })
    : []
  const attribution = image?.attribution ?? imports[0]?.attribution ?? null
  const thumbnail = image ? `/storefront/catalog-images/${image.id}` : null

  return {
    id: product.id,
    title: product.title,
    handle: product.handle,
    description: product.description ?? null,
    thumbnail,
    images: image ? [{ id: image.id, url: `/storefront/catalog-images/${image.id}` }] : [],
    variants: product.variants ?? [],
    options: product.options ?? [],
    catalogPartNumber: catalogPart?.part_number ?? null,
    catalogPartName: catalogPart?.name ?? null,
    catalogAttribution: attribution,
  }
}

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const tenant = getTenantContext(req)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "tenant",
    fields: [
      "products.id",
      "products.title",
      "products.handle",
      "products.description",
      "products.collection_id",
      "products.categories.id",
      "products.status",
      "products.metadata",
      "products.tenant_link.tenant_id",
      "products.variants.id",
      "products.variants.title",
      "products.variants.options.option_id",
      "products.variants.options.value",
      "products.options.id",
      "products.options.title",
      "products.options.values.value",
    ],
    filters: { id: tenant.id },
  })

  const tenantRecord = data[0] as { products?: ProductRecord[] } | undefined
  const products = filterTenantProducts(tenantRecord?.products ?? [], tenant.id, {
    ids: queryStrings(req.query.id, "id"),
    handles: queryStrings(req.query.handle, "handle"),
    variantIds: queryStrings(req.query.variant_id, "variant_id"),
    collectionIds: queryStrings(req.query.collection_id, "collection_id"),
    categoryIds: queryStrings(req.query.category_id, "category_id"),
    optionValues: queryStrings(req.query.option_value_id, "option_value_id"),
    query: queryString(req.query.q, "q"),
  })
  const offset = queryNumber(req.query.offset, 0, "offset", 100000)
  const limit = queryNumber(req.query.limit, 12, "limit", 100)
  const catalog = req.scope.resolve<CatalogModuleService>(CATALOG_MODULE)
  const page = await Promise.all(
    products.slice(offset, offset + limit).map((product) => decorateProduct(product, catalog)),
  )

  res.json({ products: page, count: products.length, offset, limit })
}
