import {
  resolveProductCatalogImage,
  type CatalogImageService,
} from "./image-selection"

type ProductImage = {
  id?: string
  url?: string | null
}

export type CatalogProductImageSource = {
  metadata?: unknown
  thumbnail?: string | null
  images?: ProductImage[] | null
}

export type CatalogProductImageFields = {
  thumbnail: string
  images: { id?: string; url: string }[]
}

const isCatalogImageUrl = (url: string) =>
  url.startsWith("/catalog-images/") ||
  url.startsWith("/storefront/catalog-images/")

export async function resolveCatalogProductImageFields(
  catalog: CatalogImageService,
  product: CatalogProductImageSource,
): Promise<CatalogProductImageFields | undefined> {
  const hasCustomThumbnail =
    product.thumbnail && !isCatalogImageUrl(product.thumbnail)
  const hasCustomImage = (product.images ?? []).some((image) =>
    image.url ? !isCatalogImageUrl(image.url) : false,
  )
  if (hasCustomThumbnail || hasCustomImage) {
    return
  }

  const metadata =
    product.metadata &&
    typeof product.metadata === "object" &&
    !Array.isArray(product.metadata)
      ? (product.metadata as Record<string, unknown>)
      : undefined
  const { image } = await resolveProductCatalogImage(catalog, metadata)
  if (!image) {
    return
  }

  const url = `/catalog-images/${image.id}`
  const currentImage = (product.images ?? []).find(
    (candidate) => candidate.url && isCatalogImageUrl(candidate.url),
  )
  if (product.thumbnail === url && currentImage?.url === url) {
    return
  }

  return {
    thumbnail: url,
    images: [
      {
        ...(currentImage?.id ? { id: currentImage.id } : {}),
        url,
      },
    ],
  }
}
