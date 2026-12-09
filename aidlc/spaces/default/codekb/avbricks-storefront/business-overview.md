# Business Overview

## Domain and Purpose

This repository is a multi-tenant loose-parts storefront built on Medusa and Next.js. The backend holds application-owned state in PostgreSQL. Rebrickable bulk data is the documented source for catalog part, color and category metadata. Bricqer is intended to remain authoritative for live tenant inventory, prices, reservations and fulfillment, but a Bricqer connector is not present in the scanned implementation.

## Key Capabilities

- Tenant records and seller membership/invitation flows establish tenant context and seller access.
- Tenant-linked published products are exposed through a dedicated storefront catalog route.
- Operators can import locally acquired part, color and category CSVs with source/version/license/attribution provenance.
- Optional image assets are imported separately, only when files and per-asset rights evidence are provided.
- Invalid/unmatched catalog rows persist as held exceptions for review; authenticated Admin users can reject or resolve held rows, with actor and action history.
- Storefront pages display tenant catalog products, search results and product metadata; UCP REST and MCP interfaces expose catalog/cart/checkout preparation.
- Payment authorization and order placement are deliberately disabled pending external decisions and integration prerequisites.

## Catalog Refresh Relevance

The current catalog feature is an operator-run import, not a scheduled refresh service. Operators obtain official-source downloads, check current terms, prepare a manifest, and invoke a local import command. Import results include imported/updated/held/rejected/unmatched counts; invalid, unmatched, and ambiguous rows are held with source row and validation details, and review dispositions are recorded. The system does not acquire or schedule source downloads. The importer changes catalog metadata records; it does not infer inventory, prices, product availability or tenant ownership. Images are an optional, distinct import stream and should remain blocked until commercial permission and attribution are verified.

## Business Boundaries

- Catalog source metadata is global reference data; tenant product linkage is separately represented.
- Tenant stock/prices and fulfillment belong to the external Bricqer system by stated project boundary, not the catalog importer.
- Source provenance records source, URL, retrieval time, version/hash, license and attribution, but code cannot establish that the submitted rights statement is legally sufficient.
- A successful import is not proof of license compliance; source terms must be rechecked at acquisition time.
- Catalog import does not delete records absent from a later source snapshot.

## Evidence

See `docs/catalog-data-acquisition.md`, `apps/backend/src/modules/catalog/importer.ts`, `apps/backend/src/modules/catalog/service.ts`, and `apps/backend/src/scripts/import-catalog.ts`. Tenant, storefront and UCP details below this focused catalog scope are retained from the prior scan and were not re-verified in this run.
