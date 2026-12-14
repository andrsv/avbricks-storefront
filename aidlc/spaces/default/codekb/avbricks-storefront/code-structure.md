# Code Structure

## Repository Layout

| Path | Role |
|---|---|
| `apps/backend/` | Medusa v2 application and custom domain logic |
| `apps/storefront/` | Next.js App Router frontend and UCP interfaces |
| `docs/` | Catalog source guidance, BrickLink API reference, research and project plans |
| `.superpowers/` | Design and implementation planning notes |
| `package.json`, `turbo.json`, `eslint.config.ts` | Workspace, task graph and lint configuration |

Repository layout outside the focused catalog, tenant-product and storefront paths is retained from the prior scan; it was not re-verified in this run.

## Backend Modules and Classification

- `apps/backend/src/modules/catalog/`
  - **Model/Entity**: `catalog-part`, `catalog-color`, `catalog-import`, `catalog-image-asset`, `catalog-import-exception`, `catalog-import-exception-review`.
  - **Service/UseCase**: `CatalogModuleService` delegates import work to `importer.ts`, supports held-exception listing and review actions, and passes transaction context to persistence operations.
  - **Utility/Helper**: `importer.ts` implements CSV parsing, manifest validation, image-path checks, row normalization, idempotent upserts and import reporting.
  - **Migration**: timestamped migrations create the base catalog tables, then held-exception/review tables and `held_count`.
  - **Test**: importer unit specs, exception-review unit specs and module transaction integration spec. Only the transaction integration spec was read in this run; no tests were run.
- `apps/backend/src/scripts/`
  - **Configuration/CLI boundary**: `import-catalog.ts` reads operator-provided files and invokes the catalog module.
  - **Seed/CLI**: `create-dev-tenant.ts` provisions a development tenant; `seed-demo-products.ts` creates deterministic demo Products.
- `apps/backend/src/migration-scripts/`
  - **Migration/Seed**: `initial-data-seed.ts` creates general Medusa store, region, tax, shipping, Product and inventory records; `region-store-policies.ts` fills missing region metadata (the latter was not read).
- `apps/backend/src/api/admin/catalog-exceptions/`
  - **Controller/Handler**: `GET /admin/catalog-exceptions` lists held rows; `PATCH /admin/catalog-exceptions/:id` records an authorized reject/resolve disposition.
  - **Test**: route unit specs cover authenticated access, valid action handling, invalid actions and repeated transitions; the test source was not read.
- `apps/backend/src/api/storefront/`
  - **Controller/Handler**: tenant route resolves signed host context; Product route filters published tenant-linked Products and decorates catalog fields through the optional `metadata.catalog_part_number` key.
- `apps/backend/src/api/middlewares.ts`: configures Admin-user authentication for exception routes, tenant context, tenant membership and Product/cart boundaries. Other middleware behavior is retained from the prior scan.
- `apps/backend/src/admin/routes/catalog-exceptions/`
  - **UI**: custom Medusa Admin page loads held rows and submits reject/resolve actions. No custom BrickLink import screen was found.
- `apps/backend/medusa-config.ts`: loads environment values, passes `DATABASE_URL` to Medusa, and registers the catalog and tenant modules.
- `apps/backend/src/links/tenant-product.ts`: declares the explicit Tenant-to-Product module link.
- `apps/backend/src/workflows/`
  - **Service/UseCase**: tenant creation is wrapped by `create-tenant.ts`; other tenant workflows were listed but not deeply inspected.

## Storefront Structure and Classification

- `src/middleware.ts`: request boundary; signed tenant host validation and country/region routing.
- `src/lib/tenant-context.ts` and `src/lib/data/cookies.ts`: sign incoming host with HMAC-SHA256 and forward signed host context; obtain the request host from Next headers.
- `src/lib/data/products.ts`: server-side Medusa SDK access for tenant-aware product listings.
- `src/app/[countryCode]/(main)/products/[handle]/page.tsx`: Product detail page, metadata generation and catalog attribution display.
- Other previously catalogued storefront structure is retained from the prior scan, not re-verified in this run:
  - `src/app/`: App Router pages, product markdown endpoint, internal search/image proxy APIs, UCP REST/MCP routes, metadata and policy pages.
  - `src/lib/data/`: server-side Medusa SDK access for carts, customers, orders, regions, payment, policies and fulfillment.
  - `src/lib/ucp/`: protocol operations, tool registry and response/schema helpers.
  - `src/lib/util/`: product, price, inventory, policy, locale, address and cart utilities.
  - `src/modules/`: feature UI organized by account, cart, checkout, catalog products/search, layout, policies and common components.
  - `src/styles/`, `src/types/`: global Tailwind styles and shared frontend types.

## Source Patterns

- Medusa routes use file-based `route.ts` handlers and resolve services via request scope.
- Stateful backend operations are organized as Medusa module services and workflows.
- The current catalog import is a local CLI path rather than an HTTP ingestion endpoint.
- Catalog exception administration is an authenticated file-based Admin REST route backed by the catalog module service, with a matching custom Admin page.
- The tenant link connects Medusa Product to Tenant. Catalog part is not a linked module; current catalog enrichment uses an optional Product metadata string.
- The storefront features use server actions and the Medusa JS SDK; UCP reuses storefront product/cart services (prior scan).
- Backend tests use Jest and Medusa's module integration runner; no test command was run.
- No BrickLink connector, mock API, or Product-creation workflow was present in the scanned source paths.

## Scope Note

This is a focused scan of the BrickLink mock-import and catalog-to-sellable-Product area. The current verified paths are enumerated in `reverse-engineering-timestamp.md`. Non-focused code structure and retained project-wide prose come from the prior `catalog-readiness` scan; its old deep coverage has been demoted to shallow because the store was stale.
