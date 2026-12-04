import { Text } from "@modules/common/components/ui"
import type { TenantStoreProduct } from "@lib/data/products"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "../thumbnail"

export default async function ProductPreview({
  product,
  isFeatured,
}: {
  product: TenantStoreProduct
  isFeatured?: boolean
  region: import("@medusajs/types").HttpTypes.StoreRegion
}) {
  return (
    <LocalizedClientLink href={`/products/${product.handle}`} className="group">
      <div data-testid="product-wrapper">
        <Thumbnail
          thumbnail={product.thumbnail}
          images={product.images}
          alt={product.title}
          size="full"
          isFeatured={isFeatured}
        />
        <div className="mt-4">
          <Text className="text-ui-fg-subtle" data-testid="product-title">
            {product.title}
          </Text>
          {product.catalogAttribution && (
            <p className="mt-1 text-xs text-ui-fg-muted">
              Catalog attribution: {product.catalogAttribution}
            </p>
          )}
        </div>
      </div>
    </LocalizedClientLink>
  )
}
