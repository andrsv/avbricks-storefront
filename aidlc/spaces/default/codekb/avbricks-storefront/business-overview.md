# Business Overview

## Domain and Purpose

This repository provides a multi-tenant loose-parts storefront using Medusa commerce primitives and a Next.js storefront. Catalog reference data is imported separately from sellable Products and inventory. The focused scan covered catalog inputs, catalog and mock-BrickLink import paths, and storefront Product/cart quantity behavior; it did not re-scan the full repository.

## Key Capabilities

- Catalog import accepts parts, colors, categories, and a provenance manifest; optional image assets are a separate input.
- `part_categories.csv` supplies category names keyed by ID. The importer resolves `parts.csv.part_cat_id` and stores both category ID and name with each catalog part.
- A local fixed mock BrickLink fixture is matched to catalog parts and mapped colors, reviewed in an Admin UI, and applied through a backend workflow.
- The mock import creates or updates local Medusa Products and inventory levels, records import groups and runs, and disables remote BrickLink updates.
- The storefront supports variant selection, add-to-cart, and cart quantity changes through Medusa APIs. The cart quantity selector currently exposes a fixed maximum of 10.

## Intent-Relevant Catalog Findings

The earlier broader scan sampled `parts.csv` row `3001` (“Brick 2 x 4”, category ID `11`), `part_categories.csv` (`11` → “Bricks”), and multiple `inventory_parts.csv` color IDs for `3001`. Those data files are not included in the refreshed exact 23-file snapshot and were not revisited. Current source code still shows the catalog importer resolving category IDs/names; the mock import lookup only requests part number/name, and the Product creation payload does not attach a Medusa Product category.

The current mock grouping identity includes catalog part ID, source color ID, condition, unit price, and tenant. Matching source rows within one identity are quantity-summed. A change to color or price creates a different group identity and local Product, rather than a single product containing color variants. `3001` is one of the fixture part numbers, making it a relevant example for requirements analysis.

## Inventory and Quantity Context

Cart quantity updates call the storefront cart action and Medusa `updateLineItem`. In the cart row UI, the quantity maximum is hardcoded to 10 and accompanied by a TODO to fetch actual maximum inventory. The product page's add-to-cart path submits quantity 1. The scanned tenant storefront Product endpoint selects variant IDs/options but does not select or return inventory levels. The user-reported error text was not located verbatim in scanned source; the scan does not identify its root cause.

## Boundaries and Evidence

- Catalog reference parts/categories/colors are separate from tenant ownership, Products, and inventory.
- Mock fixture import is local; remote update operations explicitly reject requests.
- Catalog import evidence: `apps/backend/src/modules/catalog/importer.ts`, `models/catalog-part.ts`, and `service.ts`.
- Part/color grouping and local inventory: `apps/backend/src/workflows/mock-bricklink-import/logic.ts` and `index.ts`.
- Quantity UI and API calls: `apps/storefront/src/modules/cart/components/item/index.tsx`, `lib/data/cart.ts`, and `modules/products/components/product-actions/index.tsx`.
- CSV findings are sample-level only; the CSV files were skimmed rather than analyzed in full.

## Prior CodeKB Context

Existing prose about tenant membership, UCP, search, payment, catalog licensing, deployment, and other broader product behavior is retained from the stale CodeKB, but was not re-verified in this focused snapshot. Its former deep scan paths are demoted to shallow in `reverse-engineering-timestamp.md`.

### Prior Findings Preserved from the Older Snapshot

The earlier CodeKB described a multi-tenant loose-parts storefront built on Medusa and Next.js, with PostgreSQL-backed application state and Rebrickable bulk data as the implemented catalog source. Tenant records and seller membership/invitations establish access; tenant-linked published Products are exposed through a dedicated storefront route. Storefront pages, search, UCP REST and MCP interfaces were documented as existing; payment authorization and order placement were deliberately disabled.

The earlier catalog-import description records operator-supplied downloads, manifest provenance, validation, held exceptions, Admin review, and separate optional image ingestion gated by rights evidence. It notes that import changes catalog metadata rather than inventory, price, Product availability, tenant ownership, or absent-from-source deletion. Operators must verify terms and legal sufficiency; the importer does not acquire or schedule source downloads.

The older snapshot recorded Bricqer as an external boundary for tenant stock/pricing and described the proposed mock import as not yet implemented at that time. The current snapshot supersedes only that implementation status: a fixed local mock import now exists, while no live BrickLink calls or marketplace writes were found in the focused code.
