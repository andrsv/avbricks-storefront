# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-09
- Commit: 3c18df0fd4c020a543dd9d48c076cafd04fc6068

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: catalog-readiness
fingerprint: a6832059b3ad8dac6e5bd3213ded390bc49801c6
analyzed:
  paths:
    - package.json
    - apps/backend/package.json
    - apps/backend/medusa-config.ts
    - apps/backend/src/modules/catalog/
    - apps/backend/src/migration-scripts/
    - apps/backend/src/scripts/
    - apps/backend/src/api/admin/catalog-exceptions/
    - apps/backend/src/api/middlewares.ts
    - docs/catalog-data-acquisition.md
  components:
    - Catalog Metadata Import
    - Catalog Exception Review
    - Catalog PostgreSQL Schema and Migrations
    - Catalog Exception Administration API
    - Backend Runtime and Seed Configuration
shallow:
  paths:
    - README.md
    - turbo.json
    - eslint.config.ts
    - apps/backend/scripts/
    - apps/backend/src/api/
    - apps/backend/src/modules/tenant/
    - apps/backend/src/workflows/
    - apps/backend/src/links/
    - apps/backend/src/search/
    - apps/backend/src/lib/
    - apps/storefront/package.json
    - apps/storefront/src/middleware.ts
    - apps/storefront/src/lib/
    - apps/storefront/src/app/api/
    - apps/storefront/src/app/ucp/
    - apps/storefront/src/app/storefront/
    - apps/storefront/src/modules/store/templates/
    - apps/storefront/src/modules/categories/templates/
    - apps/storefront/src/modules/collections/templates/
    - apps/storefront/src/modules/search/components/search-form/
    - apps/storefront/src/modules/products/templates/
    - apps/storefront/src/modules/checkout/components/payment-button/
    - apps/backend/src/api/README.md
    - apps/backend/src/api/admin/custom/
    - apps/backend/src/api/admin/tenants/
    - apps/backend/src/api/seller/
    - apps/backend/src/api/store/
    - apps/backend/src/api/storefront/
    - apps/backend/src/api/utils/
    - apps/backend/src/admin/
    - apps/backend/src/jobs/
    - apps/backend/src/subscribers/
    - apps/backend/integration-tests/
    - apps/storefront/src/app/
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
