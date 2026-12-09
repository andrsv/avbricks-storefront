# Code Structure

## Repository Layout

| Path | Role |
|---|---|
| `apps/backend/` | Medusa v2 application and custom domain logic |
| `apps/storefront/` | Next.js App Router frontend and UCP interfaces |
| `docs/` | Catalog source guidance and project plans |
| `.superpowers/` | Design and implementation planning notes |
| `package.json`, `turbo.json`, `eslint.config.ts` | Workspace, task graph and lint configuration |

Repository layout beyond the focused catalog/backend paths is retained from the prior scan; it was not re-verified in this run.

## Backend Modules and Classification

- `apps/backend/src/modules/catalog/`
  - **Model/Entity**: `catalog-part`, `catalog-color`, `catalog-import`, `catalog-image-asset`, `catalog-import-exception`, `catalog-import-exception-review`.
  - **Service/UseCase**: `CatalogModuleService` delegates import work to `importer.ts`, supports held-exception listing and review actions, and passes transaction context to persistence operations.
  - **Utility/Helper**: `importer.ts` implements CSV parsing, manifest validation, image-path checks, row normalization, idempotent upserts and import reporting.
  - **Migration**: timestamped migrations create the base catalog tables, then held-exception/review tables and `held_count`.
  - **Test**: importer unit specs, exception-review unit specs and module transaction integration spec.
- `apps/backend/src/scripts/`
  - **Configuration/CLI boundary**: `import-catalog.ts` reads operator-provided files and invokes the catalog module.
  - **Seed/CLI**: `create-dev-tenant.ts` provisions a development tenant; `seed-demo-products.ts` creates deterministic demo products.
- `apps/backend/src/migration-scripts/`
  - **Migration/Seed**: `initial-data-seed.ts` creates general Medusa store, region, tax, shipping, product and inventory records; `region-store-policies.ts` fills missing region metadata.
- `apps/backend/src/api/admin/catalog-exceptions/`
  - **Controller/Handler**: `GET /admin/catalog-exceptions` lists held rows; `PATCH /admin/catalog-exceptions/:id` records an authorized reject/resolve disposition.
  - **Test**: route unit specs cover authenticated access, valid action handling, invalid actions and repeated transitions.
- `apps/backend/src/api/middlewares.ts`: also configures the Admin-user authentication middleware for the catalog exception routes. Other middleware behavior is retained from the prior scan and was not re-verified here.
- `apps/backend/medusa-config.ts`: loads environment values, passes `DATABASE_URL` to Medusa, and registers the catalog and tenant modules.

## Storefront Structure and Classification

The previously catalogued storefront structure is retained from the prior scan, not re-verified in this run:

- `src/middleware.ts`: request boundary; signed tenant host validation and country/region routing.
- `src/app/`: App Router pages, product markdown endpoint, internal search/image proxy APIs, UCP REST/MCP routes, metadata and policy pages.
- `src/lib/data/`: server-side Medusa SDK access for products, carts, customers, orders, regions, payment, policies and fulfillment.
- `src/lib/ucp/`: protocol operations, tool registry and response/schema helpers.
- `src/lib/util/`: product, price, inventory, policy, locale, address and cart utilities.
- `src/modules/`: feature UI organized by account, cart, checkout, catalog products/search, layout, policies and common components.
- `src/styles/`, `src/types/`: global Tailwind styles and shared frontend types.

## Source Patterns

- Medusa routes use file-based `route.ts` handlers and resolve services via request scope.
- Stateful backend operations are organized as Medusa module services and workflows.
- The catalog import is a local CLI path rather than an HTTP ingestion endpoint.
- Catalog exception administration is an authenticated file-based Admin REST route backed by the catalog module service.
- The storefront features use server actions and the Medusa JS SDK; UCP reuses storefront product/cart services (prior scan).
- Backend tests use Jest and Medusa's module integration runner; no test command was run in this scan.

## Scope Note

This is a focused scan of catalog/database setup sources. The current verified paths are enumerated in `reverse-engineering-timestamp.md`. Non-catalog code structure and retained project-wide prose come from the prior `catalog-refresh` scan; its former deep coverage is demoted to shallow because the store was stale.
