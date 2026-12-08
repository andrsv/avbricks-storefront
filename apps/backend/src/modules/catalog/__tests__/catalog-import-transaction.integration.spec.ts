import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { expect, jest, test } from "@jest/globals"
import type { Context } from "@medusajs/framework/types"
import CatalogColor from "../models/catalog-color"
import CatalogImageAsset from "../models/catalog-image-asset"
import CatalogImport from "../models/catalog-import"
import CatalogImportException from "../models/catalog-import-exception"
import CatalogImportExceptionReview from "../models/catalog-import-exception-review"
import CatalogPart from "../models/catalog-part"
import CatalogModuleService from "../service"

moduleIntegrationTestRunner<CatalogModuleService>({
  moduleName: "catalog",
  resolve: "./src/modules/catalog",
  moduleModels: [
    CatalogPart,
    CatalogColor,
    CatalogImport,
    CatalogImageAsset,
    CatalogImportException,
    CatalogImportExceptionReview,
  ],
  testSuite: ({ service }) => {
    test("rolls back catalog, provenance, held exceptions, and review history", async () => {
      const originalImport = await service.createCatalogImports({
        source_name: "Rebrickable",
        source_url: "https://rebrickable.com/downloads/",
        retrieved_at: new Date("2026-12-01T00:00:00.000Z"),
        source_version: "baseline-v1",
        source_hash: "a".repeat(64),
        license: "Verified metadata license",
        attribution: "Required source attribution",
        imported_count: 1,
        updated_count: 0,
        held_count: 1,
        rejected_count: 0,
        unmatched_count: 0,
      })
      await service.createCatalogParts({
        part_number: "baseline-part",
        name: "Existing part",
        category_id: "1",
        category_name: "Bricks",
        source_import_id: originalImport.id,
      })
      const exception = await service.createCatalogImportExceptions({
        catalog_import_id: originalImport.id,
        source_file: "parts.csv",
        source_row: 2,
        source_key: "held-part",
        source_version: "baseline-v1",
        validation_reason: "Held for review",
        status: "held",
      })
      const reviewedException = await service.createCatalogImportExceptions({
        catalog_import_id: originalImport.id,
        source_file: "parts.csv",
        source_row: 3,
        source_key: "reviewed-part",
        source_version: "baseline-v1",
        validation_reason: "Previously reviewed",
        status: "resolved",
      })
      await service.createCatalogImportExceptionReviews({
        exception_id: reviewedException.id,
        actor_id: "admin-user-1",
        action: "resolve",
        resulting_status: "resolved",
      })

      const before = {
        parts: await service.listCatalogParts({}),
        imports: await service.listCatalogImports({}),
        exceptions: await service.listCatalogImportExceptions({}),
        reviews: await service.listCatalogImportExceptionReviews({}),
      }
      const transactionalService = service as unknown as {
        baseRepository_: {
          transaction<T>(
            callback: (transactionManager: unknown) => Promise<T>,
          ): Promise<T>
        }
      }
      await expect(
        transactionalService.baseRepository_.transaction(
          async (transactionManager) => {
            const sharedContext = { transactionManager } as Context
            const failedImport = await service.createCatalogImports(
              {
                source_name: "Rebrickable",
                source_url: "https://rebrickable.com/downloads/",
                retrieved_at: new Date("2026-12-02T00:00:00.000Z"),
                source_version: "failure-test-v1",
                source_hash: "b".repeat(64),
                license: "Verified metadata license",
                attribution: "Required source attribution",
                imported_count: 1,
                updated_count: 0,
                held_count: 1,
                rejected_count: 0,
                unmatched_count: 0,
              },
              sharedContext,
            )
            await service.createCatalogParts(
              {
                part_number: "new-part",
                name: "New part",
                category_id: "1",
                category_name: "Bricks",
                source_import_id: failedImport.id,
              },
              sharedContext,
            )
            const failedException =
              await service.createCatalogImportExceptions(
                {
                  catalog_import_id: failedImport.id,
                  source_file: "parts.csv",
                  source_row: 2,
                  source_key: "held-part",
                  source_version: "failure-test-v1",
                  validation_reason: "Held for review",
                  status: "held",
                },
                sharedContext,
              )
            await service.createCatalogImportExceptionReviews(
              {
                exception_id: failedException.id,
                actor_id: "admin-user-2",
                action: "resolve",
                resulting_status: "resolved",
              },
              sharedContext,
            )
            throw new Error("Injected catalog persistence failure")
          },
        ),
      ).rejects.toThrow("Injected catalog persistence failure")

      expect({
        parts: await service.listCatalogParts({}),
        imports: await service.listCatalogImports({}),
        exceptions: await service.listCatalogImportExceptions({}),
        reviews: await service.listCatalogImportExceptionReviews({}),
      }).toEqual(before)
    })
  },
})

jest.setTimeout(60 * 1000)
