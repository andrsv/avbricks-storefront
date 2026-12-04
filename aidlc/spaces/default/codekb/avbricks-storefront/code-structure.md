# Code Structure

## Repository Layout

- `apps/backend/` — Medusa application (`@dtc/backend`), runtime configuration, API routes, custom modules, workflows, search, scripts and migration scripts.
- `apps/storefront/` — Next.js application (`@dtc/storefront`), App Router pages/routes, shared server-side data helpers and feature UI modules.
- `docs/` — catalog data acquisition and rights-evidence guidance.
- Root `package.json` and `turbo.json` — npm workspace and task orchestration.

## Backend Organization

- `src/api/` — file-based Medusa endpoints, middleware and tenant/cart/product helpers.
- `src/modules/tenant/` — tenant, seller membership and invitation models/services, plus the custom seller email/password provider.
- `src/modules/catalog/` — catalog part/color/import/image models, importer and module service.
- `src/workflows/` — create tenant, create invitation and accept invitation workflows.
- `src/links/` — Medusa link between tenant and product.
- `src/search/` plus `src/search/helpers/` — product search index and transformation/pricing helpers.
- `src/migration-scripts/`, `src/scripts/`, `src/lib/` — seed/configuration tasks, catalog import entry point and region store-policy defaults.
- `src/admin/`, `src/jobs/`, `src/subscribers/` — Medusa extension locations; current contents are principally starter documentation/configuration.

## Storefront Organization

- `src/app/` — Next.js App Router routes. `[countryCode]` groups country-aware main and checkout pages; API subtrees expose search, images, Markdown and UCP handlers.
- `src/lib/data/` — server-side Medusa SDK access for products, carts, customers, orders, regions, payment and fulfillment.
- `src/lib/` — tenant HMAC forwarding, SDK configuration, catalog image proxy, UCP operations/MCP transport and utility helpers.
- `src/modules/` — feature UI grouped around account, cart, checkout, product, catalog/store, order, layout, policies and skeleton/loading states.
- `src/styles/`, `src/types/` — global styles and shared types.

## Code Patterns and Dependencies

- Medusa framework modules expose models through `MedusaService`, registered in `medusa-config.ts`.
- Routes validate boundary input and delegate custom tenant operations to workflow steps/services.
- Backend middleware attaches signed-host tenant context, checks seller membership, tenant-stamps carts, and blocks non-tenant product/payment paths.
- Storefront data access is server-first via `@medusajs/js-sdk`; Next pages use reusable feature templates. Search uses a same-origin route backed by tenant-scoped catalog data.
- Importer uses typed repository functions and explicit row validation/upsert; tests use an in-memory repository rather than a live database.
- Code is primarily TypeScript/TSX; root style guidance uses kebab-case files, camelCase functions and no semicolons.

## Package-Level Dependency Adjacency

- Root workspace → `apps/backend`, `apps/storefront`.
- Backend APIs/workflows → tenant and catalog modules → Medusa module services and PostgreSQL.
- Backend tenant product API → Medusa query graph + tenant/product link + catalog metadata.
- Storefront App Router/UI → `src/lib/data` and `src/lib/config` → Medusa JS SDK → backend API.
- Storefront UCP routes → `src/lib/ucp/operations` and `src/lib/ucp/mcp` → storefront data helpers/cart SDK.
- Catalog import CLI → catalog module service → importer → catalog repositories.
- No custom circular dependency was identified in the analyzed feature paths.
