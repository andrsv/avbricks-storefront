## Summary

- Builds: Repeatable local Rebrickable metadata and LDraw image acquisition
- Touches: `apps/backend/scripts/`, `apps/backend/package.json`, `package-lock.json`, `.gitignore`, `docs/catalog-data-acquisition.md`
- Tests: 8 acquisition unit cases plus the existing catalog-importer unit suite

## Scope and Constraints

- Keep all downloads and extracted files in the separate, git-ignored `catalog-downloads/` directory. Do not overwrite or move the person's existing `catalog/` files, including `catalog/img/320/`.
- Download the official full metadata ZIP and the LDraw `parts_<color_id>.zip` archives for numeric IDs in the downloaded `colors.csv`. Keep each archive, extracted file, retrieval time, source URL, size, SHA-256, and per-color outcome.
- Validate ZIP entries before extraction, extract into a temporary staging location, and replace staged files only after successful validation. Preserve successful color archives when another color fails; report failures and retry them on rerun.
- Do not create `images.csv` or register/publish image records unless current image-use permission, attribution, and the required per-asset evidence have been verified. The supplied terms copy has no retrieval date and warns that some catalog images may be LEGO-owned. Metadata import can proceed independently.
- Do not change the catalog schema or existing migrations. Use the existing importer and its held-row behavior. Do not connect to, download to, or change production.

## Implementation Steps

- [x] Step 1 - Verify the existing unit-test runner and capture a pre-change importer baseline. Run only the catalog importer unit test before modifying application files:
  `npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/catalog/__tests__/import-catalog.unit.spec.ts`
- [x] Step 2 - Add a standalone Node acquisition module and CLI under `apps/backend/scripts/`, with a `catalog:download` package script. Use `yauzl` for ZIP reading and extraction, `yazl` for small synthetic ZIP fixtures in tests, and package-manager-managed dependencies. The CLI downloads over HTTPS, defaults to the canonical full-download URL, accepts a replacement metadata URL, extracts only the required CSVs, reads color IDs from `colors.csv`, and builds each LDraw URL from its numeric color ID. Record metadata and per-color provenance in `download-manifest.json`; continue after individual color failures and make reruns retry only absent, failed, or invalid archives. Do not generate image-rights assertions or an image import manifest.
- [x] Step 3 - Add and run 8 focused acquisition unit tests covering valid metadata extraction and provenance; invalid ZIP/missing CSV preservation; HTTPS and path-traversal rejection; numeric color URL construction; image archive hashing and per-color reporting; partial failure and retry behavior; safe preservation of successful downloads; and withholding image-import data when rights evidence is absent. Use temporary directories, synthetic ZIP fixtures, and mocked/local HTTP responses; do not call Rebrickable or PostgreSQL from unit tests.
- [x] Step 4 - Add `catalog-downloads/` to `.gitignore` without disturbing the existing `.idea/` rule, and update `docs/catalog-data-acquisition.md` with the downloader command, output layout, metadata manifest/import sequence, rights gate for images, and a production-only runbook. The production runbook must require a verified destination, backup, reviewed pending migrations, rights review, smoke checks, and rollback; leave provider-specific values as prerequisites.

## Data Model

No new entities, tables, fields, or columns are planned. The existing catalog migrations remain unchanged:

- `Migration20261207122900` creates the catalog import, part, color, and image-asset tables.
- `Migration20261207123021` adds held-row tracking and exception/review tables.

## Traceability

This express workflow has no user-story map, so the approved requirement IDs are the traceability anchors.

| Step | Requirements |
|---|---|
| 1 | FR3.4, NFR1 |
| 2 | FR1.1-FR1.3, FR2.1-FR2.3, NFR1-NFR4 |
| 3 | FR1.2, FR2.2-FR2.4, FR3.3-FR3.4, NFR1-NFR4 |
| 4 | FR3.1-FR3.4, FR4.1-FR4.3, NFR3-NFR4 |

## Execution Boundary

Code Generation creates the downloader and documentation only. The later Build and Test stage performs localhost migration/import work after checking that the configured target is exactly the existing `medusa_storefront` database on localhost. `db:setup` can create a database if it is missing, so do not run it unless that existing-local-database precondition is confirmed. Never print database connection strings or environment-variable values.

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
