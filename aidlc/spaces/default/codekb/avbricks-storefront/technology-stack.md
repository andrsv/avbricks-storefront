# Technology Stack

## Runtime and Workspace

- **Language**: TypeScript and JavaScript
- **Package manager**: npm 11.6.2, npm workspaces; root engine requirement `node >=22.23.4`
- **Task orchestration**: Turborepo `^2.0.14`
- **Database**: PostgreSQL via Medusa configuration (`DATABASE_URL`) and the `pg` driver. PostgreSQL 15+ was recorded from the prior README scan; version requirement was not re-verified in this focused run.
- **Production background infrastructure**: Redis was documented in the prior scan, but no custom catalog worker/job was found.

## Backend

- **Framework**: Medusa v2.23.1 (`@medusajs/medusa`, `@medusajs/framework`, CLI)
- **Persistence client**: `pg` `^8.23.1`
- **Validation**: Zod `4.6.7`
- **Testing**: Jest `29.7.0` with `@swc/jest`; Medusa test utilities `2.23.1`
- **Admin/UI framework dependencies**: Medusa admin SDK/dashboard/UI and React 19 dependencies
- **Configuration**: `apps/backend/medusa-config.ts` loads environment values, configures `DATABASE_URL`, and registers auth, tenant and catalog modules
- **Catalog schema**: Medusa model definitions and timestamped MikroORM migration classes; SQL uses PostgreSQL `timestamptz`, partial indexes and table constraints.
- **CLI use**: Medusa `exec` scripts implement catalog import, tenant development setup and generic Product seeding; no BrickLink connector dependency is declared.

## Storefront

Technology details below are retained from the prior broader scan and were not re-verified in this focused run:

- **Framework**: Next.js 16.3.8 with App Router
- **UI/runtime**: React and React DOM 19.0.5
- **Commerce client**: `@medusajs/js-sdk` 2.23.1; shared API types 2.23.1
- **Styling**: Tailwind CSS 3.x, PostCSS, Medusa UI preset, Radix/headless UI packages
- **Search/UI libraries**: InstantSearch 4.113.0 and React InstantSearch 7.x are declared; custom tenant search is also implemented through a same-origin API route
- **Payment packages**: Stripe and Adyen clients are declared, but payment submission paths are disabled
- **Linting**: ESLint 9 with Next Core Web Vitals/TypeScript rules
- **TypeScript**: 6.x; prior scan noted `next.config.js` sets `typescript.ignoreBuildErrors: true`

## Tooling and Coverage Notes

- Backend package scripts declare Medusa build/develop/start/lint, database setup, catalog import and Jest test commands.
- Root package declares Turbo build/dev/start/lint/test and workspace-specific backend/storefront development commands.
- No coverage threshold/configuration or CI workflow was identified in the prior scan. The current focused paths do not include CI configuration.
- Prior scan noted a mismatch between README's Node.js 24 requirement and root manifest's `>=22.23.4`; this was not re-verified here.
- Exact resolved versions are governed by the checked-in `package-lock.json`; package declarations above are the direct manifest values where present.
