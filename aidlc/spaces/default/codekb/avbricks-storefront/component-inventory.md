# Component Inventory

### Catalog Metadata Import

- **Location**: `apps/backend/src/modules/catalog/`, `apps/backend/src/scripts/import-catalog.ts`
- **Responsibility**: Parse Rebrickable parts, colors and categories; validate manifest; optionally validate image evidence/files; persist import provenance; create/update reference records; hold invalid, ambiguous and unmatched rows for review.
- **Depends on**: Medusa module service, PostgreSQL, local CSV/JSON input, optional configured image directory.
- **Intent relevance**: Repeatable local import foundation with natural-key upserts and provenance; no scheduled source acquisition. The importer does not delete catalog records missing from a subsequent snapshot. It does not create sellable Product records.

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
- **Tests**: Route unit test files are present for authenticated access and action validation; tests were not run.

### Backend Runtime and Seed Configuration

- **Location**: `package.json`, `apps/backend/package.json`, `apps/backend/medusa-config.ts`, `apps/backend/src/migration-scripts/`, `apps/backend/src/scripts/`
- **Responsibility**: Define workspace and Medusa commands, `DATABASE_URL` configuration, baseline Medusa store data seeding, tenant development setup and demo products.
- **Depends on**: npm workspaces/Turbo, Medusa CLI/core flows and environment configuration.
- **Limitations**: `db:setup` points to a script outside the supplied focused evidence; root `backend:seed` delegates to a Turbo task not declared as a backend package script.

### Tenant and Seller Identity

- **Location**: `apps/backend/src/modules/tenant/`, `apps/backend/src/api/utils/tenant-context.ts`, `apps/backend/src/modules/tenant/auth/`
- **Responsibility**: Tenant/domain records, seller identity, memberships, invitations, signed host resolution and authorization.
- **Depends on**: Medusa auth/module APIs, PostgreSQL and HMAC secret configuration.
- **Intent relevance**: Defines isolation boundary that catalog or listing flows must not bypass. Broad seller-auth details are retained from the prior scan and were not re-verified here.

### Backend Tenant Catalog API

- **Location**: `apps/backend/src/api/middlewares.ts`, `apps/backend/src/api/storefront/`
- **Responsibility**: Enforce tenant scope and serve tenant-linked published Products; the Product route can add catalog metadata by resolving `metadata.catalog_part_number`.
- **Depends on**: Tenant and catalog modules, Medusa Product/query APIs, configured host-signing secret.
- **Verification note**: This run read the storefront tenant and Product handlers plus tenant context and filtering helpers. Other API paths are retained from the prior scan.

### Tenant Workflows and Module Link

- **Location**: `apps/backend/src/workflows/`, `apps/backend/src/links/tenant-product.ts`
- **Responsibility**: Wrap tenant creation/invitation/acceptance and associate Products to tenants without altering Medusa core models.
- **Depends on**: Tenant module, Medusa workflow SDK and Product module.
- **Verification note**: This run read the tenant creation workflow and the explicit Tenant-to-Product link. Other tenant workflows are retained from the prior scan and were not re-verified.

### Storefront Catalog Experience

- **Location**: `apps/storefront/src/middleware.ts`, `apps/storefront/src/lib/data/products.ts`, `apps/storefront/src/app/[countryCode]/(main)/products/`
- **Responsibility**: Validate tenant host through backend, list/search Products, render Product details and catalog attribution.
- **Depends on**: Next.js, Medusa SDK, tenant-aware backend catalog endpoint and region data.
- **Verification note**: This run read signed-host middleware, request-host signing helpers, Product list access and Product detail page. Other storefront paths are retained from the prior scan.

### UCP Adapter

- **Location**: `apps/storefront/src/lib/ucp/`, `apps/storefront/src/app/ucp/`
- **Responsibility**: Publish UCP discovery, REST and JSON-RPC/MCP catalog/cart/checkout tools.
- **Depends on**: Storefront Product/cart data helpers, Medusa SDK, host context and in-memory idempotency map.
- **Limitations**: Payment/order completion is deliberately unavailable; idempotency does not survive process restart. Retained from the prior scan.

### Commerce Search Index

- **Location**: `apps/backend/src/search/`
- **Responsibility**: Define Product search fields for title, description, categories, tags, options and EUR/USD price facets; map Product-related events to reindex targets.
- **Depends on**: Medusa search/query APIs, pricing and Product modules.
- **Known gap**: Source comments documented event gaps for price lists, date-based pricing, sales-channel links, category batch links and direct variant-price upserts. Retained from the prior scan.

### Workspace and Runtime Configuration

- **Location**: root package/Turbo/ESLint configuration, `apps/backend/medusa-config.ts`, app package manifests, Next.js and TypeScript configs
- **Responsibility**: Workspace dependency/task setup, Medusa module/auth configuration, application runtime and lint/build behavior.
- **Depends on**: npm, Node.js, Medusa CLI, Next.js, PostgreSQL and environment settings.
- **Verification note**: Current run verified root/backend/storefront package manifests, Turbo tasks and Medusa backend configuration; other configs are retained from the prior scan.

### Admin Catalog Exception Review UI

- **Location**: `apps/backend/src/admin/routes/catalog-exceptions/page.tsx`, `view-model.ts`
- **Responsibility**: Custom Medusa Admin page lists held exceptions and submits reject/resolve actions using the matching API.
- **Depends on**: Medusa Admin SDK/UI, Medusa JS SDK and React Query.
- **Intent relevance**: Demonstrates an existing GUI pattern for reviewing import exceptions, but is not a BrickLink import launcher or preview/confirm flow.

### Demo Product and Inventory Seed

- **Location**: `apps/backend/src/scripts/seed-demo-products.ts`, `apps/backend/src/migration-scripts/initial-data-seed.ts`
- **Responsibility**: Create generic demo Products and baseline Products; seed inventory levels for inventory items at the default stock location.
- **Depends on**: Medusa Product, inventory, search, region, sales-channel, shipping-profile and workflow modules.
- **Limitations**: The demo seed makes 50 generic Products with deterministic handles. Neither seed associates Products with imported catalog parts or a tenant listing workflow.

### BrickLink Mock Import — Not Implemented

- **Location**: No implementation found in the scanned application paths.
- **Responsibility**: The active intent's mock API, GUI-started import, review/confirm interaction and local Product/listing/inventory creation are future work, not existing components.
- **Depends on**: No current source component; the existing Rebrickable catalog import and Medusa Product/inventory primitives are separate and do not implement this flow.

### Commerce Product and Inventory Relationship

- **Location**: Medusa core Product/variant/inventory modules; baseline seed at `apps/backend/src/migration-scripts/initial-data-seed.ts`
- **Responsibility**: Medusa seed creates Products and inventory levels independently of the custom catalog module.
- **Verification note**: Exact Product-to-inventory core relation is provided by Medusa, while the source seed enumerates inventory items and assigns levels at a stock location. No project-owned catalog-to-Product module link was found.
