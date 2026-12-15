# Test Results

## Build

- **Command:** `npm --prefix apps/backend run build`
- **Result:** Passed.
- **Evidence:** Medusa generated types, linted the project, compiled backend and Admin frontend source, and completed the build successfully.

## Focused unit tests

- **Mock BrickLink command:** `npm --prefix apps/backend run test:unit -- --runTestsByPath src/modules/mock-bricklink/__tests__/fixture.unit.spec.ts src/modules/mock-bricklink/__tests__/service.unit.spec.ts src/workflows/mock-bricklink-import/__tests__/workflow.unit.spec.ts src/api/admin/mock-bricklink/__tests__/route.unit.spec.ts src/admin/routes/mock-bricklink/__tests__/view-model.unit.spec.ts`
- **Result:** Passed.
- **Totals:** 5 suites passed; 32 tests passed; 0 failed.
- **Catalog-image command:** `npm --prefix apps/backend run test:unit -- --runTestsByPath src/modules/catalog/__tests__/extract-ldraw-images.unit.spec.ts src/api/storefront/products/__tests__/image-selection.unit.spec.ts src/modules/catalog/__tests__/import-catalog.unit.spec.ts`
- **Catalog-image totals:** 3 suites passed; 18 tests passed; 0 failed.
- **Combined evidence:** 8 suites passed; 50 tests passed; 0 failed. The Mock BrickLink suites verify local-only import and remote-update restrictions. The catalog-image suites cover rights-gated LDraw extraction and color mapping, import validation, and selecting only approved images matching the product color.

## Catalog-image activation

- **Extractor usage check:** `npm run catalog:extract-images --workspace=@dtc/backend -- --help` passed and printed the required rights-evidence prerequisite.
- **Extraction/import:** Not run. Current commercial-use, storage/redistribution, and attribution rights have not been verified and recorded in `catalog-downloads/image-rights.json`; no image files were extracted, imported, or published.
- **Local schema:** `Migration20261214104524` was applied successfully after confirming the configured target was `localhost:5432/medusa_storefront`. No other database was targeted.

## HTTP integration tests

- **Command:** `npm --prefix apps/backend run test:integration:http -- --runTestsByPath integration-tests/http/mock-bricklink-import.spec.ts`
- **Initial setup attempt:** Failed before test setup because the default database role `AndersVik` does not exist. No isolated database was created by this attempt.
- **Successful rerun:** Set `DB_USERNAME=postgres` for this test process and left `DB_PASSWORD` unset. The runner created its isolated PostgreSQL test database; no user database was reset or dropped, and no credentials or database roles were changed.
- **Result:** Passed.
- **Totals:** 1 suite passed; 6 tests passed; 0 failed; 0 skipped.
- **Coverage:** The six cases cover persisted tenant-scoped identity, import and repeat updates, grouped positions and tenant isolation, reset isolation, and rollback after an unowned Product collision.
- **Non-blocking output:** During test cleanup, Medusa logged `product-option.deleted` subscriber errors for an undefined `product_id`; all six assertions passed.
- **Latest rerun:** Passed after the catalog-image code and local migration were added; 1 suite and 6 tests passed.

## Target Verification Matrix

| Target ID | Source | Expected | Actual / Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|
| BUILD-BACKEND | Build instructions | Backend and Admin frontend build successfully | `npm --prefix apps/backend run build` passed | `build-and-test` | Met |
| UNIT-IMPORT | Unit test instructions | Five Mock BrickLink focused suites pass | 5 suites and 32 tests passed | `build-and-test` | Met |
| UNIT-CATALOG-IMAGES | User-requested image pipeline | Three catalog-image focused suites pass | 3 suites and 18 tests passed | `build-and-test` | Met |
| INT-MOCK-BRICKLINK-IMPORT | Integration test instructions | All six database-backed import cases pass | 6 tests passed after using the local PostgreSQL role `postgres` | `build-and-test` | Met |
| NFR1-MOCK-ONLY | Requirements NFR1; workflow and route tests | No live BrickLink requests, credentials, or marketplace writes | Local workflow test asserts `fetch` is not called; remote-update route tests pass; integration exercised setup/import/repeat/reset without live-service access | `build-and-test` | Met |
| NFR2-ATOMIC-BATCH | Requirements NFR2; integration test | A failed selected item leaves no partial Product, listing, inventory, or review-state writes | The unowned-handle failure triggered rollback; all six integration tests passed | `build-and-test` | Met |
| IMG-CATALOG-PIPELINE | User request; catalog-image implementation and focused tests | Extractor maps LDraw part PNGs by Rebrickable color, generates the BrickLink color crosswalk, and storefront selection prefers an approved matching-color asset | Catalog extractor, importer, and selection tests passed; extractor help check passed | `build-and-test` | Met |
| CI-TESTS | Testing Contract | Run the selected tests in CI before merge | N/A — the plan runs no CI Pipeline | `build-and-test` | N/A |

## Other checks

- The build's Medusa pipeline completed its lint step successfully.
- The POC contract sets no percentage coverage floor.
- No performance or security target was identified for this stage; the corresponding inception stages are skipped.
- The CI obligation is not applicable because CI Pipeline is not included in this plan.
- Actual catalog images have not been activated: rights verification and the required evidence file are still prerequisites, so no extraction or catalog image import was attempted.

## Inputs

- `construction/code-generation/code-generation-plan.md`
- `construction/code-generation/unit-test-instructions.md`
- `construction/code-generation/code-summary.md`

## Loop-Back Log

### Loop-back 1 — 2026-12-12T20:28:52Z

- **Diagnosis:** Four import scenarios fail with `MetadataError: Metadata for entity Product not found` when a transaction context from the custom import module reaches Product service operations. The unowned-handle collision case also resolves instead of rejecting.
- **Root-cause stage:** `code-generation`
- **Planned fix:** Replace the module-local transaction context propagation with a transaction boundary supported across Product, Inventory, Pricing, Link, and custom import-state writes; ensure the unowned-handle guard rejects before writes. Preserve regression coverage for collision rejection and full-batch rollback.
- **Estimated impact:** Effort: medium (one Code Generation repair and integration retest); financial cost: none beyond engineering time; risk: high until the database-backed atomicity test passes.
