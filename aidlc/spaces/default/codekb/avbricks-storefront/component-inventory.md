# Component Inventory

## Components Deeply Analyzed in This Run

### Catalog Metadata Import

- **Location**: `apps/backend/src/modules/catalog/importer.ts`, `models/catalog-part.ts`, `service.ts`
- **Responsibility**: Parse and validate catalog CSV records; resolve part category IDs to names; persist catalog part/color/import records and held exceptions.
- **Dependencies**: Medusa module service and the operator-supplied parts, categories, colors, manifest, and optional images.
- **Intent relevance**: `part_number` is unique catalog identity; category ID/name are stored on the part. An earlier broader scan sampled row `3001` mapping category ID `11` to `Bricks`; that CSV evidence was not rechecked in the refreshed 23-file snapshot.

### Mock BrickLink Fixture and Matching

- **Location**: `apps/backend/src/modules/mock-bricklink/fixture.ts`
- **Responsibility**: Define a fixed local inventory fixture, map source part numbers to catalog parts, and map BrickLink color IDs to Rebrickable colors.
- **Dependencies**: Catalog part and color lookup records.
- **Limitations**: This is a fixed fixture, not a live BrickLink client.

### Mock BrickLink Import Workflow

- **Location**: `apps/backend/src/modules/mock-bricklink/`, `apps/backend/src/workflows/mock-bricklink-import/`, `apps/backend/src/api/admin/mock-bricklink/`
- **Responsibility**: Persist tenant-scoped selections/groups/runs; preview and reconcile local products; group selected inventory; create/update Products, variants, stock levels, prices, and links; compensate completed steps on failure.
- **Dependencies**: Catalog and tenant modules, Medusa Product/Inventory/Pricing/Link services, fixed fixture, Admin API.
- **Intent relevance**: Current identity contains catalog part, color, condition, and price; part/color values therefore produce separate groups. The Product payload stores catalog identity in metadata but does not apply catalog category.

### Tenant-Scoped Storefront Product API

- **Location**: `apps/backend/src/api/storefront/products/route.ts`
- **Responsibility**: Filter published Products to tenant context, apply supported filters/pagination, and decorate with catalog name/number and optional image information.
- **Dependencies**: Tenant context, tenant-product filtering, catalog module, Medusa query API.
- **Limitations**: The selected variant response does not include inventory quantity.

### Storefront Product Variant and Cart Quantity

- **Location**: `apps/storefront/src/modules/products/components/product-actions/`, `apps/storefront/src/modules/cart/components/item/index.tsx`, `apps/storefront/src/lib/data/cart.ts`
- **Responsibility**: Select Product variants, add quantity 1 to cart, and update cart line quantities.
- **Dependencies**: Medusa types/SDK and server-side cart actions.
- **Known gap**: Cart quantity is a fixed select capped at 10 and does not display a verified available inventory count.

## Other Components Retained from Prior CodeKB

The following inventory descriptions are preserved from the previous CodeKB scan and are not deep-verified by this run:

- **Catalog Exception Review** — Admin review of held catalog source rows; depends on catalog service and authenticated Admin actor.
- **Catalog PostgreSQL Schema and Migrations** — Catalog model/migration set for parts, colors, imports, image assets and review records; production migration procedure is not re-verified.
- **Catalog Exception Administration API** — Admin list/reject/resolve routes and matching page.
- **Backend Runtime and Seed Configuration** — Medusa runtime configuration, command scripts and demo seed flows.
- **Tenant and Seller Identity** — Tenant, membership, invitation and signed-host behavior.
- **Tenant Workflows and Module Link** — Tenant workflows and Tenant-to-Product relation.
- **UCP Adapter** — Prior inventory describes UCP REST/MCP discovery and operations; not re-verified.
- **Commerce Search Index** — Prior inventory describes Product search index and known update-event gaps; not re-verified.
- **Workspace and Runtime Configuration** — Prior inventory describes npm/Turbo, Medusa and Next configuration; manifests were outside this scan.
- **Demo Product and Inventory Seed** — Prior inventory describes baseline/demo seed behavior; not re-verified.
- **Commerce Product and Inventory Relationship** — Medusa core Product/Inventory relationship; only mock workflow-level link usage was inspected here.
- **Storefront Catalog Experience** — Prior inventory describes broader tenant catalog/search UI; only the focused Product actions and cart paths were inspected.

## Inventory Freshness

The prior inventory described a BrickLink mock import as not implemented. That description was true of the earlier scan snapshot only; this snapshot contains a fixed fixture, Admin review UI, API, persisted group/run state, and local Product/inventory workflow. The timestamp scope records the current verified files and demotes prior deep paths not re-verified here.

### Additional Prior Component Notes Preserved

Earlier inventory notes say the catalog exception API is authenticated and records Admin actor/action history; the tenant/seller module defines tenant/domain records, membership, invitations and authorization; tenant workflows and the Tenant-to-Product link establish tenant ownership; and backend middleware enforces tenant scope on storefront/product/cart boundaries. The previous scan also catalogued UCP, Product search indexing, runtime configuration, and baseline/demo Product inventory seeding. These are retained context rather than current verification.
