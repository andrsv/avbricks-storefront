# Catalog data acquisition and import

Catalog acquisition and import are explicit, operator-run tasks. The downloader retrieves the official Rebrickable metadata ZIP and the LDraw parts ZIP for each numeric color ID; it does not schedule refreshes, call the catalog API, or contact production. It stores all downloaded material in the root-level, git-ignored `catalog-downloads/` directory and never writes to the existing `catalog/` tree.

Run the downloader from the repository root:

```powershell
npm run catalog:download --workspace=@dtc/backend
```

By default, metadata comes from `https://cdn.rebrickable.com/media/downloads/all_downloads.zip`. To use a replacement metadata download endpoint, pass its HTTPS URL:

```powershell
npm run catalog:download --workspace=@dtc/backend -- --metadata-url https://example.invalid/replacement.zip
```

The replacement URL is an operator-supplied example, not a configured provider. In either mode, the downloader validates HTTPS, ZIP paths, and required CSV entries before staging changes. Metadata extraction is restricted to `parts.csv`, `colors.csv`, and `part_categories.csv`; LDraw archives are retained as archives and their image contents are not extracted or registered. Successful staged archives are reused on reruns. Missing, failed, or invalid archives are retried, and a failed color does not prevent other colors from being retained.

The output layout is:

```text
catalog-downloads/
├── download-manifest.json
├── parts.csv
├── colors.csv
├── part_categories.csv
└── archives/
    ├── metadata/all_downloads.zip
    └── ldraw/parts_<color_id>.zip
```

`download-manifest.json` records the metadata source URL, retrieval time, archive size and SHA-256, extracted-file hashes, and each color's LDraw URL, retrieval time, archive size, SHA-256, and outcome. Failures are retained for diagnosis and retry. The manifest is acquisition provenance only; it is not a license determination and is not the importer's `catalog-manifest.json`.

## Metadata files and local import sequence

After metadata acquisition succeeds, inspect the acquisition manifest and verify the downloaded source and applicable metadata terms. Metadata import can proceed independently of LDraw image downloads. The supplied Rebrickable terms copy describes commercial use of catalog/API data in section 5.1 and recommends attribution, but has no retrieval date; record that limitation and do not present it as a legal determination or as image-use permission. Create `catalog-manifest.json` in `catalog-downloads/` from the available metadata provenance and terms evidence. The downloader deliberately does not invent these claims or generate `catalog-manifest.json`. Use the metadata files unchanged:

### Required files

- `parts.csv` with `part_num`, `name`, and `part_cat_id` columns
- `colors.csv` with `id`, `name`, `rgb`, and `is_trans` columns
- `part_categories.csv` with `id` and `name` columns
- `catalog-manifest.json` with the official source identifier, retrieval date, optional source version, applicable license, and required attribution

The import manifest format is:

```json
{
  "source": "Rebrickable",
  "retrievedAt": "YYYY-MM-DDTHH:mm:ssZ",
  "sourceVersion": "version-or-release-label",
  "license": "Rebrickable Terms of Service section 5.1 (user-provided copy; retrieval date not supplied): catalog/API data may be used commercially without licensing or payment; attribution is recommended.",
  "attribution": "Data sourced from Rebrickable."
}
```

Use values supported by the available source evidence, and retain the terms-copy date caveat. `source` must be `Rebrickable`; `sourceVersion` is optional and may use a source release identifier or the metadata archive's SHA-256. `retrievedAt`, `license`, and `attribution` are required. The importer fails before writing when evidence is missing or an obvious placeholder. This is an evidence-presence check, not a legal determination.

Once the metadata import manifest is complete, run the existing importer from the repository root:

```powershell
npm run catalog:import --workspace=@dtc/backend -- -- --source-dir ..\..\catalog-downloads
```

The current Code Generation stage creates the acquisition command and documentation only. Migration and local database import execution belong to the later Build and Test stage and must use the existing localhost `medusa_storefront` database precondition and existing Medusa migration history; verify the configured `DATABASE_URL` resolves exactly to that localhost database before database work. Do not print or copy its value into artifacts. No production database is in scope. The importer records source hashes and evidence, upserts matching natural keys, and retains invalid or unmatched rows for review.

The existing catalog migrations are ordered `Migration20261207122900` followed by `Migration20261207123021`. During the later local database step, inspect Medusa's applied migration history and run only pending required migrations in that order; do not rewrite or reset the database. The importer report supplies accepted/imported, updated, held, rejected, and unmatched counts for the local operation.

## Image assets

Image input is optional and remains separate from metadata validation. No image may be copied or published until an operator verifies current permission for the intended commercial use and storage/redistribution and verifies the required attribution for that asset. Before preparing an image manifest:

1. Confirm that the published bulk LDraw-rendered image source's current terms allow commercial use and the intended redistribution and storage.
2. Verify rights for each file, record a direct HTTPS URL to the applicable license or permission evidence, and preserve the exact required attribution.
3. Keep the approved image files under the configured `CATALOG_IMAGE_STORAGE_DIR`. Use normalized relative storage keys with PNG, JPEG, or WebP extensions.
4. Do not use Bricqer gallery images, BrickLink or BrickOwl content, or LEGO-owned photos without written permission.

If current terms or per-file rights cannot be verified, do not extract, copy, register, or publish images; do not add `images.csv`. This downloader does not create image files or an image import manifest. The supplied terms copy has no retrieval date and warns that some catalog images may be LEGO-owned, so downloading an LDraw archive alone is not rights verification. Recheck current terms before any image use. The importer never fetches image files; it only considers operator-provided local files after the required evidence, source URL, format, path, and storage checks pass.

`images.csv` must contain `part_num`, `storage_key`, `source_url`, `license`, `license_url`, `attribution`, and `commercial_use`. Set `commercial_use` to `true` only after the checks above. Use `https://rebrickable.com/downloads/` as `source_url`; the importer rejects other source URLs. The importer rejects rows without explicit commercial-use confirmation, attribution, an HTTPS license URL, a matching part, or a file present inside the configured storage directory. It also rejects traversal paths and unsupported image formats.

The importer validates and records the operator-provided evidence fields, but it cannot determine whether a license statement or permission is legally sufficient. A `commercial_use` value of `true` is not proof by itself. The operator is responsible for verifying current rights and attribution before preparing the local image file and manifest.

## Run and review

Set `CATALOG_IMAGE_STORAGE_DIR` in `apps/backend/.env` when importing images. The directory must exist and contain each file referenced by `images.csv`. Then run from the project root:

```powershell
npm run catalog:import --workspace=@dtc/backend -- -- --source-dir ..\..\catalog-downloads
```

Without `images.csv`, the command imports metadata only. Its report includes:

- `accepted` / `imported`: new catalog records published
- `updated`: existing natural-key records refreshed
- `held`: invalid, unmatched, or ambiguous source rows saved for review
- `rejected`: held rows an operator has finally rejected (initially zero for a new import)
- `unmatched`: a diagnostic subset of held rows

Valid metadata rows publish only after source-level evidence passes. Held rows are not published; their file, row, source key/version, validation reason, and status are kept with the import. Re-imports preserve natural-key idempotency, and catalog records absent from a later snapshot are not deleted.

Open Medusa Admin at `/app/catalog-exceptions` to list and inspect held rows. An authenticated Admin user can reject a row or resolve it after correcting the source and successfully re-importing the corrected row. The server verifies that the accepted natural key came from a later import before allowing resolution. Every disposition records the Admin actor, action, timestamp, and resulting status; review history is append-only. A review action never bypasses source-level or row validation.

Cron automation and unattended acquisition are not enabled. No image is imported until current permission and required attribution are verified by the operator. Retain the original archives, acquisition manifest, and source evidence according to the organization's record-retention policy.

Do not treat a successful import as confirmation of licensing. Retain the original downloads and the evidence used to verify source terms according to the organization's record-retention policy.

## Future production-only runbook

Production execution is a separately approved future operation. Provider-specific values remain prerequisites until a production platform, database, image store, credentials path, and change process are selected. Do not copy local connection values into this runbook or use production credentials during local acquisition.

1. **Verify the destination:** identify and independently verify the production account, region, database, storage destination, and operator permissions using the selected provider's approved controls. Stop if any target is ambiguous. Record the approved change and exact destination in the production change record.
2. **Prepare the release:** pin the reviewed source archive and SHA-256 values; verify current metadata and image rights evidence and required attribution. Confirm which catalog migration files are pending against production migration history, and review the exact migration and import plan with the service owner.
3. **Back up before changes:** take a verified, restorable pre-change database backup and any required storage backup. Record the backup identifier and restoration procedure; do not proceed until restore readiness is confirmed.
4. **Apply only approved changes:** use the chosen platform's documented commands and credentials handling to apply only reviewed pending migrations and import metadata. Keep image registration withheld unless the separate current-rights and per-asset evidence gate is satisfied. Provider-specific commands and values must be supplied and reviewed before execution.
5. **Smoke-check:** verify migration state, import counts (accepted, updated, held, rejected, unmatched), representative catalog lookups, Admin review behavior, and relevant application health. Verify image access only if images were separately approved and registered.
6. **Rollback:** if a migration, import, or smoke check fails, stop further changes, follow the reviewed recovery procedure, restore from the verified backup where necessary, and verify application health and data consistency. Record the failure and rollback outcome; do not report the production change as successful until checks pass.

This runbook is a plan, not authorization to access production. Destination details, backup mechanism, migration commands, secrets handling, storage configuration, monitoring checks, and rollback commands are provider-specific prerequisites and must be filled and approved before any production operation.
