# Future Improvement Questions

These ideas are grounded in the current storefront, tenant, catalog, and order
features. Each question is an opportunity to choose scope, not an assumption
that the feature is needed.

## Catalog and Discovery

1. **Connect catalog parts to storefront products:** Should Medusa products be
   linkable to Rebrickable part and color records so customers can find
   compatible parts without replacing the existing product catalog?
   (Current catalog tables are separate from product pages.)
2. **Catalog-aware search:** Should search match part numbers, color names, and
   catalog metadata in addition to the current product and option filters?
   (The storefront already has search and product refinement components.)
3. **Catalog refresh review:** Should future imports show a before/after diff
   and require approval before changing existing records?
   (The importer currently upserts matching records and retains held rows.)
4. **Richer exception handling:** Would administrators benefit from bulk
   review, corrected-value proposals, or export of held catalog rows?
   (Catalog exceptions already have an Admin review route and page.)
5. **Rights-aware image workflow:** Should image assets get a review workflow
   that records per-file permission, attribution, and storage evidence and
   blocks publication until approved?
   (The current pipeline records source-level rights evidence before extraction
   and import; per-file differences still need separate review.)
6. **Authorized image delivery:** Once rights are confirmed, should the
   application create optimized thumbnails, responsive image variants, and
   accessible alt text for approved catalog images?
   (Product pages already include image galleries.)

## Seller and Store Operations

7. **Seller onboarding UI:** Should tenant owners be able to invite staff,
   assign roles, and manage invitations from a seller-facing dashboard?
   (The backend has tenant invitation and membership services and Admin routes.)
8. **Seller inventory and pricing:** Should each tenant manage its own stock,
   prices, and availability with audit history?
   (The project has tenant isolation alongside Medusa inventory and pricing
   modules.)
9. **Import operations dashboard:** Should administrators see download status,
   import history, changed-record counts, and failed color archives in one
   operational view?
   (Acquisition currently runs as a CLI command and writes a local manifest.)
10. **Regional delivery estimates:** Should product pages and checkout show
    delivery estimates and returns guidance based on the selected region?
    (The storefront has country selection plus shipping and returns pages.)

## Customer Experience

11. **Saved parts lists:** Should customers create, save, and share custom
    parts lists or build plans?
    (The storefront supports accounts and product browsing but has no saved
    list feature.)
12. **Availability alerts:** Should customers subscribe to restock or price
    change notifications for products or catalog-linked parts?
    (The product and account experiences do not currently expose subscriptions.)
13. **Order notifications:** Should order status and transfer accept/decline
    events send transactional email or another customer notification?
    (Order transfer flows exist in the account and order pages.)
14. **Sales and search analytics:** Which metrics would be most useful in an
    Admin dashboard: sales by region, catalog import quality, held-row trends,
    or searches with no results?
    (The current Admin extension includes catalog exception review but no
    application-specific analytics dashboard.)

**Prioritization:** Which two ideas would create the most value for your next
release?
