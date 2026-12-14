# Business Overview

## Domain and Purpose

This repository is a multi-tenant loose-parts storefront built on Medusa and Next.js. The backend holds application-owned state in PostgreSQL. Rebrickable bulk data is the implemented source for catalog part, color and category metadata. The user-confirmed mock-sync intent explores a separate BrickLink-shaped import path and conversion from reference records to sellable Products; that BrickLink path is not implemented in the scanned code.

## Key Capabilities

- Tenant records and seller membership/invitation flows establish tenant context and seller access.
- Tenant-linked published products are exposed through a dedicated storefront catalog route.
- Operators can import locally acquired part, color and category CSVs with source/version/license/attribution provenance.
- Optional image assets are imported separately, only when files and per-asset rights evidence are provided.
- Invalid/unmatched catalog rows persist as held exceptions for review; authenticated Admin users can reject or resolve held rows, with actor and action history.
- Storefront pages display tenant catalog products, search results and product metadata; UCP REST and MCP interfaces expose catalog/cart/checkout preparation.
- Payment authorization and order placement are deliberately disabled pending external decisions and integration prerequisites.

## Catalog Refresh Relevance

The current catalog feature is an operator-run Rebrickable import, not a scheduled refresh service. Operators obtain official-source downloads, check current terms, prepare a manifest, and invoke a local import command. Import results include imported/updated/held/rejected/unmatched counts; invalid, unmatched, and ambiguous rows are held with source row and validation details, and review dispositions are recorded. The system does not acquire or schedule source downloads. The importer changes catalog metadata records; it does not infer inventory, prices, Product availability or tenant ownership. Images are an optional, distinct import stream and should remain blocked until commercial permission and attribution are verified.

## Mock BrickLink Import and Sellable Product Gap

The requested first-store demonstration is not an existing repository capability. The scanned application has no BrickLink client, mock BrickLink API, Admin import launcher, preview/confirm flow, or importer that creates Medusa Product records. Existing catalog reference rows and sellable commerce Products are separate concerns. The storefront uses `metadata.catalog_part_number` for optional catalog enrichment, while the independent tenant-product link establishes the store association. The existing base seed creates general Medusa Products and inventory levels; the separate demo script creates 50 generic products. Neither seed ties Product records to catalog imports or a store-specific import review.

The mock should reproduce the documented API resource shape without using real credentials, making live BrickLink calls, or writing to a marketplace. Keep the imported-data review/confirmation step separate from local Product/listing/inventory creation. The intent's stated 20-item count and exclusions are recorded in its intent artifact; this scan does not add requirements.

## Business Boundaries

- Catalog source metadata is global reference data; tenant Product linkage is separately represented.
- Tenant stock/prices and fulfillment belong to the external Bricqer system by the existing project boundary, not the catalog importer. The active mock intent explicitly excludes live marketplace operations and treats its initial import independently of future store roles.
- Source provenance records source, URL, retrieval time, version/hash, license and attribution, but code cannot establish that the submitted rights statement is legally sufficient.
- A successful import is not proof of license compliance; source terms must be rechecked at acquisition time.
- Catalog import does not delete records absent from a later source snapshot.
- The stored BrickLink API manual is legacy documentation; use the current official v3 pages and terms for any future real connector. The repository records a user-reported permission to store the legacy copy, not an independent legal determination.

## Evidence

Current import implementation: `apps/backend/src/modules/catalog/importer.ts`, `apps/backend/src/modules/catalog/service.ts`, and `apps/backend/src/scripts/import-catalog.ts`. Existing Admin review: `apps/backend/src/admin/routes/catalog-exceptions/page.tsx` and `apps/backend/src/api/admin/catalog-exceptions/`. Storefront Product-to-catalog decoration: `apps/backend/src/api/storefront/products/route.ts`. BrickLink reference: `docs/bricklink-api-research.md` and `docs/bricklink-api-legacy-manual.html`.

Earlier tenant, storefront, UCP, search and payment observations are preserved in the existing CodeKB prose; paths outside this focused scan are listed as shallow in the timestamp.
