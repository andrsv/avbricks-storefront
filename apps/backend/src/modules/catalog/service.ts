import type { Context } from "@medusajs/framework/types"
import {
  InjectTransactionManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils"
import CatalogColor from "./models/catalog-color"
import CatalogImageAsset from "./models/catalog-image-asset"
import CatalogImport from "./models/catalog-import"
import CatalogImportException from "./models/catalog-import-exception"
import CatalogImportExceptionReview from "./models/catalog-import-exception-review"
import CatalogPart from "./models/catalog-part"
import {
  importCatalogSource,
  type CatalogImportInput,
} from "./importer"

type CatalogTransactionContext = Context
type CatalogExceptionAction = "reject" | "resolve"

type CatalogImportExceptionRecord = {
  id: string
  catalog_import_id: string
  source_file: string
  source_key: string
  source_version: string
  status: "held" | "rejected" | "resolved"
}

class CatalogModuleService extends MedusaService({
  CatalogPart,
  CatalogColor,
  CatalogImport,
  CatalogImageAsset,
  CatalogImportException,
  CatalogImportExceptionReview,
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
        createCatalogImportExceptions: (rows) =>
          this.createCatalogImportExceptions(rows, sharedContext),
      },
      source,
    )
  }

  @InjectTransactionManager()
  async listImportExceptions(
    status: CatalogImportExceptionRecord["status"] | undefined,
    @MedusaContext() sharedContext: CatalogTransactionContext = {},
  ) {
    return this.listCatalogImportExceptions(
      status ? { status } : {},
      {},
      sharedContext,
    )
  }

  @InjectTransactionManager()
  async reviewImportException(
    input: {
      exceptionId: string
      actorId: string
      action: CatalogExceptionAction
    },
    @MedusaContext() sharedContext: CatalogTransactionContext = {},
  ) {
    if (!input.exceptionId || !input.actorId) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "An exception ID and Admin actor ID are required",
      )
    }
    if (input.action !== "reject" && input.action !== "resolve") {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "The exception review action is invalid",
      )
    }

    const exception = (await this.retrieveCatalogImportException(
      input.exceptionId,
      {},
      sharedContext,
    )) as CatalogImportExceptionRecord
    if (exception.status !== "held") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Only held catalog exceptions can be reviewed",
      )
    }
    if (
      input.action === "resolve" &&
      !(await this.hasReimportedAcceptedRow(exception, sharedContext))
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Corrected source data must be re-imported and validated before resolving this exception",
      )
    }

    const resultingStatus =
      input.action === "reject" ? "rejected" : "resolved"
    await this.updateCatalogImportExceptions(
      { id: exception.id, status: resultingStatus },
      sharedContext,
    )

    const importRecord = await this.retrieveCatalogImport(
      exception.catalog_import_id,
      {},
      sharedContext,
    )
    if (importRecord.held_count < 1) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "The catalog import has no held exceptions remaining to review",
      )
    }
    await this.updateCatalogImports(
      {
        id: importRecord.id,
        held_count: importRecord.held_count - 1,
        rejected_count:
          importRecord.rejected_count + (input.action === "reject" ? 1 : 0),
      },
      sharedContext,
    )
    await this.createCatalogImportExceptionReviews(
      {
        exception_id: exception.id,
        actor_id: input.actorId,
        action: input.action,
        resulting_status: resultingStatus,
      },
      sharedContext,
    )

    return { ...exception, status: resultingStatus }
  }

  private async hasReimportedAcceptedRow(
    exception: CatalogImportExceptionRecord,
    sharedContext: CatalogTransactionContext,
  ) {
    const originalImport = await this.retrieveCatalogImport(
      exception.catalog_import_id,
      {},
      sharedContext,
    )
    const matchingRows =
      exception.source_file === "parts.csv"
        ? await this.listCatalogParts(
            { part_number: [exception.source_key] },
            {},
            sharedContext,
          )
        : exception.source_file === "colors.csv"
          ? await this.listCatalogColors(
              { rebrickable_id: [Number(exception.source_key)] },
              {},
              sharedContext,
            )
          : exception.source_file === "images.csv"
            ? await this.listCatalogImageAssets(
                { storage_key: [exception.source_key] },
                {},
                sharedContext,
              )
            : exception.source_file === "part_categories.csv"
              ? await this.listCatalogParts(
                  { category_id: [exception.source_key] },
                  {},
                  sharedContext,
                )
              : []

    for (const row of matchingRows) {
      const sourceImportId = row.source_import_id
      if (!sourceImportId || sourceImportId === originalImport.id) {
        continue
      }
      const sourceImport = await this.retrieveCatalogImport(
        sourceImportId,
        {},
        sharedContext,
      )
      const originalDate = new Date(
        String(originalImport.created_at),
      ).getTime()
      const sourceDate = new Date(String(sourceImport.created_at)).getTime()
      if (
        Number.isFinite(originalDate) &&
        Number.isFinite(sourceDate) &&
        sourceDate > originalDate
      ) {
        return true
      }
    }

    return false
  }
}

export default CatalogModuleService
