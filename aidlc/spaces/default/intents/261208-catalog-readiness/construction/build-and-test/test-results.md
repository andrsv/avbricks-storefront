# Test Results

## Current Results

| Check | Command | Result | Evidence |
|---|---|---|---|
| Backend build | `npm run build --workspace=@dtc/backend` | Passed | Backend and frontend compilation completed successfully. |
| Acquisition unit tests | `npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/catalog/__tests__/catalog-acquisition.unit.spec.ts` | Passed | 1 suite, 11 tests passed. |
| Importer unit tests | `npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/catalog/__tests__/import-catalog.unit.spec.ts` | Passed | 1 suite, 8 tests passed. |
| Full backend unit suite | `npm run test:unit --workspace=@dtc/backend` | Passed | 8 suites, 45 tests passed. |
| Metadata and LDraw acquisition | `npm run catalog:download --workspace=@dtc/backend` | Partial; command exited 1 | Metadata archive reused successfully (20,380,176 bytes; SHA-256 `82be1a9a237db15c463a34dbe50596a8b600aed63b8097c227d61a8cb89e6002`). 197 of 274 color archives succeeded; 77 returned HTTP 404. Successful archives total 6,181,853,831 bytes. Color 320 succeeded. Full per-color outcomes are in `catalog-downloads/download-manifest.json`. |
| Local database preflight | Read-only check using Medusa `loadEnv` and PostgreSQL | Passed | Configured database and `current_database()` were both `medusa_storefront`; DNS resolved only to `::1` and `127.0.0.1`; server address was loopback. No connection string or credentials were printed. |
| Catalog migrations | `npm exec --workspace=@dtc/backend -- medusa db:migrate --skip-scripts` | Passed; no pending migrations | All modules, including `catalog`, were up-to-date. Seed scripts were skipped. |
| Metadata import | `npm run catalog:import --workspace=@dtc/backend -- -- --source-dir ..\..\catalog-downloads` | Passed | `accepted=0`, `imported=0`, `updated=65334`, `held=1`, `rejected=0`, `unmatched=0`. Held row: `colors.csv` row 2, source key `-1`, an invalid negative sentinel. |
| Requirement traceability | `aidlc engine sensor-traceability --stage build-and-test` | Passed | `pass=true`; all 18 IDs are covered and `uncovered` is empty. Details are in `cross-unit-traceability.md`. |

## Database and Import Verification

The read-only preflight confirmed the configured and connected database were
both `medusa_storefront`, with only loopback DNS addresses and a loopback
PostgreSQL server address. The migration command completed successfully and
reported every module, including `catalog`, as up-to-date. No production
database was accessed.

The repeat import updated 65,334 existing records and held the same invalid
`-1` `[Unknown]` color row for review. The previous post-import counts were
65,060 active parts, 274 active colors, one import record, one held exception,
zero rejected exceptions, and zero image assets. No images were extracted,
registered, or published.

## Failure Diagnosis

- **LDraw archives:** 197 of 274 non-negative color IDs have successful
  archives. The other 77 requested URLs returned HTTP 404; the exact IDs and
  per-color errors are recorded in `catalog-downloads/download-manifest.json`
  and listed in `open-questions.md`. Color 320, the requested dark-red archive,
  succeeded. No verified alternate source or mapping is available, so retrying
  the same URLs is not a justified repair. The user chose **Accept failure**;
  DATA-01 remains Not Met and is carried to the stage approval gate.
- **Earlier failures repaired by the Code Generation loop-back:** the missing
  `jest` import, negative color-sentinel handling, and invalid traceability
  targets are fixed. The backend build, acquisition and importer tests, full
  suite, and final traceability check now pass.

## Other Checks and Scope

- No NFR Requirements or NFR Design artifacts were present for this intent.
- The Minimal strategy and express scope impose no project-wide coverage
  percentage; no coverage command was run.
- No integration, performance, or security instruction files apply at this
  strategy and depth.
- LDraw ZIP archives remain compressed under the ignored `catalog-downloads/`
  directory. No image contents were extracted or registered because current
  image-use rights and attribution have not been verified.
- The source terms copy has no retrieval date. It is not treated as a legal
  determination or as image-use permission.
- No production database, credentials, or deployment services were accessed.

## Loop-Back Log

### Loop-back 1 — 2026-12-10T08:18:10+01:00

- **Diagnosis:** The acquisition test is missing its `jest` import; the
  downloader treats Rebrickable's `-1` `[Unknown]` row as invalid instead of
  skipping the sentinel; and Code Generation traceability targets are prose
  rather than evidence file paths.
- **Root-cause stage:** `code-generation`
- **Planned fix:** Import `jest` from `@jest/globals`; skip negative color IDs
  while retaining valid ID `0`, with focused regression coverage; replace
  traceability prose targets with real evidence paths. Then rerun the build,
  focused and full unit tests, catalog acquisition, and traceability check.
- **Estimated impact:** 30–60 minutes; no direct cost; low code-change risk.
  Total image-archive download size remains unknown.
