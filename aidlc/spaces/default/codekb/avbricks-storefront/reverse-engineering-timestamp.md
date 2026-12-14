# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-11T19:15:42Z
- Commit: 89b853a63d45c868e2e5b8d1a37b31d3edbaa244

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: mock-sync-prototype
fingerprint: 8d56f9541904ead5afa8384dc1606b29259de939
analyzed:
  paths:
    - package.json
    - turbo.json
    - apps/backend/package.json
    - apps/backend/medusa-config.ts
    - apps/backend/src/modules/catalog/index.ts
    - apps/backend/src/modules/catalog/service.ts
    - apps/backend/src/modules/catalog/importer.ts
    - apps/backend/src/modules/catalog/models/
    - apps/backend/src/modules/catalog/migrations/Migration20261207122900.ts
    - apps/backend/src/modules/catalog/migrations/Migration20261207123021.ts
    - apps/backend/src/modules/catalog/__tests__/catalog-import-transaction.integration.spec.ts
    - apps/backend/src/modules/tenant/index.ts
    - apps/backend/src/modules/tenant/service.ts
    - apps/backend/src/modules/tenant/models/tenant.ts
    - apps/backend/src/modules/tenant/models/membership.ts
    - apps/backend/src/api/middlewares.ts
    - apps/backend/src/api/admin/catalog-exceptions/route.ts
    - apps/backend/src/api/admin/catalog-exceptions/[id]/route.ts
    - apps/backend/src/api/storefront/products/route.ts
    - apps/backend/src/api/storefront/tenant/route.ts
    - apps/backend/src/api/utils/tenant-context.ts
    - apps/backend/src/api/utils/tenant-products.ts
    - apps/backend/src/admin/README.md
    - apps/backend/src/admin/routes/catalog-exceptions/page.tsx
    - apps/backend/src/admin/routes/catalog-exceptions/view-model.ts
    - apps/backend/src/scripts/import-catalog.ts
    - apps/backend/src/scripts/seed-demo-products.ts
    - apps/backend/src/scripts/create-dev-tenant.ts
    - apps/backend/src/migration-scripts/initial-data-seed.ts
    - apps/backend/src/workflows/create-tenant.ts
    - apps/backend/src/workflows/README.md
    - apps/backend/src/links/tenant-product.ts
    - apps/backend/src/links/README.md
    - apps/storefront/package.json
    - apps/storefront/src/middleware.ts
    - apps/storefront/src/lib/tenant-context.ts
    - apps/storefront/src/lib/data/cookies.ts
    - apps/storefront/src/lib/data/products.ts
    - apps/storefront/src/app/[countryCode]/(main)/products/[handle]/page.tsx
    - docs/bricklink-api-research.md
    - docs/bricklink-api-legacy-manual.html
    - docs/catalog-data-acquisition.md
    - docs/catalog-metadata-research.md
    - docs/future-improvements-questions.md
    - docs/plans/2026-12-01-multi-tenant-bricqer-storefront.md
  components:
    - Catalog Metadata Import
    - Catalog Exception Review
    - Catalog PostgreSQL Schema and Migrations
    - Catalog Exception Administration API
    - Backend Runtime and Seed Configuration
    - Backend Tenant Catalog API
    - Tenant Workflows and Module Link
    - Storefront Catalog Experience
    - Admin Catalog Exception Review UI
    - Demo Product and Inventory Seed
    - Commerce Product and Inventory Relationship
shallow:
  paths:
    - README.md
    - eslint.config.ts
    - apps/backend/scripts/
    - apps/backend/src/modules/catalog/
    - apps/backend/src/modules/catalog/__tests__/
    - apps/backend/src/migration-scripts/
    - apps/backend/src/scripts/
    - apps/backend/src/api/
    - apps/backend/src/api/README.md
    - apps/backend/src/api/admin/catalog-exceptions/
    - apps/backend/src/api/admin/tenants/
    - apps/backend/src/api/admin/custom/
    - apps/backend/src/api/seller/
    - apps/backend/src/api/store/
    - apps/backend/src/api/storefront/
    - apps/backend/src/api/utils/
    - apps/backend/src/modules/tenant/
    - apps/backend/src/modules/tenant/__tests__/
    - apps/backend/src/modules/tenant/auth/
    - apps/backend/src/workflows/
    - apps/backend/src/links/
    - apps/backend/src/search/
    - apps/backend/src/lib/
    - apps/backend/src/admin/
    - apps/backend/src/admin/routes/
    - apps/backend/src/jobs/
    - apps/backend/src/subscribers/
    - apps/backend/integration-tests/
    - apps/storefront/src/lib/
    - apps/storefront/src/app/
    - apps/storefront/src/app/api/
    - apps/storefront/src/app/ucp/
    - apps/storefront/src/app/storefront/
    - apps/storefront/src/app/storefront/catalog-images/
    - apps/storefront/src/modules/store/templates/
    - apps/storefront/src/modules/categories/templates/
    - apps/storefront/src/modules/collections/templates/
    - apps/storefront/src/modules/search/components/search-form/
    - apps/storefront/src/modules/products/
    - apps/storefront/src/modules/products/templates/
    - apps/storefront/src/modules/checkout/components/payment-button/
    - apps/storefront/src/modules/store/
    - apps/storefront/src/modules/account/
    - apps/storefront/src/modules/cart/
    - apps/storefront/src/modules/checkout/
    - apps/storefront/src/modules/common/
    - apps/storefront/src/modules/home/
    - apps/storefront/src/modules/layout/
    - apps/storefront/src/modules/order/
    - apps/storefront/src/modules/policies/
    - apps/storefront/src/modules/shipping/
    - apps/storefront/src/modules/skeletons/
    - apps/storefront/src/modules/products/components/
    - apps/storefront/src/styles/
    - apps/storefront/src/types/
    - docs/plans/
    - .superpowers/
```
