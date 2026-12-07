# Dependencies

## External Runtime Dependencies

| Package family | Use |
|---|---|
| Medusa v2 (`@medusajs/medusa`, framework, CLI, core flows) | Commerce application, modules, workflows, APIs, auth, search and migration tooling |
| PostgreSQL / `pg` | Persistent application and catalog state |
| Next.js / React | Storefront server rendering, routing, middleware and UI |
| `@medusajs/js-sdk` and `@medusajs/types` | Storefront-to-Medusa API access and contracts |
| Zod | Backend request validation |
| Jest / `@swc/jest` / Node test runner | Unit and bootstrap test execution |
| Redis | Documented production worker infrastructure; no custom catalog worker found |
| Stripe / Adyen SDKs | Declared payment integrations; active payment flow is explicitly disabled |

## Internal Dependency Graph

```text
apps/backend/src/scripts/import-catalog.ts
  -> modules/catalog/index.ts
  -> modules/catalog/service.ts
  -> modules/catalog/importer.ts
  -> modules/catalog/models/{catalog-import,catalog-part,catalog-color,catalog-image-asset}.ts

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

- Catalog module service composes four catalog models and delegates parsing and import logic to `importer.ts`.
- Tenant module service composes tenant, invitation and membership models and coordinates seller identity through Medusa auth workflows/provider.
- Product ownership is an explicit Medusa module link (`tenant-product.ts`); catalog reference records are not a substitute for tenant ownership.
- Catalog image rows reference source import ID and part number; file bytes remain in configured local storage.
- Storefront region, cart, customer, order and commerce data use Medusa APIs; the catalog importer does not update those records.

## Notable Dependency Risks

- No Bricqer client/module or scheduled acquisition dependency exists despite the intended external inventory/pricing boundary.
- Catalog importer assumes operator-provided source files and trust assertions; external source terms are not verified programmatically.
- Storefront has unit-spec files but no manifest-declared test runner/script; its tests are not covered by the backend Jest configuration by default.
- Product search indexing has documented missed update events for several pricing and relationship operations.
