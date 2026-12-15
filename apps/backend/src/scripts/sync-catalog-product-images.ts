import type {
  ExecArgs,
  IProductModuleService,
} from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import { CATALOG_MODULE } from "../modules/catalog"
import CatalogModuleService from "../modules/catalog/service"
import { resolveCatalogProductImageFields } from "../modules/catalog/product-image-sync"

const PAGE_SIZE = 100

export default async function syncCatalogProductImages({
  container,
}: ExecArgs) {
  const productService = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const catalog = container.resolve<CatalogModuleService>(CATALOG_MODULE)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER) as {
    info: (message: string) => void
  }

  let scanned = 0
  let updated = 0
  let total = 0

  while (true) {
    const [products, count] = await productService.listAndCountProducts(
      {},
      {
        order: { id: "ASC" },
        relations: ["images"],
        skip: scanned,
        take: PAGE_SIZE,
      },
    )
    total = count
    if (!products.length) {
      break
    }

    const updates = []
    for (const product of products) {
      const imageFields = await resolveCatalogProductImageFields(catalog, product)
      if (imageFields) {
        updates.push({ id: product.id, ...imageFields })
      }
    }

    if (updates.length) {
      await updateProductsWorkflow(container).run({
        input: { products: updates },
      })
      updated += updates.length
    }

    scanned += products.length
    if (scanned >= count) {
      break
    }
  }

  logger.info(
    JSON.stringify({
      productsScanned: scanned,
      productsWithImagesUpdated: updated,
      totalProducts: total,
    }),
  )
}
