# Component Inventory

### Catalog Metadata Import

- **Location**: `apps/backend/src/modules/catalog/`, `apps/backend/src/scripts/import-catalog.ts`
- **Responsibility**: Parse Rebrickable parts, colors and categories; validate manifest; optionally validate image evidence/files; persist import provenance and create/update reference records.
- **Depends on**: Medusa module service, PostgreSQL, local CSV/JSON input, optional configured image directory.
- **Intent relevance**: Existing local-first import foundation; no scheduled acquisition, clean-update publish gate or durable exception review state.

### Tenant and Seller Identity

- **Location**: `apps/backend/src/modules/tenant/`, `apps/backend/src/api/utils/tenant-context.ts`, `apps/backend/src/modules/tenant/auth/`
- **Responsibility**: Tenant/domain records, seller identity, memberships, invitations, signed host resolution and authorization.
- **Depends on**: Medusa auth/module APIs, PostgreSQL and HMAC secret configuration.
- **Intent relevance**: Defines isolation boundary that catalog refresh must not bypass.

### Backend Tenant Catalog API

- **Location**: `apps/backend/src/api/middlewares.ts`, `apps/backend/src/api/storefront/`, `apps/backend/src/api/admin/`, `apps/backend/src/api/seller/`
- **Responsibility**: Enforce tenant scope, serve tenant-linked published products, return catalog imagery, and administer tenant invitations.
- **Depends on**: Tenant and catalog modules, Medusa product/query APIs, configured host-signing secret and image storage.

### Tenant Workflows and Module Link

- **Location**: `apps/backend/src/workflows/`, `apps/backend/src/links/tenant-product.ts`
- **Responsibility**: Wrap tenant creation/invitation/acceptance and associate products to tenants without altering Medusa core models.
- **Depends on**: Tenant module, Medusa workflow SDK and product module.

### Storefront Catalog Experience

- **Location**: `apps/storefront/src/middleware.ts`, `apps/storefront/src/lib/data/products.ts`, `apps/storefront/src/app/[countryCode]/(main)/products/`, `apps/storefront/src/app/[countryCode]/(main)/store/`
- **Responsibility**: Validate tenant host through backend, list/search products, render product details and catalog attribution.
- **Depends on**: Next.js, Medusa SDK, tenant-aware backend catalog endpoint and region data.

### UCP Adapter

- **Location**: `apps/storefront/src/lib/ucp/`, `apps/storefront/src/app/ucp/`
- **Responsibility**: Publish UCP discovery, REST and JSON-RPC/MCP catalog/cart/checkout tools.
- **Depends on**: Storefront product/cart data helpers, Medusa SDK, host context and in-memory idempotency map.
- **Limitations**: Payment/order completion is deliberately unavailable; idempotency does not survive process restart.

### Commerce Search Index

- **Location**: `apps/backend/src/search/`
- **Responsibility**: Define product search fields for title, description, categories, tags, options and EUR/USD price facets; map product-related events to reindex targets.
- **Depends on**: Medusa search/query APIs, pricing and product modules.
- **Known gap**: Source comments document event gaps for price lists, date-based pricing, sales-channel links, category batch links and direct variant-price upserts.

### Workspace and Runtime Configuration

- **Location**: root package/Turbo/ESLint configuration, `apps/backend/medusa-config.ts`, app package manifests, Next.js and TypeScript configs
- **Responsibility**: Workspace dependency/task setup, Medusa module/auth configuration, application runtime and lint/build behavior.
- **Depends on**: npm, Node.js, Medusa CLI, Next.js, PostgreSQL and environment settings.
