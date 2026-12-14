# Dependencies

## External Runtime Dependencies

| Package family | Use |
|---|---|
| Medusa v2 (`@medusajs/medusa`, framework, CLI, core flows) | Commerce application, modules, workflows, APIs, auth, search and migration tooling |
| PostgreSQL / `pg` | Persistent application and catalog state |
| Next.js / React | Storefront server rendering, routing, middleware and UI (prior scan) |
| `@medusajs/js-sdk` and `@medusajs/types` | Storefront-to-Medusa API access and contracts (prior scan) |
| Zod | Backend request validation |
| Jest / `@swc/jest` / Medusa test utilities / Node test runner | Unit, integration and bootstrap test execution declarations |
| Redis | Documented production worker infrastructure; no custom catalog worker found (prior scan) |
| Stripe / Adyen SDKs | Declared payment integrations; active payment flow is explicitly disabled (prior scan) |

No BrickLink SDK or HTTP client was found in the inspected manifests or source. BrickLink documentation is reference material only; the requested API surface is to be mocked locally.

## Internal Dependency Graph

```text
apps/backend/src/scripts/import-catalog.ts
  -> modules/catalog/index.ts
  -> modules/catalog/service.ts
  -> modules/catalog/importer.ts
  -> modules/catalog/models/{catalog-import,catalog-part,catalog-color,catalog-image-asset,catalog-import-exception,catalog-import-exception-review}.ts

apps/backend/src/api/admin/catalog-exceptions/route.ts
  -> modules/catalog/index.ts
  -> modules/catalog/service.ts
  -> catalog import exception models
  -> Medusa authenticated request scope

apps/backend/src/api/admin/catalog-exceptions/[id]/route.ts
  -> Zod action schema
  -> modules/catalog/service.ts
  -> Admin actor ID from authenticated request

apps/backend/src/api/middlewares.ts
  -> authenticate("user", ["session", "bearer"]) for catalog exception routes

apps/backend/src/api/storefront/products/route.ts
  -> api/utils/{tenant-context,tenant-products}.ts
  -> modules/catalog/service.ts (optional metadata catalog-part enrichment)
  -> Medusa QUERY/Product module

apps/backend/src/links/tenant-product.ts
  -> Tenant module linkable.tenant
  -> Medusa Product module linkable.product

apps/backend/src/admin/routes/catalog-exceptions/page.tsx
  -> /admin/catalog-exceptions GET and /admin/catalog-exceptions/{id} PATCH
  -> catalog exception view model

apps/backend/src/migration-scripts/initial-data-seed.ts
  -> Medusa Product workflows
  -> inventory item query and inventory-level workflow
```

The following internal dependency graph describes broader areas from the prior scan and was not re-verified during this focused run:

```text
apps/backend/src/api/middlewares.ts
  -> api/utils/{tenant-context,storefront-security,tenant-products}.ts
  -> modules/tenant/service.ts
  -> Medusa QUERY/product/cart modules

apps/backend/src/api/storefront/products/route.ts
  -> modules/catalog/service.ts
  -> api/utils/{tenant-context,tenant-products}.ts
  -> Medusa QUERY

apps/backend/src/api/admin/tenants + api/seller/invitations
  -> workflows/{create-tenant,create-tenant-invitation,accept-tenant-invitation}.ts
  -> modules/tenant/service.ts

apps/storefront/src/middleware.ts
  -> lib/tenant-context.ts
  -> backend /storefront/tenant and /store/regions

apps/storefront/src/lib/data/products.ts
  -> lib/config.ts + lib/data/regions.ts
  -> backend /storefront/products

apps/storefront/src/lib/ucp/{mcp,operations}.ts
  -> lib/data/products.ts + lib/util/server-cart.ts
  -> Medusa cart and tenant product APIs
```

## Data/Service Relationships

- Catalog module service composes six catalog models and delegates parsing and import logic to `importer.ts`.
- Parts, colors and images identify their source import; exceptions identify their import and reviews identify an exception and Admin actor. The inspected schema uses text identifiers rather than foreign-key constraints.
- Catalog image rows also store a part number; file bytes remain in configured local storage.
- Tenant module service composes tenant, invitation and membership models and coordinates seller identity through Medusa auth workflows/provider (prior scan).
- Product ownership is an explicit Medusa module link (`tenant-product.ts`); catalog reference records are not a substitute for tenant ownership.
- Current catalog-to-Product enrichment reads the Product metadata key `catalog_part_number`; this is not a declared module link and is not used by the import command to create Products.
- Storefront region, cart, customer, order and commerce data use Medusa APIs; the catalog importer does not update those records.
- Baseline seed creates Medusa Products then enumerates inventory items to create inventory levels. The demo Product script does not use catalog records or create the tenant-product association.

## Notable Dependency Risks

- No Bricqer client/module or scheduled acquisition dependency exists despite the intended external inventory/pricing boundary (prior scan).
- Catalog importer assumes operator-provided source files and rights assertions; external source terms are not verified programmatically.
- Catalog setup depends on local source files/evidence and optional image-storage configuration; the database setup script's implementation is outside the focused snapshot.
- Storefront has unit-spec files but no manifest-declared test runner/script; retained from prior scan.
- Product search indexing has documented missed update events for several pricing and relationship operations; retained from prior scan.
- BrickLink's documented API terms and exact current endpoint/field contract are not embedded as executable dependencies. The saved legacy reference is not sufficient by itself to establish current live integration behavior.
