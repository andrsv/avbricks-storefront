# Technology Stack

## Runtime and Workspace

- Node.js: package engine `>=22.23.4`; root README asks for Node 24.
- npm: `11.6.2`; npm workspaces target `apps/**`.
- Turborepo: `2.0.14` for root task orchestration.
- TypeScript: `6.0.3` in backend and storefront.

## Backend

- Medusa framework, CLI, core and primary commerce packages: `2.23.1`.
- Node/Express-style Medusa file API and workflow SDK.
- PostgreSQL via `pg` (`^8.23.1` backend); database version documented as PostgreSQL 15+.
- Zod `4.6.7`; seller auth uses Node `crypto` primitives.
- Jest `29.7.0`, `@swc/jest`, Medusa test utilities `2.23.1`.
- ESLint 9 with `@medusajs/eslint-plugin` `2.23.1`.

## Storefront

- Next.js `16.3.8`, React and React DOM `19.0.5` in the storefront manifest.
- Medusa JS SDK, types and UI preset `2.23.1`; Adyen Web `^6.46.0`, Stripe React SDK `^5.3.0`.
- Tailwind CSS `^3.0.23`, PostCSS, Radix UI, Headless UI, React InstantSearch and InstantSearch.js.
- ESLint Next Core Web Vitals/TypeScript configs; Prettier `^2.8.8`.

## Root Tooling

- Root React and React DOM dev dependencies are `^19.3.1`, not the same pins as the storefront app.
- Root ESLint `^9.39.4`, Prettier `^3.2.5`, Ajv `^8.13.0`.
- Turbo task graph defines build/dev/start/lint/test/seed tasks; no human-authored CI workflow was found.

## External Services and Configuration

- PostgreSQL is required for persistent application/commerce state.
- Redis is documented for production workers.
- Rebrickable official downloads are the operator-supplied catalog source; rights and attribution must be verified by the operator.
- Bricqer, live inventory, price/reservation sync, fulfillment integration and production payment provider are not implemented/selected in this repository.
- Catalog images use a configured local storage directory; S3-related host configuration is recognized by the Next image config, but the storefront currently sets image optimization off.
