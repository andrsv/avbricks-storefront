# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16T00:02:06.884+01:00
- Commit: 854dacc895703aeb46dc00b5e2f048bce3734607
- Snapshot generation: sha256:c972938d225b40adbeb443c84b7a8c5655ccd1ced3b003d18d5c0480c609efba
- Source fingerprint: git:b0f712c4232b8428b8c76a9c2ff7950cd223758b
- Snapshot paths: exactly the 23 source files listed under `analyzed.paths`
- Coverage note: exact 23-file source recheck; catalog CSVs were not included in this refreshed snapshot; no application, test, or build command was run.
- Merge note: the prior CodeKB scope was stale. Existing prose is retained, but this scope records only the current run's deep coverage and demotes prior deep paths not re-verified to shallow.
- Recheck note: all 23 analyzed files were re-read against the refreshed exact-path snapshot. The minted path fingerprint is unchanged (`b0f712c4232b8428b8c76a9c2ff7950cd223758b`); no source finding materially changed. Catalog CSV examples belong to the earlier broader scan and were not part of this recheck.

## Stage Context

Sensors: on.
Learnings: off.
Summary Confirmation: off.
Plan Approval: on.
Collaborators: off.
Protocol modules: ensemble, sensors.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: catalog-grouping
fingerprint: b0f712c4232b8428b8c76a9c2ff7950cd223758b
analyzed:
  paths:
    - apps/backend/src/modules/catalog/importer.ts
    - apps/backend/src/modules/catalog/models/catalog-part.ts
    - apps/backend/src/modules/catalog/service.ts
    - apps/backend/src/modules/mock-bricklink/fixture.ts
    - apps/backend/src/modules/mock-bricklink/service.ts
    - apps/backend/src/modules/mock-bricklink/models/mock-bricklink-import-item.ts
    - apps/backend/src/modules/mock-bricklink/models/mock-bricklink-import-group.ts
    - apps/backend/src/modules/mock-bricklink/migrations/Migration20261215090915.ts
    - apps/backend/src/workflows/mock-bricklink-import/logic.ts
    - apps/backend/src/workflows/mock-bricklink-import/index.ts
    - apps/backend/src/workflows/mock-bricklink-import/__tests__/load-catalog-matches.unit.spec.ts
    - apps/backend/src/api/admin/mock-bricklink/route.ts
    - apps/backend/src/api/admin/mock-bricklink/selections/route.ts
    - apps/backend/src/api/admin/mock-bricklink/reset/route.ts
    - apps/backend/src/api/admin/mock-bricklink/runs/route.ts
    - apps/backend/src/api/storefront/products/route.ts
    - apps/backend/src/admin/routes/mock-bricklink/page.tsx
    - apps/storefront/src/modules/cart/components/item/index.tsx
    - apps/storefront/src/lib/data/cart.ts
    - apps/storefront/src/lib/util/medusa-error.ts
    - apps/storefront/src/lib/util/inventory.ts
    - apps/storefront/src/modules/products/components/product-actions/index.tsx
    - apps/storefront/src/modules/products/components/product-actions/mobile-actions.tsx
  components:
    - Catalog Metadata Import
    - Mock BrickLink Fixture and Matching
    - Mock BrickLink Import Workflow
    - Tenant-Scoped Storefront Product API
    - Storefront Product Variant and Cart Quantity
shallow:
  paths:
    - catalog/parts.csv
    - catalog/part_categories.csv
    - catalog/inventory_parts.csv
    - catalog/colors.csv
    - catalog/color_mappings.csv
    - catalog/elements.csv
    - catalog/inventories.csv
    - catalog/inventory_minifigs.csv
    - catalog/inventory_sets.csv
    - catalog/minifigs.csv
    - catalog/part_mappings.csv
    - catalog/part_relationships.csv
    - catalog/rebrickable info/
    - catalog/set_mappings.csv
    - catalog/sets.csv
    - catalog/themes.csv
    - README.md
    - package.json
    - turbo.json
    - apps/backend/package.json
    - apps/backend/medusa-config.ts
    - apps/backend/src/modules/catalog/index.ts
    - apps/backend/src/modules/catalog/models/catalog-color.ts
    - apps/backend/src/modules/catalog/models/catalog-image-asset.ts
    - apps/backend/src/modules/catalog/models/catalog-import.ts
    - apps/backend/src/modules/catalog/models/catalog-import-exception.ts
    - apps/backend/src/modules/catalog/models/catalog-import-exception-review.ts
    - apps/backend/src/modules/catalog/migrations/
    - apps/backend/src/modules/catalog/__tests__/
    - apps/backend/src/modules/tenant/
    - apps/backend/src/api/middlewares.ts
    - apps/backend/src/api/admin/catalog-exceptions/
    - apps/backend/src/api/admin/tenants/
    - apps/backend/src/api/admin/custom/
    - apps/backend/src/api/seller/
    - apps/backend/src/api/store/
    - apps/backend/src/api/storefront/tenant/route.ts
    - apps/backend/src/api/utils/
    - apps/backend/src/admin/README.md
    - apps/backend/src/admin/routes/catalog-exceptions/
    - apps/backend/src/scripts/
    - apps/backend/src/migration-scripts/
    - apps/backend/src/workflows/create-tenant.ts
    - apps/backend/src/workflows/README.md
    - apps/backend/src/links/
    - apps/backend/src/search/
    - apps/backend/src/lib/
    - apps/backend/src/jobs/
    - apps/backend/src/subscribers/
    - apps/backend/src/api/README.md
    - apps/backend/src/admin/i18n/
    - apps/backend/src/workflows/mock-bricklink-import/__tests__/workflow.unit.spec.ts
    - apps/backend/src/modules/mock-bricklink/__tests__/
    - apps/backend/src/api/admin/mock-bricklink/__tests__/
    - apps/backend/src/api/admin/mock-bricklink/remote-update/
    - apps/storefront/package.json
    - apps/storefront/src/middleware.ts
    - apps/storefront/src/lib/tenant-context.ts
    - apps/storefront/src/lib/data/cookies.ts
    - apps/storefront/src/lib/data/products.ts
    - apps/storefront/src/app/
    - apps/storefront/src/modules/home/
    - apps/storefront/src/modules/account/
    - apps/storefront/src/modules/checkout/
    - apps/storefront/src/modules/common/
    - apps/storefront/src/modules/layout/
    - apps/storefront/src/modules/order/
    - apps/storefront/src/modules/policies/
    - apps/storefront/src/modules/search/
    - apps/storefront/src/modules/shipping/
    - apps/storefront/src/modules/skeletons/
    - apps/storefront/src/modules/cart/templates/
    - apps/storefront/src/modules/products/components/product-actions/option-select.tsx
    - apps/storefront/src/styles/
    - apps/storefront/src/types/
    - apps/storefront/src/modules/products/components/product-actions/option-select.tsx
    - apps/storefront/src/modules/cart/components/cart-item-select/
    - apps/backend/scripts/
    - apps/backend/integration-tests/
    - apps/storefront/src/app/api/
    - apps/storefront/src/app/ucp/
    - apps/storefront/src/app/storefront/
    - apps/storefront/src/app/storefront/catalog-images/
    - apps/storefront/src/modules/store/templates/
    - apps/storefront/src/modules/categories/templates/
    - apps/storefront/src/modules/collections/templates/
    - apps/storefront/src/modules/search/components/search-form/
    - apps/storefront/src/modules/products/templates/
    - apps/storefront/src/modules/checkout/components/payment-button/
    - apps/storefront/src/modules/store/
    - docs/plans/
    - .superpowers/
```
