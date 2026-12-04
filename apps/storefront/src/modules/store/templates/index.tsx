import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import ProductPreview from "@modules/products/components/product-preview"
import { Pagination } from "@modules/store/components/pagination"
import SearchForm from "@modules/search/components/search-form"

const PRODUCT_LIMIT = 24

const StoreTemplate = async ({
  countryCode,
  page = 1,
}: {
  countryCode: string
  page?: number
}) => {
  const region = await getRegion(countryCode)
  if (!region) return null

  const { response } = await listProducts({
    pageParam: page,
    countryCode,
    queryParams: { limit: PRODUCT_LIMIT },
  })
  const totalPages = Math.ceil(response.count / PRODUCT_LIMIT)

  return (
    <div className="py-6 content-container" data-testid="category-container">
      <div className="mb-8 text-2xl-semi">
        <h1 data-testid="store-page-title">Loose parts</h1>
      </div>
      <SearchForm countryCode={countryCode} className="mb-8 max-w-xl" />
      {response.products.length ? (
        <ul className="grid grid-cols-2 w-full small:grid-cols-3 medium:grid-cols-4 gap-x-6 gap-y-8">
          {response.products.map((product) => (
            <li key={product.id}>
              <ProductPreview product={product} region={region} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ui-fg-subtle">No loose parts are available in this storefront yet.</p>
      )}
      {totalPages > 1 && <Pagination page={page} totalPages={totalPages} />}
      <p className="mt-8 text-small-regular text-ui-fg-subtle">
        Prices and availability will be confirmed after inventory synchronization.
      </p>
    </div>
  )
}

export default StoreTemplate
