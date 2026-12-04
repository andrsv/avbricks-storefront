# Multi-tenant Bricqer Storefront: Remaining Work Plan

Converted from the Superpowers plan `2026-12-01-multi-tenant-bricqer-storefront.md` and its design specification `2026-12-01-multi-tenant-bricqer-storefront-design.md`. Only work that is still outstanding in this repository is planned here.

## Goal

Complete a multi-tenant loose-parts storefront backed by Medusa v2 and PostgreSQL: prove tenant isolation end to end, then add the Bricqer connector once its contract is obtained.

## Architecture

The application is this repository: a Medusa v2 backend (`apps/backend`) and a Next.js storefront (`apps/storefront`). Bricqer stays authoritative for live inventory, prices, reservations and fulfillment; application state and tenant ownership live in PostgreSQL. Seller authentication is separate from Medusa Admin access. The source plan placed the app at `avbricks-vue3\storefront`; that destination is superseded by this repository.

## Global Constraints

- Use Medusa v2 and PostgreSQL. Do not use Lambda or DynamoDB.
- Initial listings are loose parts only. Sets are deferred.
- Never use sales channels, regions or storefront domains as authorization boundaries, and never authorize from a client-supplied tenant ID.
- Use only catalog and image sources with established commercial rights. Do not copy Bricqer, BrickLink or BrickOwl catalog or gallery assets without permission.
- Keep tenant scoping on all tenant-owned data, APIs, admin operations, workflows and background jobs.
- No semicolons in JavaScript or TypeScript. Never commit `.env` files or real credentials.
- Payment capture and order placement stay disabled until the payment provider is selected and Bricqer confirms order-acceptance semantics.

## Review Focus

- A seller or shopper for tenant A requests tenant B's product, cart, customer, order, settings or Bricqer connection: deny at the backend.
- A client supplies a tenant ID or a forged or unmapped hostname: resolve only a registered tenant.
- Bricqer times out, rejects stock or order acceptance, or delivers the same update twice: no duplicate orders, no payment capture.

## Already Implemented, Not Planned

| Source task | Evidence in this repository | Reason omitted |
| --- | --- | --- |
| Task 1: scaffold and PostgreSQL bootstrap | `apps/backend/scripts/setup-database.mjs`, `setup-database.test.mjs`, `db:setup` script | Implemented |
| Task 2: tenant ownership, seller auth | `apps/backend/src/modules/tenant/`, `tenant-isolation.unit.spec.ts` | Implemented; route-level matrix is W1 |
| Task 3: licensed catalog import | `apps/backend/src/modules/catalog/`, `import-catalog.unit.spec.ts`, `docs/catalog-data-acquisition.md` | Implemented |
| Task 4: host routing, discovery, checkout preparation | signed-host middleware, tenant-scoped product and cart routes (see `aidlc/spaces/default/codekb/avbricks-storefront/architecture.md`) | Implemented (unit coverage in `apps/backend/src/api/utils/__tests__/storefront-scope.unit.spec.ts`); its HTTP integration test is W1 |

## Work Items

### W1: Storefront scope and cross-tenant integration tests

- **Source:** plan Task 4 Step 1 and Task 6 Step 1; design acceptance criteria on tenant isolation.
- **Status:** ready (no Bricqer dependency).
- **Goal:** prove tenant isolation at the HTTP layer.
- **Files:** `apps/backend/integration-tests/http/storefront-scope.spec.ts`, `apps/backend/integration-tests/http/tenant-boundaries.spec.ts`.
- **Prerequisites:** an isolated PostgreSQL test database prepared with `npm run db:setup` from `apps/backend`.
- **Tests to add:** `resolvesMappedHost`, `rejectsUnknownOrMalformedHost`, `ignoresClientTenantOverride`, `rejectsCrossTenantCartLines`, `rejectsPaymentWhileProviderIsUnselected`, `deniesTenantAAccessToTenantBResources` (product, cart, customer, order, settings), and a check that seller actors cannot use Medusa Admin routes.
- **Verification:** `npm run test:integration:http -- --runTestsByPath integration-tests/http/storefront-scope.spec.ts integration-tests/http/tenant-boundaries.spec.ts` from `apps/backend` passes, and `npm run build` passes from `apps/storefront`.

### W2: Bricqer connector and order flow (deferred)

- **Source:** plan Task 5; design sections "Proposed architecture" and "Constraints and open dependencies".
- **Status:** deferred. Do not start until every prerequisite below is met.
- **Prerequisites:**
  1. Bricqer's written onboarding approval for the Custom Marketplaces API.
  2. Bricqer's complete written API contract: authentication, inventory snapshots and deltas, order creation and stock acceptance, reservation semantics, webhook signatures, idempotency guarantees, rate limits, retries, cancellation, and image and data rights.
  3. A chosen production credential-encryption and secret-management strategy.
- **Goal:** a tenant-scoped connector with durable sync cursors, idempotent event and order processing, retries and reconciliation.
- **Files:** `apps/backend/src/modules/bricqer/` (service, `connection`, `sync-state`, `order-link` models, unit tests), `apps/backend/src/api/webhooks/bricqer/route.ts`, `apps/backend/src/workflows/bricqer/sync-inventory.ts` and `submit-order.ts`, `apps/backend/src/subscribers/bricqer-inventory-update.ts`.
- **Rules:** copy request and response types from the approved contract, never infer them from public summaries. Persist event IDs and order idempotency keys before side effects. Complete Bricqer's stock-acceptance step before the payment flow can proceed. Payment capture stays disabled.
- **Tests (fixtures from the contract):** `appliesInventoryUpdateOnce`, `retriesOrderWithoutDuplicate`, `recoversAfterTimeout`, `handlesCancellationAndOutOfOrderUpdates`, `rejectsConnectionWithoutEncryptionKey`, `doesNotProceedAfterStockRejection`.
- **Verification:** `npm run test:unit -- --runTestsByPath src/modules/bricqer/__tests__/service.unit.spec.ts` from `apps/backend` passes.

### W3: Recovery verification and run documentation (partly deferred)

- **Source:** plan Task 6 Steps 2 to 4.
- **Status:** the payment-gating test and the documentation are ready; the recovery tests depend on W2.
- **Prerequisites:** W1 for the test database setup; W2 for the Bricqer contract-backed adapter.
- **Files:** `apps/backend/integration-tests/http/bricqer-recovery.spec.ts`, `README.md`.
- **Tests to add:** `doesNotEnablePaymentWithoutProvider` (ready), then `doesNotDuplicateOrderAfterWorkerRestart` plus acceptance, rejection, timeout and duplicate-notification cases (after W2).
- **Documentation:** local PostgreSQL and Redis setup, bootstrap, backend and storefront startup, catalog import, test commands, and the Bricqer and payment prerequisites. Replace the stale final status sentence of the README, which still says host routing and checkout preparation are future work.
- **Verification:** `npm run test:integration:http -- --runInBand` from `apps/backend` against an isolated database, and `npm run build` from `apps/storefront`, both pass.

## Open Decisions

Left open exactly as in the design; do not decide them during implementation: payment provider, hosting provider, production domain strategy and custom domains, tenant subscription and fees, tax treatment, shipping options.

## Sources

- `.superpowers/2026-12-01-multi-tenant-bricqer-storefront.md`
- `.superpowers/2026-12-01-multi-tenant-bricqer-storefront-design.md`
- `aidlc/spaces/default/codekb/avbricks-storefront/` reverse-engineering artifacts
