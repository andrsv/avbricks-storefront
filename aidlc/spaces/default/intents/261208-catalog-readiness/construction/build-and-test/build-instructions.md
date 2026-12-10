# Build Instructions

## Prerequisites

- Run commands from the repository root with Node.js `>=22.23.4` and npm `11.6.2`.
- The existing backend uses Medusa `2.23.1` and PostgreSQL.
- Never print or copy database URLs, passwords, or other environment-variable values.
- Do not use `db:setup`; it can create a database if the expected database is absent.

## Backend Build

```powershell
npm run build --workspace=@dtc/backend
```

The backend build compiles the Medusa application. A successful exit is the build
result; do not use `--fix` or weaken project checks to make it pass.

## Unit Tests

Run the commands from the repository root:

```powershell
npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/catalog/__tests__/catalog-acquisition.unit.spec.ts
npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/catalog/__tests__/import-catalog.unit.spec.ts
npm run test:unit --workspace=@dtc/backend
```

The acquisition suite uses synthetic ZIP fixtures and mocked HTTP; it must not
contact Rebrickable or PostgreSQL. The importer suite validates the existing
metadata and image-evidence contract. Run the full unit suite to verify the
express-scope requirement that existing tests remain green.

## Catalog Acquisition and Local Import

The current configured database target was checked without displaying its
connection string: PostgreSQL URL, loopback hostname, database name
`medusa_storefront`, live `current_database()` result, and a local PostgreSQL
listener were verified. Repeat those checks before any later database command:
resolve the URL through Medusa's environment loader, confirm that its hostname
resolves only to loopback and its database path is exactly `medusa_storefront`,
then confirm `current_database()` on a read-only connection. Stop if any check
fails or is ambiguous.

After confirming the target, run the downloader from the repository root:

```powershell
npm run catalog:download --workspace=@dtc/backend
```

It stores files only under the ignored `catalog-downloads/` directory. Inspect
`download-manifest.json` and confirm metadata success and each per-color outcome.
Do not overwrite or move anything in `catalog/`.

The supplied Rebrickable terms copy has no visible retrieval date. Its §5.1
describes commercial use of catalog data and recommends attribution; record this
source evidence in `catalog-manifest.json` without presenting it as a legal
determination. Use the metadata archive retrieval time and SHA-256 from
`download-manifest.json` as `retrievedAt` and `sourceVersion`, and include the
attribution statement `Data sourced from Rebrickable.` Do not create an image
manifest or register/publish images: current rights and attribution evidence for
image use have not been verified.

Apply pending application migrations without rerunning seed scripts. The local
database records both `initial-data-seed.ts` and `region-store-policies.ts` as
already completed:

```powershell
npm exec --workspace=@dtc/backend -- medusa db:migrate --skip-scripts
```

After migration success, import metadata through the existing importer:

```powershell
npm run catalog:import --workspace=@dtc/backend -- -- --source-dir ..\..\catalog-downloads
```

Record the migration result, importer counts (`accepted`, `updated`, `held`,
`rejected`, and `unmatched`), and any failed color downloads in
`test-results.md`. If the source manifest is rejected or any migration/import
fails, stop that operation and report the error; do not report a successful
import. No production database or credentials are in scope.
