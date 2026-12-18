# Technology Stack

## Technologies Observed in the Current Scan

- **Language**: TypeScript and TSX in backend and storefront source.
- **Backend framework**: Medusa module, HTTP, service, workflow, and core-flow APIs are imported directly. Exact versions were not checked because package manifests are outside the approved snapshot paths.
- **Storefront framework**: Next.js/React-style server/client components and routing are present in scanned TSX source; exact versions were not checked.
- **Catalog inputs**: CSV plus JSON manifest parsed by application code; no CSV parsing dependency was identified in the inspected importer.
- **Persistence**: Medusa model definitions for catalog and mock-import state; the scanned code uses Medusa service APIs for Product, inventory, price, and link operations.
- **Cart integration**: Medusa JavaScript SDK calls are made from storefront server actions.

## Versions Retained from Prior CodeKB

These are preserved from the earlier CodeKB, not re-verified in this focused scan:

- npm 11.6.2, npm workspaces, Node engine `>=22.23.4`, and Turborepo `^2.0.14`.
- Medusa v2.23.1 and `pg` `^8.23.1`; Zod `4.6.7`; Jest `29.7.0` and `@swc/jest`.
- Next.js 16.3.8, React/React DOM 19.0.5, Medusa JS SDK/types 2.23.1, Tailwind CSS 3.x, and ESLint 9.
- PostgreSQL/Redis and payment library details recorded previously; none were version-checked in this scan.

Package manifests and lockfiles were outside the supplied snapshot, so versions and active package scripts should be rechecked before a later technical decision.

## Additional Prior Stack Notes Preserved

The previous CodeKB further recorded Medusa Admin SDK/dashboard/UI and React 19 dependencies, Tailwind/PostCSS and a Medusa UI preset, Radix/headless UI packages, InstantSearch, Stripe and Adyen clients, and ESLint Next Core Web Vitals/TypeScript rules. It noted a backend Jest configuration with Medusa test utilities, PostgreSQL migrations, and prior observations about Redis, storefront test declarations, TypeScript build-error suppression, README/runtime version mismatch, and missing coverage/CI evidence. These details were not checked against the current manifests.

## Tooling and Coverage Notes

- Source-level module/workflow interactions were inspected without running the application, tests, builds, or migrations.
- Test framework, lint configuration, coverage configuration, and CI commands were not verified in this scan.
- Previous CodeKB notes about `next.config.js`, Node version mismatch, and CI remain prior observations only.
