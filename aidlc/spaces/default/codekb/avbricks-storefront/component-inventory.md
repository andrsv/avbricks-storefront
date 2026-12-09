# Component Inventory

### Catalog Metadata Import

- **Location**: `apps/backend/src/modules/catalog/`, `apps/backend/src/scripts/import-catalog.ts`
- **Responsibility**: Parse Rebrickable parts, colors and categories; validate manifest; optionally validate image evidence/files; persist import provenance; create/update reference records; hold invalid, ambiguous and unmatched rows for review.
- **Depends on**: Medusa module service, PostgreSQL, local CSV/JSON input, optional configured image directory.
- **Intent relevance**: Repeatable local import foundation with natural-key upserts and provenance; no scheduled source acquisition. The importer does not delete catalog records missing from a subsequent snapshot.

### Catalog Exception Review

- **Location**: `apps/backend/src/modules/catalog/service.ts`, `apps/backend/src/modules/catalog/models/catalog-import-exception.ts`, `apps/backend/src/modules/catalog/models/catalog-import-exception-review.ts`
- **Responsibility**: Persist held source-row exceptions and append Admin actor/action/result history for reject or resolve actions. Resolution requires a later accepted import for the same source key.
- **Depends on**: Catalog import provenance, catalog records, Medusa transaction context and authenticated Admin actor ID.

### Catalog PostgreSQL Schema and Migrations

- **Location**: `apps/backend/src/modules/catalog/models/`, `apps/backend/src/modules/catalog/migrations/`
- **Responsibility**: Define catalog part, color, image-asset, import, exception and exception-review entities; timestamped migrations create the initial tables and then add held-row review state.
- **Depends on**: Medusa module/migration framework and PostgreSQL. Association identifiers are text fields in the inspected migrations, not declared foreign keys.
- **Limitations**: Runtime migration discovery/order and production application procedure were not established from the focused source set.

### Catalog Exception Administration API

- **Location**: `apps/backend/src/api/admin/catalog-exceptions/`, `apps/backend/src/api/middlewares.ts`
- **Responsibility**: List held exceptions and accept Admin reject/resolve actions; authenticate user sessions/bearer and pass the authenticated actor ID to the catalog service.
- **Depends on**: Catalog module service, Medusa HTTP/auth middleware, exception models.
- **Tests**: Route unit test covers listing and review authorization/validation; service unit tests cover transition rules and re-import resolution.

### Backend Runtime and Seed Configuration

- **Location**: `package.json`, `apps/backend/package.json`, `apps/backend/medusa-config.ts`, `apps/backend/src/migration-scripts/`, `apps/backend/src/scripts/`
- **Responsibility**: Define workspace and Medusa commands, `DATABASE_URL` configuration, baseline Medusa store data seeding, tenant development setup and demo products.
- **Depends on**: npm workspaces/Turbo, Medusa CLI/core flows and environment configuration.
- **Limitations**: `db:setup` points to a script outside the supplied snapshot; root `backend:seed` delegates to a Turbo task not declared as a backend package script.

### Tenant and Seller Identity

- **Location**: `apps/backend/src/modules/tenant/`, `apps/backend/src/api/utils/tenant-context.ts`, `apps/backend/src/modules/tenant/auth/`
- **Responsibility**: Tenant/domain records, seller identity, memberships, invitations, signed host resolution and authorization.
- **Depends on**: Medusa auth/module APIs, PostgreSQL and HMAC secret configuration.
- **Intent relevance**: Defines isolation boundary that catalog refresh must not bypass. This component description is retained from the prior scan and was not re-verified here.

### Backend Tenant Catalog API

- **Location**: `apps/backend/src/api/middlewares.ts`, `apps/backend/src/api/storefront/`, `apps/backend/src/api/admin/`, `apps/backend/src/api/seller/`
- **Responsibility**: Enforce tenant scope, serve tenant-linked published products, return catalog imagery, and administer tenant invitations.
- **Depends on**: Tenant and catalog modules, Medusa product/query APIs, configured host-signing secret and image storage.
- **Verification note**: Retained from the prior scan; the current run verified only middleware references relevant to Admin catalog exception routes.

### Tenant Workflows and Module Link

- **Location**: `apps/backend/src/workflows/`, `apps/backend/src/links/tenant-product.ts`
- **Responsibility**: Wrap tenant creation/invitation/acceptance and associate products to tenants without altering Medusa core models.
- **Depends on**: Tenant module, Medusa workflow SDK and product module.
- **Verification note**: Retained from the prior scan; not re-verified in this focused run.

### Storefront Catalog Experience

- **Location**: `apps/storefront/src/middleware.ts`, `apps/storefront/src/lib/data/products.ts`, `apps/storefront/src/app/[countryCode]/(main)/products/`, `apps/storefront/src/app/[countryCode]/(main)/store/`
- **Responsibility**: Validate tenant host through backend, list/search products, render product details and catalog attribution.
- **Depends on**: Next.js, Medusa SDK, tenant-aware backend catalog endpoint and region data.
- **Verification note**: Retained from the prior scan; not re-verified in this focused run.

### UCP Adapter

- **Location**: `apps/storefront/src/lib/ucp/`, `apps/storefront/src/app/ucp/`
- **Responsibility**: Publish UCP discovery, REST and JSON-RPC/MCP catalog/cart/checkout tools.
- **Depends on**: Storefront product/cart data helpers, Medusa SDK, host context and in-memory idempotency map.
- **Limitations**: Payment/order completion is deliberately unavailable; idempotency does not survive process restart. Retained from the prior scan.

### Commerce Search Index

- **Location**: `apps/backend/src/search/`
- **Responsibility**: Define product search fields for title, description, categories, tags, options and EUR/USD price facets; map product-related events to reindex targets.
- **Depends on**: Medusa search/query APIs, pricing and product modules.
- **Known gap**: Source comments documented event gaps for price lists, date-based pricing, sales-channel links, category batch links and direct variant-price upserts. Retained from the prior scan.

### Workspace and Runtime Configuration

- **Location**: root package/Turbo/ESLint configuration, `apps/backend/medusa-config.ts`, app package manifests, Next.js and TypeScript configs
- **Responsibility**: Workspace dependency/task setup, Medusa module/auth configuration, application runtime and lint/build behavior.
- **Depends on**: npm, Node.js, Medusa CLI, Next.js, PostgreSQL and environment settings.
- **Verification note**: Retained from the prior scan; current scan verified only root/backend package manifests and Medusa backend configuration.
