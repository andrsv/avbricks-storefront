import { readFile, realpath } from "node:fs/promises"
import { extname, isAbsolute, relative, resolve, sep } from "node:path"
import { MedusaError } from "@medusajs/framework/utils"

type CatalogImageAsset = {
  storage_key: string
  commercial_use: boolean
  attribution: string
}

type CatalogImageService = {
  retrieveCatalogImageAsset(id: string): Promise<CatalogImageAsset>
}

const contentTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
}

export async function readCatalogImage(
  catalog: CatalogImageService,
  id: string,
) {
  const storageDirectory = process.env.CATALOG_IMAGE_STORAGE_DIR
  if (!storageDirectory) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "Catalog image storage is not configured",
    )
  }

  const asset = await catalog.retrieveCatalogImageAsset(id)
  if (!asset.commercial_use || !asset.attribution.trim()) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Catalog image is not available",
    )
  }

  const root = await realpath(storageDirectory)
  const path = await realpath(resolve(root, asset.storage_key))
  const relativePath = relative(root, path)
  if (
    !relativePath ||
    relativePath === ".." ||
    relativePath.startsWith(`..${sep}`) ||
    isAbsolute(relativePath)
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Catalog image is not available",
    )
  }

  const contentType = contentTypes[extname(path).toLowerCase()]
  if (!contentType) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Catalog image format is not supported",
    )
  }

  return {
    content: await readFile(path),
    contentType,
  }
}
