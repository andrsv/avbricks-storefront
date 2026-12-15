import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CATALOG_MODULE } from "../../../../modules/catalog"
import CatalogModuleService from "../../../../modules/catalog/service"
import { getTenantContext } from "../../../utils/tenant-context"
import { readCatalogImage } from "../../../utils/catalog-image"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  getTenantContext(req)
  const catalog = req.scope.resolve<CatalogModuleService>(CATALOG_MODULE)
  const image = await readCatalogImage(catalog, req.params.id)
  res.setHeader("Content-Type", image.contentType)
  res.setHeader("X-Content-Type-Options", "nosniff")
  res.setHeader("Cache-Control", "public, max-age=3600")
  res.send(image.content)
}
