## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `./` repository layout and root workspace configuration (`package.json`, `turbo.json`, `.gitignore`, `README.md`, `eslint.config.ts`)
  - tenant module models/service/authentication, catalog module models/service/importer, Medusa API middleware and tenant utility modules
  - tenant provisioning/invitation routes, tenant storefront/product/image routes, all three tenant workflows, tenant-product link and product search index
  - catalog import entry point and region store-policy defaults
  - `apps/backend/medusa-config.ts`, both app manifests, backend Jest and TypeScript configuration, storefront Next.js/ESLint/TypeScript configuration
  - `apps/storefront/src/middleware.ts`, tenant forwarding and signed-host helpers, product data access, cookie/auth headers, catalog image proxy, UCP core operations and MCP adapter
  - storefront search/image routes and representative cart add/resume, product, checkout-preparation and UCP REST routes
  - focused tenant, catalog-import, storefront-scope, tenant-product, tenant-context, image-proxy and search-client tests (read only; not run)
  - `docs/catalog-data-acquisition.md`, root project instructions outside the AI-DLC-owned marked section
- **Skimmed only**:
  - `apps/storefront/src/modules/` standard Medusa storefront feature components and their grouped account, cart, checkout, product, order, layout and search responsibilities
  - remaining country-code App Router pages, UCP leaf route wrappers and static assets
  - backend search helper files, full seed data, package-level starter documentation and routine framework scaffolding
- **Left out**:
  - `.aidlc/`, `aidlc/`, AI-DLC-owned marked sections in root integration files, and AI-DLC-owned `.github/agents/`, `.github/hooks/`, `.github/skills/`
  - `.superpowers/` generated runner skills
  - `.git/`, `.idea/`, `.vscode/`, `.turbo/`
  - `node_modules/`, `apps/backend/node_modules/`, `apps/storefront/node_modules/`
  - `apps/backend/.medusa/`, `apps/storefront/.next/`, build output, coverage and generated TypeScript build metadata
  - ignored environment files such as `apps/backend/.env`, `apps/backend/.env.local`, and `apps/storefront/.env.local`; their contents were not opened

### Packages Found
- `@dtc/backend` — Medusa commerce backend — TypeScript — tenant/seller foundation, catalog provenance import, tenant-scoped commerce APIs and Medusa configuration.
- `@dtc/storefront` — Next.js storefront — TypeScript/React — country-aware catalog browsing, cart preparation, product pages and UCP interfaces.
- Root workspace — Turborepo orchestration — JavaScript/TypeScript — npm workspaces for `apps/**`.

### Build System
- **Type**: npm workspaces with Turborepo; Medusa CLI backend and Next.js storefront.
- **Config Files**: `package.json`, `package-lock.json` (not inspected), `turbo.json`, `apps/backend/package.json`, `apps/backend/medusa-config.ts`, `apps/backend/tsconfig.json`, `apps/backend/jest.config.js`, `apps/storefront/package.json`, `apps/storefront/next.config.js`, `apps/storefront/tsconfig.json`, `apps/storefront/eslint.config.mjs`, `eslint.config.ts`.
- **Build Dependencies**: root Turbo tasks fan out to workspace apps; backend uses Medusa 2.23.1 and custom modules; storefront uses Next.js 16 and `@medusajs/js-sdk` to call the backend. Both connect to the same configured Medusa API and PostgreSQL-backed commerce state.

### APIs Discovered
- REST — Medusa file routes in `apps/backend/src/api/` — tenant creation and invitation (`POST /admin/tenants`, `POST /admin/tenants/:id/invitations`), seller invitation acceptance (`POST /seller/invitations/accept`), tenant lookup and catalog (`GET /storefront/tenant`, `GET /storefront/products`, `GET /storefront/catalog-images/:id`); scaffold `GET /admin/custom` and `GET /store/custom` return success without domain data.
- REST — Medusa built-in routes — seller email/password registration uses `/auth/seller/seller-emailpass/register`; middleware scopes `/store/*`, `/storefront/*`, `/seller/*`, tenant-stamps and validates carts, blocks global product lookup, and rejects payment-session/completion requests.
- REST — Next.js App Router — same-origin product search, image proxy, cart add/resume, payment-return-disabled response, product Markdown, and UCP v1 catalog/cart/checkout-session operations.
- MCP — Next.js UCP MCP endpoint — `POST /ucp/mcp` and `POST /ucp/v1` accept stateless JSON-RPC tool calls; `GET /ucp/v1` advertises operations; `GET /.well-known/ucp` publishes protocol metadata.
- UCP capabilities — catalog search/lookup, cart create/read/replace/cancel, checkout-session create/read/update/complete/cancel, and `/buy/{items}` cart permalinks. Checkout preparation does not take payment or place an order.
- Authentication/tenant contract — admin tenant provisioning requires Medusa user auth; seller routes use seller auth plus an active tenant membership; storefront backend requests require HMAC-signed host headers. Invitation acceptance returns a one-time token for out-of-band delivery; no email sender was found.

### Frameworks & Libraries
- Node.js — `>=22.23.4` per package manifests; README asks for Node 24.
- TypeScript — `6.0.3` in both apps; React storefront components use React 19.
- Medusa — `2.23.1` backend framework, core commerce modules and JS SDK; custom Admin UI dependencies include `@medusajs/ui` `4.3.0`.
- Next.js — `16.3.8`; App Router, server-side data access and middleware.
- Turborepo — `2.0.14`; npm `11.6.2` declared at root and app manifests.
- PostgreSQL — required by README/config; README specifies version 15 or newer. Redis is required for production background workers.
- Jest — `29.7.0` backend tests using `@swc/jest`; Tailwind CSS `3.x`, ESLint 9, Prettier 3 at root / 2 in storefront, Zod 4, and `pg` are also configured.
- Adyen and Stripe storefront packages are present, but project code explicitly disables live payment behavior pending a provider decision.

### Test Coverage
- **Test Directories**: backend `src/**/__tests__/` (tenant, catalog and API utility tests); backend `scripts/setup-database.test.mjs`; storefront `src/lib/__tests__/`.
- **Test Frameworks**: Jest 29 with SWC for backend unit/integration scripts; storefront unit-test files exist but the storefront package has no test script or declared test runner.
- **Coverage Config**: no coverage threshold/configuration found. Backend declares `test:unit`, `test:integration:modules` and `test:integration:http`; no HTTP integration spec files were found in the integration-tests tree.
- Tests/builds/programs were not run as instructed.

### Code Quality Indicators
- **Linting**: root Medusa ESLint recommended config (`eslint.config.ts`); storefront Next.js Core Web Vitals and TypeScript flat config (`apps/storefront/eslint.config.mjs`).
- **CI/CD**: no human-authored CI workflow files found under `.github/workflows/`; `.github` contains AI-DLC-owned agent, hook and skill content excluded from the scan.
- **Documentation**: root `README.md` documents setup, tenant provisioning, catalog provenance and commands; `docs/catalog-data-acquisition.md` documents license-evidence controls. The README's closing status note says host routing and checkout preparation remain future tasks, while current source includes both.
- **Code indicators**: tenant host normalization, signed host forwarding, membership checks, invitation hashing and transactional acceptance are explicit. Catalog imports validate CSV/manifest fields, retain source hashes and report rejected/unmatched rows. Several tests exercise these boundaries.

### Technical Debt Signals
- `apps/storefront/next.config.js` sets `typescript.ignoreBuildErrors: true`, allowing Next builds to proceed despite type errors.
- Root README's future-work statement is stale relative to implemented host routing and checkout-preparation code (`apps/storefront/src/middleware.ts`, `apps/storefront/src/app/[countryCode]/(checkout)/checkout/page.tsx`).
- Payment provider and Bricqer connector/live inventory integration remain explicitly unselected/unimplemented; checkout, payment completion and payment-return paths are intentionally disabled or escalation-only.
- TODOs remain in product search indexing (`apps/backend/src/search/product.ts`, including price/event refresh gaps) and standard storefront UI (inventory display, password/email updates and notification UI).
- One `@ts-ignore` occurs in `apps/backend/src/modules/tenant/auth/seller-emailpass.ts`; additional targeted suppressions occur in storefront code.
- The root React dependency version differs from the storefront's pinned React version; root README's Node 24 recommendation is newer than the manifests' lower engine bound.
- Root `test` delegates to Turbo, but app-specific tests are exposed under backend `test:unit` and storefront has no test script; keep explicit test commands visible to avoid implying the root task covers these suites.

## Handoff Summary
- **Intent-relevant finding**: the active intent is to convert only relevant storefront plans into this project, but the sibling repository was not scanned. In this repository, `README.md:94` describes tenant storefront host routing and checkout preparation as future work; current source already includes HMAC-validated host routing (`apps/storefront/src/middleware.ts`), tenant catalog APIs (`apps/backend/src/api/storefront/products/route.ts`) and a checkout-preparation page. Reconcile plan scope against this existing baseline before carrying forward tasks.
- **Risks / follow-up**: preserve the explicit boundary that Bricqer remains authoritative for live inventory, prices, reservations and fulfillment, while integration and live payment are gated on external decisions (`README.md:3`). Checkout is not production-ready: backend payment operations are blocked, and no Bricqer connector or live inventory sync was found. Update the stale README status note when project plans are reconciled.
