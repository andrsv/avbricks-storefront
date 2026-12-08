# Catalog data acquisition and import

Catalog refresh is an ad-hoc, operator-run process. The existing `catalog:import` entry point reads official-source files supplied from a local directory; it does not schedule jobs, scrape catalog pages, acquire source files, or download from an unpublished endpoint. Operators must independently confirm that the current terms permit the intended use before importing data. The project has not verified current Rebrickable terms, so no catalog or image downloads are performed by this change.

## Metadata files

Obtain the official metadata files outside the application and place them together in a local directory:

- `parts.csv` with `part_num`, `name`, and `part_cat_id` columns
- `colors.csv` with `id`, `name`, `rgb`, and `is_trans` columns
- `part_categories.csv` with `id` and `name` columns
- `catalog-manifest.json` with the official source identifier, retrieval date, optional source version, applicable license, and required attribution

Use the downloaded files unchanged. The importer records their SHA-256 digest and stores the source name, official source URL, retrieval date, source version, license, and attribution with each import. If the source does not identify a version, the digest is used as the version identifier. Re-imports update matching parts and colors instead of creating duplicates. The importer does not infer inventory, prices, or part/color availability.

Create `catalog-manifest.json` for each acquisition. Replace the placeholders only with values checked against the current source terms:

```json
{
  "source": "Rebrickable",
  "retrievedAt": "YYYY-MM-DDTHH:mm:ssZ",
  "sourceVersion": "version-or-release-label",
  "license": "Exact applicable license or terms",
  "attribution": "Exact required attribution"
}
```

The `source` property must be `Rebrickable`. `sourceVersion` is optional; when absent, the import uses the SHA-256 digest as the version identifier. `retrievedAt`, `license`, and `attribution` are required. The importer fails before writing anything when the source is missing or different, or when license/attribution evidence is empty or an obvious placeholder. This is a format and evidence-presence check, not a legal determination: do not use this sample text as a grant of rights or as a substitute for reading the current terms.

## Image assets

Image input is optional and remains separate from metadata validation. No image may be copied or published until an operator verifies current permission for the intended commercial use and storage/redistribution and verifies the required attribution for that asset. Before preparing an image manifest:

1. Confirm that the published bulk LDraw-rendered image source's current terms allow commercial use and the intended redistribution and storage.
2. Verify rights for each file, record a direct HTTPS URL to the applicable license or permission evidence, and preserve the exact required attribution.
3. Keep the approved image files under the configured `CATALOG_IMAGE_STORAGE_DIR`. Use normalized relative storage keys with PNG, JPEG, or WebP extensions.
4. Do not use Bricqer gallery images, BrickLink or BrickOwl content, or LEGO-owned photos without written permission.

If current terms or per-file rights cannot be verified, do not add `images.csv` or copy the image. Rebrickable's download and terms pages returned HTTP 403 during an earlier live check, so the project has not independently confirmed the current image license. Recheck the terms before every acquisition. The importer never fetches image files; it only considers operator-provided local files after the required evidence, source URL, format, path, and storage checks pass.

`images.csv` must contain `part_num`, `storage_key`, `source_url`, `license`, `license_url`, `attribution`, and `commercial_use`. Set `commercial_use` to `true` only after the checks above. Use `https://rebrickable.com/downloads/` as `source_url`; the importer rejects other source URLs. The importer rejects rows without explicit commercial-use confirmation, attribution, an HTTPS license URL, a matching part, or a file present inside the configured storage directory. It also rejects traversal paths and unsupported image formats.

The importer validates and records the operator-provided evidence fields, but it cannot determine whether a license statement or permission is legally sufficient. A `commercial_use` value of `true` is not proof by itself. The operator is responsible for verifying current rights and attribution before preparing the local image file and manifest.

## Run and review

Set `CATALOG_IMAGE_STORAGE_DIR` in `apps/backend/.env` when importing images. The directory must exist and contain each file referenced by `images.csv`. Then run from the project root:

```powershell
npm run catalog:import --workspace=@dtc/backend -- --source-dir .\catalog-downloads
```

Without `images.csv`, the command imports metadata only. Its report includes:

- `accepted` / `imported`: new catalog records published
- `updated`: existing natural-key records refreshed
- `held`: invalid, unmatched, or ambiguous source rows saved for review
- `rejected`: held rows an operator has finally rejected (initially zero for a new import)
- `unmatched`: a diagnostic subset of held rows

Valid metadata rows publish only after source-level evidence passes. Held rows are not published; their file, row, source key/version, validation reason, and status are kept with the import. Re-imports preserve natural-key idempotency, and catalog records absent from a later snapshot are not deleted.

Open Medusa Admin at `/app/catalog-exceptions` to list and inspect held rows. An authenticated Admin user can reject a row or resolve it after correcting the source and successfully re-importing the corrected row. The server verifies that the accepted natural key came from a later import before allowing resolution. Every disposition records the Admin actor, action, timestamp, and resulting status; review history is append-only. A review action never bypasses source-level or row validation.

Cron automation and automated source acquisition are future work and are not enabled. No image is imported until current permission and required attribution are verified by the operator. Retain the original downloads and evidence used to verify source terms according to the organization's record-retention policy.

Do not treat a successful import as confirmation of licensing. Retain the original downloads and the evidence used to verify source terms according to the organization's record-retention policy.
