# Technology Stack

## Runtime and Workspace

- **Language**: TypeScript and JavaScript
- **Package manager**: npm 11.6.2, npm workspaces; root engine requirement `node >=22.23.4`
- **Task orchestration**: Turborepo 2.x
- **Database**: PostgreSQL 15+ per README; Medusa owns persistence schema
- **Production background infrastructure**: Redis documented, but no custom catalog worker/job was found

## Backend

- **Framework**: Medusa v2.23.1 (`@medusajs/medusa`, `@medusajs/framework`, CLI)
- **Persistence client**: `pg` 8.x
- **Validation**: Zod 4.6.7
- **Testing**: Jest 29.7.0 with `@swc/jest`; Node built-in `node:test` for DB bootstrap
- **Admin/UI framework dependencies**: Medusa admin SDK/dashboard/UI and React 19 dependencies
- **Configuration**: `apps/backend/medusa-config.ts`, TypeScript Node16 module mode, custom module registration for tenant/catalog

## Storefront

- **Framework**: Next.js 16.3.8 with App Router
- **UI/runtime**: React and React DOM 19.0.5
- **Commerce client**: `@medusajs/js-sdk` 2.23.1; shared API types 2.23.1
- **Styling**: Tailwind CSS 3.x, PostCSS, Medusa UI preset, Radix/headless UI packages
- **Search/UI libraries**: InstantSearch 4.113.0 and React InstantSearch 7.x are declared; custom tenant search is also implemented through a same-origin API route
- **Payment packages**: Stripe and Adyen clients are declared, but payment submission paths are disabled
- **Linting**: ESLint 9 with Next Core Web Vitals/TypeScript rules
- **TypeScript**: 6.x; `next.config.js` sets `typescript.ignoreBuildErrors: true`

## Tooling and Coverage Notes

- Root ESLint config enables the Medusa recommended preset.
- Backend Jest config defines unit, module-integration and HTTP-integration patterns, with `integration-tests/setup.js`.
- No coverage threshold/configuration or CI workflow was found in the scanned source/configuration.
- Root README says Node.js 24 while root manifest allows Node.js 22.23.4 and above; documentation/runtime requirements should be reconciled.
- Exact resolved versions are governed by the checked-in `package-lock.json`; package declarations above are the direct manifest values where present.
