# Developer Code Scan

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `package.json`
  - `turbo.json`
  - `apps/backend/package.json`
  - `apps/backend/medusa-config.ts`
  - `apps/backend/src/modules/catalog/index.ts`
  - `apps/backend/src/modules/catalog/service.ts`
  - `apps/backend/src/modules/catalog/importer.ts`
  - `apps/backend/src/modules/catalog/models/`
  - `apps/backend/src/modules/catalog/migrations/Migration20261207122900.ts`
  - `apps/backend/src/modules/catalog/migrations/Migration20261207123021.ts`
  - `apps/backend/src/modules/catalog/__tests__/catalog-import-transaction.integration.spec.ts`
  - `apps/backend/src/modules/tenant/index.ts`
  - `apps/backend/src/modules/tenant/service.ts`
  - `apps/backend/src/modules/tenant/models/tenant.ts`
  - `apps/backend/src/modules/tenant/models/membership.ts`
  - `apps/backend/src/api/middlewares.ts`
  - `apps/backend/src/api/admin/catalog-exceptions/route.ts`
  - `apps/backend/src/api/admin/catalog-exceptions/[id]/route.ts`
  - `apps/backend/src/api/storefront/products/route.ts`
  - `apps/backend/src/api/storefront/tenant/route.ts`
  - `apps/backend/src/api/utils/tenant-context.ts`
  - `apps/backend/src/api/utils/tenant-products.ts`
  - `apps/backend/src/admin/README.md`
  - `apps/backend/src/admin/routes/catalog-exceptions/page.tsx`
  - `apps/backend/src/admin/routes/catalog-exceptions/view-model.ts`
  - `apps/backend/src/scripts/import-catalog.ts`
  - `apps/backend/src/scripts/seed-demo-products.ts`
  - `apps/backend/src/scripts/create-dev-tenant.ts`
  - `apps/backend/src/migration-scripts/initial-data-seed.ts`
  - `apps/backend/src/workflows/create-tenant.ts`
  - `apps/backend/src/workflows/README.md`
  - `apps/backend/src/links/tenant-product.ts`
  - `apps/backend/src/links/README.md`
  - `apps/storefront/package.json`
  - `apps/storefront/src/middleware.ts`
  - `apps/storefront/src/lib/tenant-context.ts`
  - `apps/storefront/src/lib/data/cookies.ts`
  - `apps/storefront/src/lib/data/products.ts`
  - `apps/storefront/src/app/[countryCode]/(main)/products/[handle]/page.tsx`
  - `docs/bricklink-api-research.md`
  - `docs/bricklink-api-legacy-manual.html`
  - `docs/catalog-data-acquisition.md`
  - `docs/catalog-metadata-research.md`
  - `docs/future-improvements-questions.md`
  - `docs/plans/2026-12-01-multi-tenant-bricqer-storefront.md`
- **Skimmed only**:
  - `apps/backend/src/api/` (directory inventory; only the named catalog-exception, storefront-product, tenant, middleware, and utility paths above were deeply read)
  - `apps/backend/src/api/admin/tenants/`
  - `apps/backend/src/modules/catalog/__tests__/` (file inventory only, except the named transaction test)
  - `apps/backend/src/modules/tenant/__tests__/`
  - `apps/backend/src/modules/tenant/auth/`
  - `apps/backend/src/workflows/` (file inventory; only `create-tenant.ts` and the README were read)
  - `apps/backend/src/admin/routes/` (only the catalog-exceptions page and view model were read)
  - `apps/backend/src/migration-scripts/` (only `initial-data-seed.ts` was read)
  - `apps/storefront/src/app/` (directory inventory; only the named product detail page was deeply read)
  - `apps/storefront/src/app/api/`
  - `apps/storefront/src/app/storefront/catalog-images/`
  - `apps/storefront/src/modules/products/`
  - `apps/storefront/src/modules/store/`
  - `docs/plans/` (only the named multi-tenant plan was read)
- **Left out**:
  - `apps/backend/node_modules/`
  - `apps/backend/.medusa/`
  - `apps/storefront/node_modules/`
  - `apps/storefront/.next/`
  - Build/dependency/cache content excluded by the repository `.gitignore` and the scan guidance; no ignored content was opened.
  - AI-DLC workspace/install paths and all project areas outside the selected snapshot paths `apps/`, `docs/`, `package.json`, and `turbo.json`.

### Packages Found

- `avbricks-storefront` — npm/Turborepo workspace — TypeScript/JavaScript — root task orchestration and shared tooling.
- `@dtc/backend` — Medusa v2 application — TypeScript — commerce backend, catalog and tenant modules, Admin routes, API and seed scripts.
- `@dtc/storefront` — Next.js App Router application — TypeScript/React — tenant-aware product discovery and product detail experience.

### Build System

- **Type**: npm workspaces with Turborepo tasks.
- **Config Files**: root `package.json`, `turbo.json`, `apps/backend/package.json`, `apps/storefront/package.json`, `apps/backend/medusa-config.ts`.
- **Build Dependencies**: Turbo `build` depends on upstream workspace `^build`; backend uses Medusa CLI and storefront uses Next.js. The root workspace includes `apps/**` and excludes `apps/backend/.medusa/**`. No project build or tests were run.

### APIs Discovered

- BrickLink external API, documented reference only — base URL `https://api.bricklink.com/api/store/v1` in the saved legacy manual; `GET /items/{type}/{no}` returns a catalog item under `data` (`docs/bricklink-api-legacy-manual.html:2859,2905`); `GET /inventories` returns inventory resources under `data` and accepts item type, status, category, and color filters (`:1751,1809`). The listed inventory resource includes `inventory_id`, nested item number/name/type, `color_id`, quantity, condition, unit price, and other lot fields (`:1582-1642`, example `:1705-1715`). The manual documents OAuth 1.0-style parameters and HMAC-SHA1 (`:399-426`). This is documentary evidence from the saved legacy manual, not a live API test or proof of the current v3 contract. `docs/bricklink-api-research.md` points implementers to the current official v3 documentation and terms.
- Internal custom APIs, four handlers deeply examined:
  - `GET /admin/catalog-exceptions` — authenticated Admin/user actor; returns held rows.
  - `PATCH /admin/catalog-exceptions/{id}` — authenticated Admin/user actor; accepts strict `reject | resolve`; resolution requires a later successful import.
  - `GET /storefront/products` — resolves tenant from signed host context, returns published tenant-linked products, and decorates products from optional `metadata.catalog_part_number`.
  - `GET /storefront/tenant` — validates signed host context and returns tenant identity.
- Existing import entry point: `npm run catalog:import --workspace=@dtc/backend -- -- --source-dir <directory>` (Medusa CLI script, not an HTTP API); reads Rebrickable CSVs and a provenance manifest.
- No BrickLink import route, mock API, GUI import action, or BrickLink client was found in the scanned application source.

### Frameworks & Libraries

- Medusa v2 `2.23.1` — backend runtime, modules, workflows, Admin extension and APIs.
- Next.js `16.3.8`, React `19.0.5` — storefront rendering and routing.
- Turborepo `^2.0.14`, npm `11.6.2` — workspace/task management.
- Zod `4.6.7` — backend request validation.
- PostgreSQL via Medusa configuration and `pg` (`^8.23.1` backend; `^8.11.3` storefront).
- Backend tests declare Jest `^29.7.0`, `@swc/jest`, and Medusa test utilities `2.23.1`; tests were not run.
- ESLint is declared in the manifests; lint configuration was outside this scan's detailed source set.

### Test Coverage

- **Test Directories**: `apps/backend/src/modules/catalog/__tests__/`, `apps/backend/src/modules/tenant/__tests__/`, `apps/backend/src/api/admin/catalog-exceptions/__tests__/`, `apps/backend/src/admin/routes/catalog-exceptions/__tests__/`, plus backend integration tests declared by its package scripts.
- **Test Frameworks**: Backend Jest 29 with SWC and Medusa module integration utilities.
- **Coverage Config**: No coverage threshold/configuration was established from the files read. The storefront manifest declares no test script. No tests, builds, migrations, or application programs were run.
- Relevant observed tests include catalog import/review unit specs, tenant isolation specs, Admin route/view-model specs, and a module integration spec that checks catalog/provenance/exception/review transaction rollback. Directory inventories show additional catalog test files; their contents were not all read.

### Code Quality Indicators

- **Linting**: Root Turbo and backend `medusa lint`; storefront `eslint .`. Configuration files were not in the focused source set.
- **CI/CD**: Not examined; `.github/` was outside the selected snapshot paths.
- **Documentation**: Catalog acquisition instructions describe source provenance, import review and separate image-rights checks. BrickLink documentation records the available manual links, authentication form and mock-only guidance. The user-reported permission to store the legacy HTML is explicitly not an independent legal conclusion.
- **Source classification**: catalog models are Model/Entity; importer and module services are Service/UseCase plus validation helpers; Admin and storefront routes are Controller/Handler; Medusa seeds are Configuration/CLI; Admin page and storefront product page are UI; catalog and tenant specs are Test; module migrations are Migration.

### Technical Debt Signals

- BrickLink mock import is absent: no application source matches for BrickLink, a mock BrickLink API, or an import UI. The existing Admin extension is only the catalog-exception review page.
- Catalog ingestion is specifically Rebrickable-based (`apps/backend/src/modules/catalog/importer.ts:366,676`) and writes catalog reference records, provenance and held exceptions. It does not create Medusa Products, tenant listing links, or inventory levels.
- The catalog part model (`apps/backend/src/modules/catalog/models/catalog-part.ts`) and Medusa Product have no declared module link. The storefront currently decorates an existing product by reading the optional `metadata.catalog_part_number` key (`apps/backend/src/api/storefront/products/route.ts:68`); this is a string-based lookup, not an explicit catalog relationship.
- Tenant ownership is an explicit Medusa module link (`apps/backend/src/links/tenant-product.ts:5-7`). The storefront filters out unpublished and non-tenant-linked products. Import code must preserve this isolation rather than treating a catalog record as a sellable listing.
- The baseline seed creates example Medusa Products and then inventory levels for all inventory items at the default stock location (`apps/backend/src/migration-scripts/initial-data-seed.ts:346,823-838`). A separate deterministic demo script creates 50 generic published products, skips existing handles, and does not create a BrickLink catalog relationship (`apps/backend/src/scripts/seed-demo-products.ts:25,238-244,324`).
- The intent's review-confirmation boundary is materially different from current importer behavior: current import publishes valid Rebrickable reference rows and holds invalid/unmatched rows for Admin disposition; there is no staged BrickLink import preview/confirm or 20-item Product creation transaction.
- `docs/bricklink-api-research.md` says current v3 endpoint details and applicable terms should be verified before a real connector; the local HTML is the legacy manual. Its documented API license is limited/revocable and has data freshness constraints, so a mock should avoid live credentials, calls and writes and should not imply a provider-authorized production integration.
- Architecture trade-off observed: independent global catalog metadata avoids binding reference data to a specific tenant, but the current free-text Product metadata lookup lacks referential integrity; an explicit relation would improve integrity but would introduce a new cross-module data model/link. No decision to implement such a link was made by this scan.

## Handoff Summary

- **Intent-relevant finding**: The repository already has a Rebrickable metadata importer and catalog-exception Admin UI, but no BrickLink importer or mock service. The existing importer ends at catalog module writes (`apps/backend/src/modules/catalog/service.ts:40`, `apps/backend/src/modules/catalog/importer.ts:366,676`); storefront catalog enrichment only reads a Product metadata key (`apps/backend/src/api/storefront/products/route.ts:68`), and tenant-specific published products require the separate tenant-product link (`apps/backend/src/links/tenant-product.ts:5-7`).
- **Risks / follow-up**: Preserve the distinction between global catalog records and store-specific sellable Medusa Products/listings/inventory. Keep the requested test flow deterministic and mock-only; do not make live BrickLink calls or writes or require real credentials. Review/confirm should precede creating the 20 linked Products; unmatched records remain reviewable. Current official API v3 details and terms must be rechecked before any later real connector. The previous CodeKB was stale; its prose is retained for synthesis but its old deep coverage is not considered freshly verified.
