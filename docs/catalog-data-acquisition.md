# Catalog data acquisition and import

This project imports only loose-part metadata from Rebrickable. It does not scrape catalog pages or download files from an unpublished endpoint. Operators must obtain source files through Rebrickable's official [Downloads page](https://rebrickable.com/downloads/) and independently confirm that the current terms permit the intended use before importing data.

## Metadata files

Download and place these files together in a local directory:

- `parts.csv` with `part_num`, `name`, and `part_cat_id` columns
- `colors.csv` with `id`, `name`, `rgb`, and `is_trans` columns
- `part_categories.csv` with `id` and `name` columns
- `catalog-manifest.json` with the retrieval date, source version, license, and attribution

Use the downloaded files unchanged. The importer records their SHA-256 digest and stores the source name, official source URL, retrieval date, source version, license, and attribution with each import. If the source does not identify a version, the digest is used as the version identifier. Re-imports update matching parts and colors instead of creating duplicates. The importer does not infer inventory, prices, or part/color availability.

Create `catalog-manifest.json` for each acquisition. Replace the placeholders only with values checked against the current source terms:

```json
{
  "retrievedAt": "YYYY-MM-DDTHH:mm:ssZ",
  "sourceVersion": "version-or-release-label",
  "license": "Exact applicable license or terms",
  "attribution": "Exact required attribution"
}
```

The `sourceVersion` property is optional. `retrievedAt`, `license`, and `attribution` are required. Do not use this sample text as a grant of rights or as a substitute for reading the terms.

## Image assets

Image import is optional and is deliberately separate from metadata import. Before preparing an image manifest:

1. Confirm that the published bulk LDraw-rendered image source's current terms allow commercial use and the intended redistribution and storage.
2. Verify rights for each file, record a direct HTTPS URL to the applicable license or permission evidence, and preserve the exact required attribution.
3. Keep the approved image files under the configured `CATALOG_IMAGE_STORAGE_DIR`. Use normalized relative storage keys with PNG, JPEG, or WebP extensions.
4. Do not use Bricqer gallery images, BrickLink or BrickOwl content, or LEGO-owned photos without written permission.

If current terms or per-file rights cannot be verified, do not add `images.csv` or copy the image. Rebrickable's download and terms pages returned HTTP 403 during the implementation's live check, so the project has not independently confirmed the current image license. Recheck the terms before every acquisition.

`images.csv` must contain `part_num`, `storage_key`, `source_url`, `license`, `license_url`, `attribution`, and `commercial_use`. Set `commercial_use` to `true` only after the checks above. Use `https://rebrickable.com/downloads/` as `source_url`; the importer rejects other source URLs. The importer rejects rows without explicit commercial-use confirmation, attribution, an HTTPS license URL, a matching part, or a file present inside the configured storage directory. It also rejects traversal paths and unsupported image formats.

The importer validates and records the operator-provided evidence fields, but it cannot determine whether a license statement or permission is legally sufficient. The operator is responsible for that verification.

## Run and review

Set `CATALOG_IMAGE_STORAGE_DIR` in `apps/backend/.env` when importing images. The directory must exist and contain each file referenced by `images.csv`. Then run from the project root:

```powershell
npm run catalog:import --workspace=@dtc/backend -- --source-dir .\catalog-downloads
```

Without `images.csv`, the command imports metadata only. The output reports imported and updated catalog records, rejected rows, unmatched rows, and the source version. Review every rejection and unmatched row before relying on the resulting catalog. In particular, unmatched category references and image part numbers are reported rather than silently mapped or imported.

Do not treat a successful import as confirmation of licensing. Retain the original downloads and the evidence used to verify source terms according to the organization's record-retention policy.
