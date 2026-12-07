# Code Structure

## Repository Layout

| Path | Role |
|---|---|
| `apps/backend/` | Medusa v2 application and custom domain logic |
| `apps/storefront/` | Next.js App Router frontend and UCP interfaces |
| `docs/` | Catalog source guidance and project plans |
| `.superpowers/` | Design and implementation planning notes |
| `package.json`, `turbo.json`, `eslint.config.ts` | Workspace, task graph and lint configuration |

## Backend Modules and Classification

- `apps/backend/src/modules/catalog/`
  - Models: `catalog-part`, `catalog-color`, `catalog-import`, `catalog-image-asset`
  - Service: `CatalogModuleService`, delegates import work to `importer.ts`
  - Utility/business logic: CSV parser, manifest validator, image-path checks, row normalization and upsert orchestration
  - Tests: `__tests__/import-catalog.unit.spec.ts`
- `apps/backend/src/modules/tenant/`
  - Models: tenant, invitation and membership
  - Service: domain lookup, membership authorization, invitation creation/acceptance
  - Auth provider: seller email/password identity
  - Migration: tenant schema migration and snapshot
  - Tests: tenant isolation unit suite
- `apps/backend/src/api/`
  - `middlewares.ts`: host resolution, seller membership, tenant cart/product checks, payment/global-catalog guards
  - `admin/tenants`, `seller/invitations`: tenant lifecycle handlers
  - `storefront/`: tenant context, tenant products and catalog image response
  - `utils/`: host validation/signature, product filtering and security assertions with unit tests
- `apps/backend/src/workflows/`: tenant and invitation workflow steps wrapping module service operations
- `apps/backend/src/scripts/`: catalog import, tenant development setup and demo products
- `apps/backend/src/search/`: product search index plus option, pricing and event-to-product helpers
- `apps/backend/src/migration-scripts/`: initial store data and region-policy seed/migration logic
- `apps/backend/src/links/`: tenant-to-product Medusa module link

## Storefront Structure and Classification

- `src/middleware.ts`: request boundary; signed tenant host validation and country/region routing.
- `src/app/`: App Router pages, product markdown endpoint, internal search/image proxy APIs, UCP REST/MCP routes, metadata and policy pages.
- `src/lib/data/`: server-side Medusa SDK access for products, carts, customers, orders, regions, payment, policies and fulfillment.
- `src/lib/ucp/`: protocol operations, tool registry and response/schema helpers.
- `src/lib/util/`: product, price, inventory, policy, locale, address and cart utilities.
- `src/modules/`: feature UI organized by account, cart, checkout, catalog products/search, layout, policies and common components.
- `src/styles/`, `src/types/`: global Tailwind styles and shared frontend types.
- Unit tests are present in `src/lib/__tests__/`; no storefront test command/config was found.

## Source Patterns

- Medusa routes use file-based `route.ts` handlers and resolve services via request scope.
- Stateful backend operations are organized as Medusa module services and workflows.
- The catalog import is a local CLI path rather than an HTTP ingestion endpoint.
- Storefront features use server actions and the Medusa JS SDK; UCP reuses storefront product/cart services.
- Unit specs use Jest in the backend, while DB bootstrap uses Node's built-in test runner.

## Scope Note

The full repository structure was inventoried, but the deep source review focused on tenant/catalog backend paths and catalog-serving/storefront integration. Feature UI and secondary route families are identified in the scan handoff as skimmed; scope tracking reflects only the paths deeply reviewed.
