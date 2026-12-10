# Cross-Unit Traceability

## Verdict

**PASS — all 18 upstream IDs resolve to evidence files.** This Express workflow
has no Unit DAG, so the owning Unit is `N/A` for every row. The sensor found no
uncovered IDs or cross-Unit handoffs.

Command: `aidlc engine sensor-traceability --stage build-and-test`

| ID | Owning stage | Unit | Evidence target | Coverage |
|---|---|---|---|---|
| FR1.1 | code-generation | N/A | `apps/backend/scripts/catalog-download.cjs` | Covered |
| FR1.2 | code-generation | N/A | `apps/backend/scripts/catalog-acquisition.cjs` | Covered |
| FR1.3 | code-generation | N/A | `apps/backend/scripts/catalog-acquisition.cjs` | Covered |
| FR2.1 | code-generation | N/A | `apps/backend/scripts/catalog-acquisition.cjs` | Covered |
| FR2.2 | code-generation | N/A | `apps/backend/scripts/catalog-acquisition.cjs` | Covered |
| FR2.3 | code-generation | N/A | `apps/backend/scripts/catalog-acquisition.cjs` | Covered |
| FR2.4 | code-generation | N/A | `docs/catalog-data-acquisition.md` | Covered |
| FR3.1 | code-generation | N/A | `apps/backend/src/modules/catalog/migrations/Migration20261207122900.ts` | Covered |
| FR3.2 | code-generation | N/A | `apps/backend/src/scripts/import-catalog.ts` | Covered |
| FR3.3 | code-generation | N/A | `docs/catalog-data-acquisition.md` | Covered |
| FR3.4 | code-generation | N/A | `apps/backend/src/scripts/import-catalog.ts` | Covered |
| FR4.1 | code-generation | N/A | `docs/catalog-data-acquisition.md` | Covered |
| FR4.2 | code-generation | N/A | `docs/catalog-data-acquisition.md` | Covered |
| FR4.3 | code-generation | N/A | `docs/catalog-data-acquisition.md` | Covered |
| NFR1 | code-generation | N/A | `apps/backend/scripts/catalog-acquisition.cjs` | Covered |
| NFR2 | code-generation | N/A | `apps/backend/scripts/catalog-acquisition.cjs` | Covered |
| NFR3 | code-generation | N/A | `docs/catalog-data-acquisition.md` | Covered |
| NFR4 | code-generation | N/A | `apps/backend/scripts/catalog-download.cjs` | Covered |

No cross-unit handoffs exist because the workflow has no Units.
