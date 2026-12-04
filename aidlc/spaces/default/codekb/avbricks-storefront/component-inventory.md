# Component Inventory

## Next.js Storefront

- **Responsibility**: customer-facing, country-aware storefront pages; product/catalog browsing, search, account/cart UI and checkout-preparation pages.
- **Location**: `apps/storefront/src/app/`, `apps/storefront/src/modules/`.
- **Dependencies**: `src/lib/data/`, Medusa JS SDK, backend tenant-scoped APIs.

## Medusa Backend

- **Responsibility**: commerce host, file-based REST API, Medusa core modules and search index; startup configuration and runtime service wiring.
- **Location**: `apps/backend/medusa-config.ts`, `apps/backend/src/api/`, `apps/backend/src/search/`.
- **Dependencies**: Medusa framework/core modules, PostgreSQL, Redis for production workers.

## Tenant Module and Seller Authentication

- **Responsibility**: tenant/domain/status records, seller membership and invitations, role validation, seller email/password authentication.
- **Location**: `apps/backend/src/modules/tenant/`.
- **Dependencies**: Medusa auth and module APIs, PostgreSQL; tenant workflow and request middleware.

## Catalog Module and Importer

- **Responsibility**: Rebrickable part/color records, source-import audit metadata, optional licensed image asset records, CSV validation and idempotent upsert.
- **Location**: `apps/backend/src/modules/catalog/`, `apps/backend/src/scripts/import-catalog.ts`.
- **Dependencies**: tenant-product API decoration, PostgreSQL, operator-provided CSV/manifest and configured image storage.

## Tenant-Scoped Storefront API

- **Responsibility**: signed-host validation, active tenant resolution, seller membership/cart checks, tenant-scoped published product search and image serving.
- **Location**: `apps/backend/src/api/middlewares.ts`, `apps/backend/src/api/utils/`, `apps/backend/src/api/storefront/`.
- **Dependencies**: Tenant Module and Seller Authentication, Catalog Module and Importer, Medusa query graph, product/tenant link.

## UCP REST/MCP Adapter

- **Responsibility**: translate UCP catalog, cart, checkout-preparation and permalink operations to storefront/Medusa operations; expose JSON-RPC MCP tools and protocol discovery.
- **Location**: `apps/storefront/src/lib/ucp/`, `apps/storefront/src/app/ucp/`, `apps/storefront/src/app/buy/`.
- **Dependencies**: Next.js Storefront server data helpers, Medusa JS SDK and tenant context.

## PostgreSQL

- **Responsibility**: durable application-owned tenant, seller, catalog provenance and Medusa commerce state.
- **Location**: configured by backend `DATABASE_URL`; schema managed through Medusa module migrations.
- **Dependencies**: Medusa backend runtime.

## Redis Background Workers

- **Responsibility**: production background-worker support as required by project setup documentation.
- **Location**: configured through backend `REDIS_URL`.
- **Dependencies**: Redis service and Medusa backend; no custom job implementation was found.
