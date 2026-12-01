import type { Context } from "@medusajs/framework/types"
import {
  InjectTransactionManager,
  MedusaContext,
  MedusaService,
} from "@medusajs/framework/utils"
import CatalogColor from "./models/catalog-color"
import CatalogImageAsset from "./models/catalog-image-asset"
import CatalogImport from "./models/catalog-import"
import CatalogPart from "./models/catalog-part"
import {
  importCatalogSource,
  type CatalogImportInput,
} from "./importer"

type CatalogTransactionContext = Context

class CatalogModuleService extends MedusaService({
  CatalogPart,
  CatalogColor,
  CatalogImport,
  CatalogImageAsset,
}) {
  @InjectTransactionManager()
  async importCatalog(
    source: CatalogImportInput,
    @MedusaContext() sharedContext: CatalogTransactionContext = {},
  ) {
    return importCatalogSource(
      {
        listCatalogParts: ({ part_numbers }) =>
          this.listCatalogParts({ part_number: part_numbers }, {}, sharedContext),
        createCatalogParts: (rows) =>
          this.createCatalogParts(rows, sharedContext),
        updateCatalogParts: (rows) =>
          this.updateCatalogParts(rows, sharedContext),
        listCatalogColors: ({ rebrickable_ids }) =>
          this.listCatalogColors(
            { rebrickable_id: rebrickable_ids },
            {},
            sharedContext,
          ),
        createCatalogColors: (rows) =>
          this.createCatalogColors(rows, sharedContext),
        updateCatalogColors: (rows) =>
          this.updateCatalogColors(rows, sharedContext),
        listCatalogImageAssets: ({ storage_keys }) =>
          this.listCatalogImageAssets(
            { storage_key: storage_keys },
            {},
            sharedContext,
          ),
        createCatalogImageAssets: (rows) =>
          this.createCatalogImageAssets(rows, sharedContext),
        updateCatalogImageAssets: (rows) =>
          this.updateCatalogImageAssets(rows, sharedContext),
        createCatalogImports: (input) =>
          this.createCatalogImports(input, sharedContext),
      },
      source,
    )
  }
}

export default CatalogModuleService
