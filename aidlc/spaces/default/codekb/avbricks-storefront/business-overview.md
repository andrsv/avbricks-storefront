# Business Overview

## Domain and Purpose

This repository is a multi-tenant loose-parts storefront built on Medusa and Next.js. The backend holds application-owned state in PostgreSQL. Rebrickable bulk data is the documented source for catalog part, color and category metadata. Bricqer is intended to remain authoritative for live tenant inventory, prices, reservations and fulfillment, but a Bricqer connector is not present in the scanned implementation.

## Key Capabilities

- Tenant records and seller membership/invitation flows establish tenant context and seller access.
- Tenant-linked published products are exposed through a dedicated storefront catalog route.
- Operators can import locally acquired part, color and category CSVs with source/version/license/attribution provenance.
- Optional image assets are imported separately, only when files and per-asset rights evidence are provided.
- Storefront pages display tenant catalog products, search results and product metadata; UCP REST and MCP interfaces expose catalog/cart/checkout preparation.
- Payment authorization and order placement are deliberately disabled pending external decisions and integration prerequisites.

## Catalog Refresh Relevance

The current catalog feature is not a weekly refresh service. Operators obtain official-source downloads, check current terms, prepare a manifest, and invoke a local import command. Import results include imported/updated/rejected/unmatched counts. Invalid and unmatched rows are returned for operator review, but no durable exception queue or per-row disposition is implemented. The active `catalog-refresh` request to acquire and publish clean metadata automatically while holding exceptions for review therefore extends beyond the current system.

The importer changes catalog metadata records; it does not infer inventory, prices, product availability or tenant ownership. Preserve the separation. Images are an optional, distinct import stream and should remain blocked until commercial permission and attribution are verified.

## Business Boundaries

- Catalog source metadata is global reference data; tenant product linkage is separately represented.
- Tenant stock/prices and fulfillment belong to the external Bricqer system by stated project boundary, not the catalog importer.
- Source provenance records source, URL, retrieval time, version/hash, license and attribution, but code cannot establish that the submitted rights statement is legally sufficient.
- A successful import is not proof of license compliance; source terms must be rechecked at acquisition time.

## Evidence

See `README.md:3,55-63,94`, `docs/catalog-data-acquisition.md:3-54`, `apps/backend/src/modules/catalog/importer.ts`, and `apps/backend/src/scripts/import-catalog.ts`.
