import { readFile, realpath } from "node:fs/promises"
import { extname, isAbsolute, relative, resolve, sep } from "node:path"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CATALOG_MODULE } from "../../../../modules/catalog"
import CatalogModuleService from "../../../../modules/catalog/service"
import { getTenantContext } from "../../../utils/tenant-context"
import { MedusaError } from "@medusajs/framework/utils"

const contentTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
}

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  getTenantContext(req)
  const storageDirectory = process.env.CATALOG_IMAGE_STORAGE_DIR
  if (!storageDirectory) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Catalog image storage is not configured")
  }

  const catalog = req.scope.resolve<CatalogModuleService>(CATALOG_MODULE)
  const asset = await catalog.retrieveCatalogImageAsset(req.params.id)
  if (!asset.commercial_use || !asset.attribution.trim()) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Catalog image is not available")
  }

  const root = await realpath(storageDirectory)
  const path = await realpath(resolve(root, asset.storage_key))
  const relativePath = relative(root, path)
  if (!relativePath || relativePath === ".." || relativePath.startsWith(`..${sep}`) || isAbsolute(relativePath)) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Catalog image is not available")
  }

  const contentType = contentTypes[extname(path).toLowerCase()]
  if (!contentType) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Catalog image format is not supported")
  }

  const content = await readFile(path)
  res.setHeader("Content-Type", contentType)
  res.setHeader("X-Content-Type-Options", "nosniff")
  res.setHeader("Cache-Control", "public, max-age=3600")
  res.send(content)
}
