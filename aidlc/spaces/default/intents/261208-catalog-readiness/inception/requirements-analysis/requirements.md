# Catalog Acquisition and Local Import Requirements

## Intent Analysis

Make the catalog setup repeatable on localhost: acquire official metadata and LDraw part-image archives, preserve source evidence, apply any required database migrations, and import the catalog into the local Medusa database. Provide a production procedure that can be followed later, without downloading data to or changing production as part of this work.

## Existing System Context

- The catalog importer is an operator-run CLI, not a downloader or scheduled refresh service. It consumes `parts.csv`, `colors.csv`, `part_categories.csv`, and `catalog-manifest.json`; it can separately process `images.csv` and local image files. See `apps/backend/src/scripts/import-catalog.ts` and `docs/catalog-data-acquisition.md`.
- The existing importer validates source/license/attribution evidence and stores accepted catalog data and held exceptions. It does not infer inventory, prices, tenant ownership, or availability.
- The source directory `catalog/` currently contains the required metadata CSVs and Dark Red (`320`) images. The required catalog manifest and image import manifest were not present in the inspected listing.
- The user supplied `https://cdn.rebrickable.com/media/downloads/all_downloads.zip?1796740042.754888`. On 2026-12-09, both this URL and the same URL without the query string returned HTTP 200 as a ZIP with a reported content length of 20,379,207 bytes. The user supplied `https://cdn.rebrickable.com/media/downloads/ldraw/parts_320.zip`; it returned HTTP 200 as a ZIP with a reported content length of 50,915,795 bytes. These checks confirm reachability, not archive contents or licensing.

## Functional Requirements

### FR1 — Acquire catalog metadata

The acquisition tool shall download the Rebrickable full-download archive from the supplied URL, validate it, and stage the importer-required metadata files without calling the API for complete catalog lists.

- **FR1.1** Use the reachable canonical URL `https://cdn.rebrickable.com/media/downloads/all_downloads.zip` as the default source. Permit an operator-supplied replacement URL so the process can be updated if Rebrickable changes its download endpoint.
- **FR1.2** Verify that the archive is a readable ZIP and contains `parts.csv`, `colors.csv`, and `part_categories.csv` before replacing or staging any existing inputs. Fail visibly if an expected file is absent or invalid.
- **FR1.3** Preserve the downloaded archive and record its source URL, retrieval time, and SHA-256 digest alongside the extracted files.
- **Acceptance:** Given an accessible archive containing all required CSVs, when the operator runs the acquisition tool, then it stages the three files and records provenance. Given a failed response, invalid archive, or missing CSV, then it reports the failure and leaves existing staged files unchanged.

### FR2 — Acquire LDraw image archives by catalog color

The acquisition tool shall download the official LDraw parts archive for every color ID in the selected `colors.csv`, using the user-provided `parts_320.zip` URL as the pattern reference.

- **FR2.1** Construct each archive URL using `https://cdn.rebrickable.com/media/downloads/ldraw/parts_<color_id>.zip`; do not derive IDs from color names or fetch non-LDraw image sources.
- **FR2.2** Record each color ID, source URL, retrieval time, archive size, and SHA-256 digest. Report per-color success and failure so an incomplete run is not presented as complete.
- **FR2.3** Make reruns safe: keep validated archives, replace files only after a new archive has downloaded and passed validation, and support retrying failed colors without discarding successful downloads.
- **FR2.4** Require current terms and attribution evidence for the intended use before downloaded assets are registered or published. The user-supplied terms copy identifies LDraw parts archives as the bulk image source, but also warns that some catalog images may be LEGO-owned; downloading an archive alone is not rights verification.
- **Acceptance:** Given a color ID in `colors.csv`, when its archive is available, then the tool stores and reports the validated archive under that ID. Given a missing or invalid archive, then that color is reported as failed and other color downloads remain usable. No image is registered or published without the required evidence.

### FR3 — Apply local migrations and import the catalog

The operator shall be able to apply pending catalog schema migrations and import the supplied catalog into the localhost PostgreSQL database `medusa_storefront`.

- **FR3.1** Use the repository's Medusa migration mechanism and existing migration history. Run only pending, required migrations; do not drop/reset the database or rewrite existing migrations.
- **FR3.2** Import `parts.csv`, `colors.csv`, and `part_categories.csv` through the existing catalog importer with a complete `catalog-manifest.json`. The importer shall retain its validation, provenance, idempotent upsert, and held-exception behavior.
- **FR3.3** Register downloaded images locally only when the image manifest, configured storage directory, source URL, license/permission evidence, attribution, and per-asset validation meet the existing importer contract. If evidence is insufficient, metadata import may proceed while image registration is withheld and reported.
- **FR3.4** Report migration outcome and import counts, including accepted, updated, held, rejected, and unmatched rows. A failed migration or invalid source manifest shall stop the relevant operation with a visible error; it shall not be reported as a successful import.
- **Acceptance:** Given the expected local database and valid source files/evidence, when the operator runs the prescribed migration and import commands, then catalog data is imported and a result report is produced. Repeating the import with the same source does not create duplicate natural-key records. No production database is contacted.

### FR4 — Reproduce catalog and database setup

The project shall document the steps and evidence required to recreate the local catalog state in a future production environment.

- **FR4.1** Record migration order, source archive URLs, retrieval time, source/version identifiers, hashes, applicable license wording, required attribution, import command, environment configuration names, and import results.
- **FR4.2** Provide a production runbook that requires a verified production target, pre-change backup, reviewed migration/import plan, storage configuration, post-change smoke checks, and rollback steps. Keep infrastructure-specific values as explicit prerequisites until a production platform is selected.
- **FR4.3** Production downloads, migrations, imports, and data changes are out of execution scope for this work; the deliverable is a plan only.
- **Acceptance:** Given the runbook and retained source/evidence files, an operator can identify the ordered steps and prerequisites for a future production import without relying on undocumented local state. No production action occurs during the localhost setup.

## Non-Functional Requirements

### NFR1 — Data integrity and recoverability

Archive downloads and imports shall be verifiable by SHA-256 and shall not replace a previously valid staged file until the replacement passes archive validation. Failed operations must leave enough logs and provenance to diagnose and retry them.

### NFR2 — Safe extraction and transport

All source downloads shall use HTTPS. ZIP extraction shall reject path traversal and unexpected output paths, and downloader errors shall be surfaced rather than silently skipped.

### NFR3 — Rights and attribution evidence

Metadata and image imports shall retain their source, version or digest, retrieval time, applicable license/permission evidence, and required attribution. The tool shall not represent these fields as a legal determination.

### NFR4 — Local/production isolation

Migration and import commands for this task shall target localhost only. Production credentials and connection values shall not be printed, copied into generated artifacts, or used by the local workflow.

## Constraints

- The current application is a Medusa v2 backend with a PostgreSQL database and an existing catalog module/importer.
- The local source directory is `catalog/`; the user previously identified the local database as `medusa_storefront`.
- The user-provided Rebrickable terms and API copies have no visible retrieval date. The Downloads and Terms pages previously returned HTTP 403 to the research environment. The CDN archive links were reachable on 2026-12-09, but the terms' currentness and archive contents still require verification.
- The full-download archive URL supplies one ZIP rather than separate direct URLs for each CSV.
- Production hosting and image storage have not been selected.

## Assumptions & Open Questions

### Assumptions

- [assumption] The supplied `all_downloads.zip` archive contains the three required CSVs. The acquisition tool must verify this before using it.
- [assumption] The `parts_<color_id>.zip` pattern applies to each color ID represented in the selected `colors.csv`; the downloader must report IDs whose archives are unavailable.
- [assumption] “Production download plan” means a documented, implementation-neutral procedure only; production actions require a separately identified target and approval.
- [assumption] Local catalog image registration is desired, subject to the source-rights and attribution checks in FR2.4 and FR3.3.

### Open Questions

None.

## Out of Scope

- Any production download, migration, import, or other production database change.
- A scheduled or unattended production refresh.
- Inventory, pricing, tenant ownership, availability, fulfillment, or Bricqer integration.
- Non-LDraw images, including images whose rights cannot be established.

## Sources

- `[desc]` Initial description: “ok, so we got some scripts for importing catalog. Also we have some migration scripts. I see that we already have a database with many tables locally. It's important that we keep track of how database is created and migrated so that we can replicate everything in production database once we get into production. For now we are only working on localhost. Do we have enough information so that we will be able to reproduce everything in prod? And can you help me set up the new catalog on localhost?”
- `[scope]` Workflow-selected scope: express.
- `[Q1]` Local database actions: apply pending catalog migrations and import when source files are available; the user later explicitly requested local catalog import and migration scripts if necessary.
- `[Q2]` Catalog source files: user identified `catalog/` as the directory containing the downloaded catalog.
- `[Q3]` Metadata source: user supplied Rebrickable terms/API copies and chose to obtain official source links.
- `[Q4]` Image scope: user requested photos and said other colors have similar files; recorded as all catalog color IDs. The user also requested a production download plan without production changes.
- `[Q5]` Metadata archive URL: `https://cdn.rebrickable.com/media/downloads/all_downloads.zip?1796740042.754888`.
- `[Q6]` Image import: user selected local registration/import when required source and rights evidence is available.
- Existing project guidance: `docs/catalog-data-acquisition.md`, `docs/catalog-metadata-research.md`, `aidlc/spaces/default/codekb/avbricks-storefront/business-overview.md`, `architecture.md`, and `code-structure.md`.
