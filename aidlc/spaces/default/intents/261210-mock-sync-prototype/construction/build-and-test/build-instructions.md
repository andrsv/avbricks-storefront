# Build Instructions

## Prerequisites

- Node.js `>=22.23.4`
- npm `11.6.2`
- Dependencies installed from the repository root with the repository's npm lockfile.
- A configured local PostgreSQL test instance is required for the HTTP integration test. The Medusa test runner reads `DB_HOST`, `DB_PORT`, `DB_USERNAME`, and `DB_PASSWORD`; these must identify the local instance and a role allowed to create the isolated test database. Keep connection values in the local environment; do not print or commit them.

## Build

Run from the repository root:

```powershell
npm --prefix apps/backend run build
```

The Medusa build compiles backend and Admin frontend source and runs the backend lint step.

## Unit tests

Run the focused BrickLink import unit suites from the repository root:

```powershell
npm --prefix apps/backend run test:unit -- --runTestsByPath src/modules/mock-bricklink/__tests__/fixture.unit.spec.ts src/modules/mock-bricklink/__tests__/service.unit.spec.ts src/workflows/mock-bricklink-import/__tests__/workflow.unit.spec.ts src/api/admin/mock-bricklink/__tests__/route.unit.spec.ts src/admin/routes/mock-bricklink/__tests__/view-model.unit.spec.ts
```

The catalog-image revision adds three focused suites to the same run:

```powershell
npm --prefix apps/backend run test:unit -- --runTestsByPath src/modules/catalog/__tests__/extract-ldraw-images.unit.spec.ts src/api/storefront/products/__tests__/image-selection.unit.spec.ts src/modules/catalog/__tests__/import-catalog.unit.spec.ts
```

Confirm extractor usage without touching the downloaded archives:

```powershell
npm run catalog:extract-images --workspace=@dtc/backend -- --help
```

Do not run image extraction or catalog image import until current commercial-use, storage/redistribution, and attribution rights are verified and recorded in `catalog-downloads/image-rights.json`. The extractor and import commands can produce or publish image assets; the help command above does not.

## Database-backed integration test

With the test database configured and reachable, run:

```powershell
npm --prefix apps/backend run test:integration:http -- --runTestsByPath integration-tests/http/mock-bricklink-import.spec.ts
```

This suite verifies persisted role and import identity, repeat imports, grouped positions, selected updates, reset isolation, and transaction rollback. It creates its own test database through the Medusa test utilities. The app's `DATABASE_URL` alone does not populate the test runner's `DB_*` settings; configure those values from the local test connection, with a role that has `CREATEDB`. Do not point it at a production/shared database or reset/drop a user database to make it run.

## Verification

- Confirm the build exits successfully.
- Confirm the eight focused unit suites pass (the five Mock BrickLink suites and three catalog-image suites).
- Confirm the HTTP integration suite initializes its isolated PostgreSQL database and all six tests pass. A database-role or connection setup failure means the persistence and rollback assertions remain unverified.

## Troubleshooting

- If the build or unit runner cannot resolve dependencies, install with the existing root npm lockfile; do not add another package manager or lockfile.
- If PostgreSQL refuses test database creation with `permission denied to create database`, use a dedicated local test role with `CREATEDB` or ask the local PostgreSQL administrator to provision one; then populate the test runner's `DB_*` settings and rerun. Do not grant privileges on a shared/production server or expose credentials in logs.

## Inputs

- `construction/code-generation/code-generation-plan.md`
- `construction/code-generation/unit-test-instructions.md`
- `construction/code-generation/code-summary.md`
