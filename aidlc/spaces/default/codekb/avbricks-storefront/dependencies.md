# Dependencies

## Current Focused Internal Dependency Graph

```text
catalog CSV input
  -> modules/catalog/importer.ts
  -> modules/catalog/service.ts
  -> CatalogPart (part_number, category_id, category_name)

Admin mock-import UI
  -> /admin/mock-bricklink and related Admin routes
  -> workflows/mock-bricklink-import/index.ts
  -> modules/mock-bricklink/service.ts
  -> modules/mock-bricklink/{fixture, models}
  -> modules/catalog/service.ts
  -> Medusa Product / Inventory / Pricing / Link services

storefront Product actions and cart item
  -> apps/storefront/src/lib/data/cart.ts
  -> Medusa Store cart API
  -> server-side inventory validation
```

`loadCatalogMatches` requests catalog part ID/number/name and mapped color records. The group workflow uses catalog part ID, source color ID, condition, and unit price in its identity. Catalog category information is persisted by the catalog importer but is not requested by this matching query or applied to the Product creation payload.

## External and Platform Dependencies

- **Medusa framework/core flows** — backend module, route, workflow, Product, inventory, pricing, and link operations; version not verified in this run.
- **Medusa JS SDK** — storefront cart operations and Admin page calls; version not verified in this run.
- **Next.js / React** — storefront routing and UI; versions not verified in this run.
- **Local CSV/JSON input** — operator-run catalog source and fixed mock fixture path.
- **BrickLink** — current mock path uses no live client, credentials, or remote write; the route rejects remote update actions.

## Dependencies Preserved from Prior CodeKB

Prior CodeKB records Medusa v2, PostgreSQL/`pg`, Next.js/React, Zod, Jest, Redis, and Stripe/Adyen declarations. It also documents broader tenant, UCP, search and pricing dependencies. These facts were not re-verified because manifests and most neighboring source are outside this run's deep scan.

## Risks

- Storefront Product response currently does not include inventory quantity, while the cart UI needs a correct availability limit if one is displayed.
- Accurate availability may depend on Medusa inventory links, stock location, stocked quantity, and the variant's inventory management/backorder settings. The scan does not identify which of those causes the reported error.
- Using a catalog category in Products would introduce a mapping dependency between the global reference category and Medusa Product category records; that relationship is not implemented in the inspected flow.
- Current part/color grouping remains color-specific. Whether to combine colors under one Product requires changes in identity, variant options, inventory association, and import reconciliation.
- No BrickLink client or SDK was found in the focused files; a real connector is not part of this scan's scope.

## Prior Dependency Graph Notes Preserved

The previous CodeKB documented additional internal edges: backend middleware to tenant/security/product helpers; tenant Admin/Seller routes to tenant workflows and service; storefront middleware to signed tenant context and backend tenant/region APIs; storefront product data helpers to tenant Product APIs; and UCP operations to storefront Product/cart helpers. It also described Medusa Product search, region/cart/customer/order data, tenant auth, and Product search event dependencies. These broad edges were not re-verified in this focused run.

Earlier risk notes included the absence of a Bricqer client despite the intended external inventory/pricing boundary, operator-provided catalog evidence, optional local image storage, a database setup target outside the then-scanned paths, Product search event gaps, and BrickLink legacy docs not proving current API behavior. Keep these as inherited open questions rather than current test results.
