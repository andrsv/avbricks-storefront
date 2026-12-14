## Summary

- Builds: A mock-only import with atomic updates and consolidated multi-position lots
- Touches: Backend import module, tenant-scoped lot groups, Admin API/UI, and demo setup/reset
- Tests: 29 existing focused unit tests plus import-status, compensation, and database regressions
- Adds: 31 data-model elements for tenant/import state, run status, and multi-position lot groups; see Assumptions

## Assumptions

- Step 3 adds `Tenant.sync_role` (`master` or `slave`, default `slave`) because the existing Tenant model has no store role; the demo setup can set it, and the review UI displays it.
- Step 3 adds the `mock_bricklink_import_item` table with `id`, `tenant_id`, `inventory_id`, `catalog_part_id`, `selected`, `disabled_reason`, `product_id`, `created_at`, and `updated_at`, plus a unique index on `(tenant_id, inventory_id)`. These fields retain selection, identity, match, and Product ownership so repeats and reset are scoped to this import.
- Step 16 adds `MockBricklinkImportGroup` with `id`, `tenant_id`, `catalog_part_id`, `color_id`, `new_or_used`, `unit_price`, `product_id`, `created_at`, and `updated_at`, plus a unique index on `(tenant_id, catalog_part_id, color_id, new_or_used, unit_price)`. Each group owns one tenant's consolidated Product/listing identity while its source inventory records remain separate.
- Step 16 adds nullable `storage_position` to `mock_bricklink_import_item`. It preserves the position for each source inventory record; position is not part of the group identity.
- Step 16 consolidates only records with matching tenant, catalog part, color, condition, and unit price. It displays one group with summed quantity and distinct positions; different prices or conditions stay separate.
- Step 6 resolves the accepted catalog-crosswalk risk using the fixed fixture only: require `item.type === "PART"`, match `item.no` to `CatalogPart.part_number`, and use an explicit fixture color mapping to `CatalogColor.rebrickable_id`. The 19 fixture identities must match the installed catalog; the fake identity remains unmatched and disabled.
- Step 7 uses the demo store's default currency for the fixture's fixed-point `unit_price`; remote updates remain unavailable in the UI and backend.
- The operator UI is in Medusa Admin. Platform Admin users can operate it; the demo owner/operator is provisioned as an Admin identity for this POC. Buyer-only seller sessions are not authorized.
- Source `inventory_id` identifies an individual provider lot, while a tenant-scoped group identifies the consolidated catalog listing. Never reuse an arbitrary Product by a global handle; a Product is reusable only through its verified import-group ownership.
- Step 4 adds `MockBricklinkImportRun` with `id`, `tenant_id`, `status`, `selected_count`, `completed_count`, `failure_message`, and `rollback_failure_message`. Status values are `running`, `completed`, `failed`, and `rollback_failed`. Keep run records after compensation and demo reset so the owner can see each attempt and its outcome.
- Step 7 uses Medusa workflow/core-flow compensation rather than a cross-module ACID transaction. A failed batch must restore prior commerce values and remove records it created before the run is marked `failed`; if compensation itself fails, mark the run `rollback_failed` and surface the error. Intermediate commerce writes may be visible while the run is `running`.

## Implementation Plan

1. [x] Establish the backend module, workflow, Admin API, and Admin page locations by following existing Medusa patterns; keep all import operations local and mock-only. Traceability: FR1-FR8, NFR1-NFR2.
2. [x] Verify the existing Jest setup and the exact unit-scoped command in `unit-test-instructions.md` before running tests. Do not change test configuration unless the scoped command proves it is required. Traceability: all requirements' verification.
3. [x] Add `Tenant.sync_role`, its enum values, default, and a new migration; configure the reusable demo tenant with the selected role. Traceability: FR4, FR7, A2-A3.
4. [x] Add the `MockBricklinkImportItem` and `MockBricklinkImportRun` models and service in a `mock-bricklink` module. Name every table and field in Assumptions; enforce tenant/inventory identity and persist owner-visible run status, progress, failure, and rollback-failure details. Traceability: FR3, FR5, FR7, A1, A4, FR8.
5. [x] Implement and run data-model tests for role values/default and persisted import-item identity, selection, and tenant scoping in `src/modules/mock-bricklink/__tests__/service.unit.spec.ts`. Traceability: FR3-FR5, FR7.
6. [x] Implement the fixed 20-record mock fixture and catalog matcher. Include all required BrickLink-shaped fields, 19 catalog matches, one disabled fake item, stable `inventory_id`, and no live API client or credential access. Traceability: FR2, FR3, NFR1.
7. [x] Implement business logic for review differences, role-based recommendations, selected local updates, repeat upserts, tenant-owned Product groups, reset scoping, and visible import-run progress. Use Medusa workflows/core flows and compensable steps; never pass a transaction manager across module boundaries. On failure, restore prior values and remove created records before marking the run failed; surface compensation failures as `rollback_failed`. Traceability: FR3-FR8, NFR1-N2.
8. [x] Write and run business-logic unit tests in `src/modules/mock-bricklink/__tests__/fixture.unit.spec.ts` and `src/workflows/mock-bricklink-import/__tests__/workflow.unit.spec.ts`. Cover the 20/19/1 fixture, disabled selection, local differences, both roles, selected-only changes, idempotent repeat updates, run status/progress, failure after a write, compensation restoring prior state, rollback failure reporting, reset isolation, and no outbound requests. Traceability: FR2-FR8, NFR1-N2.
9. [x] Implement Admin API routes for preview, selection, confirmation, role display, run history/status, and reset. Require an authenticated Admin actor; reject buyer-only sessions and all remote-update actions before any mutation. Traceability: FR1, FR3-FR8, NFR1.
10. [x] Write and run API unit tests in `src/api/admin/mock-bricklink/__tests__/route.unit.spec.ts` for authorized operations, unauthorized denial without writes, rejected remote updates, and visible run status/failure details. Traceability: FR1, FR4, FR8, NFR1.
11. [x] Implement the Admin review page and a testable `.ts` view model. Display role and recommendation, group matching source lots into one row with summed quantity and distinct positions, show source/local differences and disabled reasons, disable remote-update controls, show import attempts/status/progress and surfaced rollback errors, and add `data-testid` attributes. Traceability: FR3-FR4, FR8.
12. [x] Write and run UI view-model tests in `src/admin/routes/mock-bricklink/__tests__/view-model.unit.spec.ts` for field differences, disabled unmatched rows, role recommendations, same-item lots consolidated with summed quantity, and import-run status/progress. Traceability: FR3-FR4, FR8.
13. [x] Add an idempotent demo setup path that reuses the demo owner and tenant, and a reset path that removes only this tenant's import-owned groups, Products, listings, inventory, and review state while preserving unrelated store data and import-run history. Verify ownership before deletion; never delete a Product found only by a global handle. Read credentials only from environment configuration and never log them. Traceability: FR5-FR7, FR8, NFR1.
14. [x] Add focused database-backed integration tests in `apps/backend/integration-tests/http/mock-bricklink-import.spec.ts`. Verify 19-item creation, repeat updates without duplicates, selected price/quantity updates, reset isolation, visible successful/failed run status, and a failure after an earlier write that compensates back to the pre-import Product/listing/inventory/review state. Traceability: FR5-FR8, NFR2.
15. [x] Replace the unsupported cross-module transaction-manager propagation with Medusa workflow/core-flow operations and explicit compensations for Product, listing, inventory, lot-group, and import-item writes. Capture prior values for updates, remove records created by the batch, retain the failed run record, and test a mid-batch failure plus a surfaced compensation failure. Traceability: FR8, NFR2.
16. [x] Add tenant-scoped lot grouping and multi-position consolidation. Keep one import-item record per `inventory_id`, link matching tenant-owned records to a shared `MockBricklinkImportGroup`, preserve each `storage_position`, and expose one selectable review row per group with summed quantity and all positions. Reject global Product-handle collisions; reset may delete only Products proven owned by the tenant's group. Cover distinct tenants, distinct positions, repeat-import updates, grouping eligibility, and reset isolation. Traceability: FR3-FR7.
17. [x] Record the source-to-requirement mapping in `traceability.json` and implementation decisions, changed files, test results, unexecuted tests, and deviations in `code-summary.md`. Traceability: FR1-FR8, NFR1-NFR2.

## Traceability

There is no approved user-story artifact for this POC. The plan maps directly to the approved requirement IDs: FR1-FR8 and NFR1-NFR2.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "poc",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:b5e4d65f5800aa1399d2f9bd6bc2f805885840bf8f9faf9397d3fe5807088af1",
  "contract_sha256": "sha256:db464c3ba9d9d91b12bad902bab117a688bd6f9f9ca4d69ca7e8e7dba450b71d"
}
```
