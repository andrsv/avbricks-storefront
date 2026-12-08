# Code Generation Plan: Local-First Catalog Refresh

## Summary

- Builds: ad-hoc catalog import with durable exception review
- Touches: backend catalog module, Admin API/page, migration, catalog guidance
- Tests: 10 focused checks (9 unit, 1 module integration)

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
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
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```

## Scope Decisions

- Use the existing ad-hoc `catalog:import` entry point and operator-provided local source files.
- Do not add a cron job, automated source download, or image download/import in this change. Image rights are unverified; this plan keeps them blocked.
- Publish valid metadata rows only after source-level evidence passes validation. Persist row-level exceptions for review rather than silently publishing them.
- Do not change tenant inventory, prices, tenant-product links, or existing catalog records missing from a source snapshot.
- Do not add dependencies. Use the existing Medusa module, Admin UI, React Query, and Jest setup.

## Steps

- [x] Step 1: Verify the existing Jest unit and module-integration runners and record exact focused commands. The current catalog importer test passes with the unit command in `unit-test-instructions.md` (FR1, FR2, NFR5).
- [x] Step 2: Extend `CatalogImport` with `held_count`; add `CatalogImportException` with `catalog_import_id`, `source_file`, `source_row`, `source_key`, `source_version`, `validation_reason`, and `status`; add append-only `CatalogImportExceptionReview` with `exception_id`, `actor_id`, `action`, `created_at`, and `resulting_status`. These fields support import counts, exception identity/review state, and review audit history (FR1.3, FR2.3, FR3.1, FR3.3).
- [x] Step 3: Register the new models in the catalog module service, add transaction-scoped persistence/list/update operations, and generate a new catalog migration. Keep the existing `catalog_import` and catalog tables; do not rewrite existing migrations (FR2.3, FR6.1).
- [x] Step 4: Add and run a module integration test that injects a persistence failure and proves the catalog, import provenance, held exceptions, and review history remain unchanged after rollback (FR6.1, FR4.1, NFR3).
- [x] Step 5: Update the importer to fail closed on invalid source-level manifest/license/attribution evidence; persist invalid, unmatched, and ambiguous rows as held exceptions; publish clean rows from a valid source batch; preserve natural-key idempotency; and report accepted, updated, held, and rejected counts. Keep image processing separate and never fetch images or bypass image-rights checks (FR1.1, FR1.3, FR2.1–FR2.5, FR4, FR5).
- [x] Step 6: Extend `apps/backend/src/modules/catalog/__tests__/import-catalog.unit.spec.ts` with four focused cases: valid rows publish while invalid rows are held; source-level evidence failure writes nothing; a repeat import does not duplicate records; and image data without verified rights is not published. Run these tests after importer implementation (FR2, FR4, FR5, FR6.2, NFR4).
- [x] Step 7: Add authenticated `GET /admin/catalog-exceptions` and `PATCH /admin/catalog-exceptions/:id` handlers in `apps/backend/src/api/admin/catalog-exceptions/route.ts` and `apps/backend/src/api/admin/catalog-exceptions/[id]/route.ts`. Protect both with Medusa Admin user authentication in `apps/backend/src/api/middlewares.ts`. Allow only valid reject/resolve transitions; a resolve action must follow corrected source data being re-imported and revalidated, never bypass validation (FR3, NFR1).
- [x] Step 8: Add and run route unit tests for authorized listing, unauthorized access, valid disposition/audit recording, and invalid or repeated transitions (FR3.1–FR3.3, NFR1).
- [x] Step 9: Add `apps/backend/src/admin/routes/catalog-exceptions/page.tsx` with an accessible list/detail view and reject/resolve actions using existing Medusa UI components. Include `data-testid` attributes on interactive controls. Add a small view-model helper for translating held/review records into the UI (FR3.1, FR3.2).
- [x] Step 10: Add and run one focused view-model unit test for displaying a held record and its available review state; verify the Admin page builds (FR3.1, NFR1).
- [x] Step 11: Update `docs/catalog-data-acquisition.md` to document the ad-hoc local import, the Admin exception-review path, import counts, and the existing rights restrictions. State clearly that cron automation is future work and that no images are imported until permission and attribution are verified (FR1, FR3, FR5).
- [x] Step 12: Run the focused unit and module integration commands, the existing backend unit suite, backend build and lint. Record results in `code-summary.md`; write `traceability.json` for FR1–FR6 and NFR1–NFR5.

## Requirement Traceability

| Requirement | Steps |
|---|---|
| FR1, FR1.1–FR1.3 | 2, 5, 11 |
| FR2, FR2.1–FR2.5 | 2–6 |
| FR3, FR3.1–FR3.3 | 2, 7–11 |
| FR4, FR4.1 | 4–6 |
| FR5, FR5.1–FR5.3 | 5, 6, 11 |
| FR6, FR6.1–FR6.2 | 3, 4, 6 |
| NFR1 | 7, 8, 10 |
| NFR2 | 2, 5 |
| NFR3 | 4 |
| NFR4 | 5, 6 |
| NFR5 | 1, 11, 12 |

## Assumptions

- Step 5: `imported_count` represents accepted new records, `updated_count` represents existing records changed, `held_count` represents exceptions awaiting review, and `rejected_count` represents operator-rejected exceptions. Unmatched rows are a diagnostic subset of held exceptions. This preserves current importer terminology while distinguishing pending review from a final rejection.
