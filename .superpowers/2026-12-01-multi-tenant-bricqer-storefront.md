# Multi-tenant Bricqer Storefront Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone, multi-tenant loose-parts storefront backed by Medusa and PostgreSQL, with tenant isolation and a licensed catalog pipeline, ready for Bricqer integration once its contract is obtained.

**Architecture:** Create `C:\Users\AndersVik\dev-other\avbricks-vue3\storefront` as a Medusa v2 and Next.js Starter monorepo. Keep Bricqer authoritative for live inventory, prices, reservations, and fulfillment; keep application state and tenant ownership in PostgreSQL. Separate tenant-owner authentication and portal access from platform-admin Medusa Admin access.

**Tech Stack:** Node.js 24, Medusa v2.23.1, Next.js Starter, PostgreSQL, Medusa worker mode, Redis for production background work, Node's built-in test runner, Jest/Medusa Test Utils for backend tests.

**Spec:** `docs/superpowers/specs/2026-12-01-multi-tenant-bricqer-storefront-design.md`

## Global Constraints

- The application lives at `C:\Users\AndersVik\dev-other\avbricks-vue3\storefront`.
- Use Medusa v2 and its maintained Next.js Starter; use PostgreSQL, not Lambda/DynamoDB.
- Initial listings are loose parts only; sets are deferred, but prepare the structure for future expansion.
- Bricqer remains authoritative for live stock, pricing, reservations, and fulfillment.
- Never use sales channels, regions, or storefront domains as authorization boundaries; never authorize from a client-supplied tenant ID.
- Use only catalog and image sources with established commercial rights; do not copy Bricqer, BrickLink, or BrickOwl catalog/gallery assets without permission.
- Keep tenant scoping on all tenant-owned data, APIs, admin operations, workflows, and background jobs.
- Do not use semicolons in JavaScript or TypeScript.

## Review Focus

- A seller authenticated for tenant A requests tenant B's product, cart, customer, order, settings, or Bricqer connection; deny access at the backend, not only in the UI. **Test in Task 2 and the cross-tenant API matrix in Task 6.**
- A client supplies a tenant ID or a forged/unmapped hostname; resolve only a registered tenant and require membership for seller operations. **Test in Tasks 2, 4, and 6.**
- Database name and connection URL disagree, database creation is already complete, or migration fails; do not migrate the wrong database or report success. **Test in Task 1.**
- A catalog row or image has no verified source/license metadata or cannot be mapped; preserve provenance and surface it for review rather than silently importing it. **Test in Task 3.**
- Bricqer times out, rejects stock/order acceptance, or delivers the same update more than once; do not duplicate orders or enable payment capture. **Test in Tasks 5 and 6 after the contract is received.**

---

All paths in Tasks 1-6 are relative to `C:\Users\AndersVik\dev-other\avbricks-vue3\storefront`, unless shown as an absolute path.

This destination supersedes the sibling path in the linked design; keep the Medusa monorepo operationally separate from the existing Vue app.

### Task 1: Scaffold the standalone app and PostgreSQL bootstrap

**Files:**
- Create project: `C:\Users\AndersVik\dev-other\avbricks-vue3\storefront` (inside the current repository, separate from the existing Vue app)
- Create: `apps/backend/scripts/setup-database.mjs`
- Create: `apps/backend/scripts/setup-database.test.mjs`
- Create if absent: `apps/backend/jest.config.js`, `apps/backend/integration-tests/setup.js`
- Modify: `apps/backend/package.json`
- Create: `apps/backend/.env.example`
- Create: `README.md`

**Interfaces:**
- Consumes: `DATABASE_ADMIN_URL`, `DATABASE_URL`, and `DATABASE_NAME`; `DATABASE_NAME` must equal the database component in `DATABASE_URL`.
- Produces: `createDatabaseIfMissing({ adminUrl, databaseName, createClient }): Promise<"created" | "exists">`, `setupDatabase(env = process.env, dependencies = { createClient: defaultCreateClient, runMigrations: runMedusaMigrations }): Promise<void>`, and the `npm run db:setup` command.

- [ ] **Step 1: Generate the standalone Medusa/Next.js monorepo**

Run from `C:\Users\AndersVik\dev-other\avbricks-vue3`:

```powershell
npx create-medusa-app@latest storefront --directory-path . --with-nextjs-starter --skip-db --use-npm --version 2.23.1 --no-browser
```

Expected: backend at `storefront/apps/backend`, storefront at `storefront/apps/storefront`. Verify the cloned starter's `.git` metadata is absent and the parent repository's package manifests/configuration are unchanged.

- [ ] **Step 2: Write failing tests for the database bootstrap**

In `setup-database.test.mjs`, add tests named `rejectsDatabaseUrlNameMismatch`, `quotesDatabaseIdentifier`, `doesNotRecreateExistingDatabase`, `skipsMigrationAfterCreationFailure`, and `surfacesMigrationFailure`. Inject the database client and migration runner; no live database is required.

- [ ] **Step 3: Run the targeted tests and verify they fail**

Run from `apps/backend`:

```powershell
node --test scripts/setup-database.test.mjs
```

Expected: failures because the bootstrap functions are not implemented.

- [ ] **Step 4: Implement `setup-database.mjs` and wire the package command**

Add `pg` as a direct backend dependency and wire `db:setup` to the bootstrap. Connect to the admin database, check `pg_database` with a parameterized value, quote the identifier for `CREATE DATABASE`, and close clients in `finally`. Validate that the target URL/name agree before connecting. Invoke Medusa's local migration command only after database creation succeeds; surface nonzero exit status.

- [ ] **Step 5: Add environment and run documentation**

Add Medusa Test Utils, Jest, `@swc/jest`, and Windows-compatible `cross-env` test scripts if missing. Document placeholder-only environment variables, PostgreSQL prerequisites, and the bootstrap invocation; never commit `.env` files or real credentials.

- [ ] **Step 6: Run tests and commit the standalone bootstrap**

Run `node --test scripts/setup-database.test.mjs`; expected: all tests pass, including the migration failure case. Commit only the new `storefront/` project files through the existing repository, using its normal message conventions and the required Copilot co-author trailer.

---

### Task 2: Implement tenant ownership, seller authentication, and authorization

**Files:**
- Create: `apps/backend/src/modules/tenant/models/tenant.ts`
- Create: `apps/backend/src/modules/tenant/models/membership.ts`
- Create: `apps/backend/src/modules/tenant/service.ts`
- Create: `apps/backend/src/modules/tenant/index.ts`
- Create: `apps/backend/src/modules/tenant/__tests__/tenant-isolation.unit.spec.ts`
- Create: `apps/backend/src/links/tenant-product.ts`
- Create: `apps/backend/src/api/utils/tenant-context.ts`
- Create: `apps/backend/src/api/admin/tenants/route.ts`
- Create: `apps/backend/src/api/admin/tenants/[id]/invitations/route.ts`
- Create: `apps/backend/src/api/seller/invitations/accept/route.ts`
- Create: `apps/backend/src/modules/tenant/auth/seller-emailpass.ts`
- Modify: `apps/backend/src/api/middlewares.ts`
- Modify: `apps/backend/medusa-config.ts`

**Interfaces:**
- Consumes: Task 1 PostgreSQL bootstrap.
- Produces: `TenantService.getByDomain(domain): Promise<Tenant | null>`, `TenantService.assertMembership(sellerId, tenantId, roles): Promise<TenantMembership>`, and a server-created `req.tenant` context containing the resolved `id`, `slug`, and `domain`.
- Platform administrators provision tenants and issue invitations. Store owners authenticate as a separate seller actor and use tenant-scoped seller routes; do not give them Medusa Admin API access.

- [ ] **Step 1: Write failing tests for tenant resolution and membership**

In `tenant-isolation.unit.spec.ts`, add `resolvesActiveTenantDomain`, `rejectsUnknownOrMissingDomain`, `requiresMatchingMembershipAndRole`, `rejectsExpiredOrReusedInvitation`, and `ignoresInvitationRoleElevation`. Assert unknown tenants and unauthorized sellers are denied.

- [ ] **Step 2: Run the targeted tests and verify they fail**

Run from `apps/backend`:

```powershell
npm run test:unit -- --runTestsByPath src/modules/tenant/__tests__/tenant-isolation.unit.spec.ts
```

Expected: failures because tenant resolution and membership enforcement are not implemented.

- [ ] **Step 3: Implement tenant models and module service**

Create tenant records with unique slug/domain and an active state. Create membership records with tenant ID, seller identity, and a constrained role. Link tenant ownership to Medusa products through a module link rather than changing a core model. Enforce unique membership per seller/tenant.

- [ ] **Step 4: Implement server-side tenant context and role checks**

Resolve the tenant from the validated request host against the configured platform domain and registered tenant records. Set `req.tenant` in middleware; never use a request-body tenant ID as authority. Implement and configure a distinct seller actor/authentication path, and require membership and role checks in every seller route.

- [ ] **Step 5: Implement tenant provisioning and invitation routes**

Add platform-admin-only tenant creation and invitations. Bind each invitation to one tenant and identity; acceptance creates membership. Reject duplicate domains, expired/used invitations, and caller-supplied role elevation.

- [ ] **Step 6: Run tenant tests and commit**

Run the targeted unit test; expected: domain resolution and membership checks pass. Cover route-level cross-tenant access in Task 6. Commit the task.

---

### Task 3: Import licensed catalog metadata and track image provenance

**Files:**
- Create: `apps/backend/src/modules/catalog/models/catalog-part.ts`
- Create: `apps/backend/src/modules/catalog/models/catalog-color.ts`
- Create: `apps/backend/src/modules/catalog/models/catalog-import.ts`
- Create: `apps/backend/src/modules/catalog/models/catalog-image-asset.ts`
- Create: `apps/backend/src/modules/catalog/service.ts`
- Create: `apps/backend/src/scripts/import-catalog.ts`
- Create: `apps/backend/src/modules/catalog/__tests__/import-catalog.unit.spec.ts`
- Create: `docs/catalog-data-acquisition.md`

**Interfaces:**
- Consumes: Task 1 database and Task 2 tenant/product link.
- Produces: `npm run catalog:import -- --source-dir <path>` accepting operator-downloaded Rebrickable CSVs and optionally the published bulk LDraw-rendered image archive. It reports imported, updated, rejected, and unmatched rows and stores source/version/date/license provenance.

- [ ] **Step 1: Write failing importer tests with small CSV fixtures**

Add `importsCatalogRowsIdempotently`, `rejectsMalformedRows`, `reportsUnmatchedRows`, and `rejectsImageWithoutCommercialRights`. Assert source/license metadata is retained and unlicensed assets are rejected.

- [ ] **Step 2: Run the targeted tests and verify they fail**

Run from `apps/backend`:

```powershell
npm run test:unit -- --runTestsByPath src/modules/catalog/__tests__/import-catalog.unit.spec.ts
```

Expected: failures because the importer and provenance records do not exist.

- [ ] **Step 3: Implement catalog records and idempotent CSV import**

Import only the Rebrickable part, color, and category data required for loose-part listings. Keep import and listing-mapping logic modular for future catalog types, but do not add set models or set imports. Do not create speculative part/color availability pairs; listing matches come from the approved inventory source. Record the source URL, retrieval date, source version/hash where available, and attribution on each import. Produce an explicit review report for unmatched rows.

- [ ] **Step 4: Implement image provenance validation**

Accept only the published bulk LDraw-rendered assets after checking current terms. Persist per-asset source, license/attribution, and local storage key. Do not import Bricqer gallery images, BrickLink/BrickOwl content, or LEGO-owned photos without written permission.

- [ ] **Step 5: Document the acquisition and import procedure**

In `docs/catalog-data-acquisition.md`, specify the official download page, operator download steps, files consumed, attribution display, per-file image-license checks, import command, and unmatched-row review. Do not scrape pages or assume a bulk-download API/URL that the source does not publish.

- [ ] **Step 6: Run catalog tests and commit**

Run the targeted suite; expected: valid fixtures import idempotently and unlicensed/unmatched content is visible or rejected. Commit the task.

---

### Task 4: Build host-routed storefront discovery and checkout preparation

**Files:**
- Create: `apps/storefront/src/lib/tenant-context.ts`
- Create: `apps/storefront/src/middleware.ts`
- Modify: `apps/storefront/src/app/[countryCode]/(main)/store/page.tsx`
- Modify: `apps/storefront/src/app/[countryCode]/(main)/products/[handle]/page.tsx`
- Modify: `apps/storefront/src/app/[countryCode]/(main)/cart/page.tsx`
- Modify: `apps/storefront/src/app/[countryCode]/(checkout)/checkout/page.tsx` and its payment components
- Modify: generated cart and checkout components under `apps/storefront/src/modules/cart/` and `apps/storefront/src/modules/checkout/`
- Create: `apps/backend/integration-tests/http/storefront-scope.spec.ts`

**Interfaces:**
- Consumes: Task 2 tenant context and Task 3 licensed catalog records.
- Produces: storefront requests scoped to the registered subdomain, loose-part discovery/search/detail, and a cart/checkout-preparation flow. Storefront host resolution selects a public tenant; seller membership remains enforced only by backend authorization.

- [ ] **Step 1: Write failing tenant-host and cart-scope tests**

In `storefront-scope.spec.ts`, add `resolvesMappedHost`, `rejectsUnknownOrMalformedHost`, `ignoresClientTenantOverride`, `rejectsCrossTenantCartLines`, and `rejectsPaymentWhileProviderIsUnselected`. Assert only registered hosts resolve, mismatched cart operations fail, and checkout cannot authorize or capture funds.

- [ ] **Step 2: Run the targeted tests and verify they fail**

Run `npm run test:integration:http -- --runTestsByPath integration-tests/http/storefront-scope.spec.ts` from `apps/backend`; expected: failures because host routing and tenant-scoped cart calls are not implemented.

- [ ] **Step 3: Implement storefront host resolution**

Resolve platform subdomains in Next.js middleware for navigation and use backend-validated tenant context for data access. Preserve the starter's country and region behavior without treating either as tenant authorization.

- [ ] **Step 4: Implement loose-part browse, search, and detail**

Adapt the generated store and product routes to catalog records and tenant-owned listings. Display required Rebrickable attribution and only image assets with validated provenance. Show inventory and price only from a successfully synchronized Bricqer snapshot; do not invent availability or prices.

- [ ] **Step 5: Implement tenant-scoped cart and checkout preparation**

Use Medusa cart primitives with an explicit tenant association enforced server-side; validate every line belongs to that tenant. Provide checkout preparation only, remove/disable starter payment-provider assumptions, and keep authorization/capture unavailable pending Task 5 and a separate provider decision.

- [ ] **Step 6: Run targeted storefront/backend tests and commit**

Run the targeted backend HTTP test and `npm run build` from `apps/storefront`; expected: tenant host routing and cart isolation tests pass, the storefront builds, and no checkout path can capture or authorize funds. Commit the task.

---

### Task 5: Integrate Bricqer after receiving its approved API contract

**Files:**
- Create: `apps/backend/src/modules/bricqer/service.ts`
- Create: `apps/backend/src/modules/bricqer/models/connection.ts`
- Create: `apps/backend/src/modules/bricqer/models/sync-state.ts`
- Create: `apps/backend/src/modules/bricqer/models/order-link.ts`
- Create: `apps/backend/src/modules/bricqer/__tests__/service.unit.spec.ts`
- Create: `apps/backend/src/api/webhooks/bricqer/route.ts`
- Create: `apps/backend/src/api/store/orders/route.ts`
- Create: `apps/backend/src/workflows/bricqer/sync-inventory.ts` and `apps/backend/src/workflows/bricqer/submit-order.ts`
- Create: `apps/backend/src/subscribers/bricqer-inventory-update.ts`

**Interfaces:**
- Consumes: Tasks 1-4 and Bricqer's written onboarding/API contract.
- Produces: a tenant-scoped connector implementing only the documented marketplace operations, with durable sync cursors, idempotent event/order processing, retries, and reconciliation. Exact provider request/response types must be copied from the approved contract, not inferred from public summaries.

- [ ] **Step 1: Obtain and record Bricqer's prerequisites before implementation**

Request written onboarding approval and the complete API contract, including authentication, inventory snapshots/deltas, order creation and stock acceptance, reservation semantics, update/webhook signatures, idempotency guarantees, rate limits, retries, cancellation, and image/data rights. Select the production secret/key strategy before storing credentials. Record the approved sources and decisions in connector documentation.

- [ ] **Step 2: Define failing contract-backed tests**

After the contract arrives, add fixtures from its documented request/response schemas. Add `appliesInventoryUpdateOnce`, `retriesOrderWithoutDuplicate`, `recoversAfterTimeout`, `handlesCancellationAndOutOfOrderUpdates`, `rejectsConnectionWithoutEncryptionKey`, and `doesNotProceedAfterStockRejection`. Assert rejection happens before payment.

- [ ] **Step 3: Run tests and verify the missing connector fails**

Run `npm run test:unit -- --runTestsByPath src/modules/bricqer/__tests__/service.unit.spec.ts` from `apps/backend`. Expected: failures because the provider adapter and durable synchronization behavior are not implemented.

- [ ] **Step 4: Implement tenant-scoped credentials and provider mapping**

Persist only encrypted tenant credentials using the chosen production secret-management/key strategy. Verify webhook signatures and tenant connection ownership. Map the exact contract payloads into the internal inventory/order types; reject unsupported or malformed payloads explicitly.

- [ ] **Step 5: Implement durable synchronization and order orchestration**

Use Medusa workflows/worker jobs for retries and reconciliation. Persist event IDs and order idempotency keys before side effects. Revalidate availability and complete Bricqer's approved order/stock-acceptance step before allowing the payment flow to proceed. Keep live payment capture disabled until the separate payment-provider decision is implemented and tested.

- [ ] **Step 6: Run connector tests and commit**

Run `npm run test:unit -- --runTestsByPath src/modules/bricqer/__tests__/service.unit.spec.ts`; expected: all contract-backed tests pass, retries do not duplicate orders, and rejection causes no payment action. Commit the task.

---

### Task 6: Verify end-to-end isolation and failure recovery

**Files:**
- Create: `apps/backend/integration-tests/http/tenant-boundaries.spec.ts`
- Create: `apps/backend/integration-tests/http/bricqer-recovery.spec.ts`
- Modify: `README.md`

**Interfaces:**
- Consumes: Tasks 1-5, a test PostgreSQL database, and the Bricqer contract-backed test adapter.
- Produces: repeatable integration coverage and documented local startup/test commands for the standalone application.

- [ ] **Step 1: Add a cross-tenant API matrix**

Add `deniesTenantAAccessToTenantBResources`, exercising product, cart, customer, order, settings, and Bricqer connection routes directly. Assert cross-tenant reads/writes fail, conflicting client tenant IDs are ignored, and seller actors cannot use Medusa Admin routes.

- [ ] **Step 2: Add checkout and synchronization recovery tests**

Add `doesNotDuplicateOrderAfterWorkerRestart` and `doesNotEnablePaymentWithoutProvider`, alongside contract-backed acceptance, rejection, timeout, and duplicate-notification cases. Assert no stale stock is treated as accepted.

- [ ] **Step 3: Run the full targeted integration suite**

Run the backend HTTP tests with `npm run test:integration:http -- --runInBand` against an isolated PostgreSQL test database; run Medusa migrations through the Task 1 bootstrap. Also run `npm run build` from `apps/storefront`. Expected: all tests/build pass and all simulated failure cases leave durable, recoverable state.

- [ ] **Step 4: Document run and test commands, then commit**

Document local PostgreSQL/Redis setup, bootstrap, backend/storefront startup, catalog import, test commands, and the Bricqer/payment prerequisites. Commit the completed integration coverage and documentation.

---

## Design coverage check

- Standalone Medusa/Next.js project and PostgreSQL bootstrap with Medusa migrations: **Task 1**.
- Multi-tenant provisioning, invitations, subdomain routing, and server-side tenant authorization: **Task 2**.
- Loose-parts-only initial catalog, Rebrickable attribution, LDraw per-asset provenance, and no unlicensed Bricqer/BrickLink/BrickOwl assets: **Task 3**.
- Storefront discovery, cart, and checkout preparation: **Task 4**.
- Bricqer inventory/order flow, idempotency, retries, reconciliation, and payment gating: **Task 5**, explicitly blocked on Bricqer's contract and onboarding.
- Cross-tenant and end-to-end failure validation: **Task 6**.
- Payment provider, hosting, production domain/custom domains, tax, shipping, and tenant fees remain open or deferred exactly as in the design; do not make those decisions during implementation.

## Primary implementation references

- [Medusa Next.js Starter](https://docs.medusajs.com/resources/nextjs-starter) — generator layout, backend/storefront monorepo, and required runtime.
- [Medusa module links](https://docs.medusajs.com/learn/fundamentals/module-links) — connect tenant-owned records to core module records without modifying their isolated models.
- [Medusa API middlewares](https://docs.medusajs.com/learn/fundamentals/api-routes/middlewares) — route matching and request middleware.
- [Medusa authentication module](https://docs.medusajs.com/resources/commerce-modules/auth) — custom actor types and guarded routes.
- [Medusa deployment guide](https://docs.medusajs.com/learn/deployment/general) — PostgreSQL, Redis, server, and worker modes.
- `docs/research/lego-catalog-and-image-licensing.md` and `docs/research/bricqer-marketplace-api-and-data-rights.md` — current source and licensing boundaries.
