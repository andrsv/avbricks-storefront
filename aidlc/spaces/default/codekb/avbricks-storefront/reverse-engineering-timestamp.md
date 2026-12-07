# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-07T07:39:43.672+01:00
- Commit: a1194de4a29bc1fd95973889ceb84c793f4c040f

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: catalog-refresh
fingerprint: 64583300c0a0a39ff3af342e66040c230a6dde04
analyzed:
  paths:
    - README.md
    - package.json
    - turbo.json
    - eslint.config.ts
    - apps/backend/package.json
    - apps/backend/medusa-config.ts
    - apps/backend/scripts/
    - apps/backend/src/api/
    - apps/backend/src/modules/catalog/
    - apps/backend/src/modules/tenant/
    - apps/backend/src/workflows/
    - apps/backend/src/links/
    - apps/backend/src/search/
    - apps/backend/src/migration-scripts/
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
    - docs/catalog-data-acquisition.md
  components:
    - Catalog Metadata Import
    - Tenant and Seller Identity
    - Backend Tenant Catalog API
    - Tenant Workflows and Module Link
    - Storefront Catalog Experience
    - UCP Adapter
    - Commerce Search Index
    - Workspace and Runtime Configuration
shallow:
  paths:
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
