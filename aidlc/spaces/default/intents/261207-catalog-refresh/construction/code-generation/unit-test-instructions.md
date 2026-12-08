# Unit Test Instructions

## Framework

The backend uses Jest with `TEST_TYPE=unit`, `--runInBand`, and Node's experimental VM modules. The existing catalog importer test was verified from the repository root with this runner: 1 suite and 6 tests passed.

## Run focused unit tests

Run from the repository root:

```powershell
npm --prefix apps/backend run test:unit -- --runTestsByPath src/modules/catalog/__tests__/import-catalog.unit.spec.ts src/modules/catalog/__tests__/catalog-import-review.unit.spec.ts src/api/admin/catalog-exceptions/__tests__/route.unit.spec.ts src/admin/routes/catalog-exceptions/__tests__/view-model.unit.spec.ts
```

The code-generation plan targets 9 unit checks across those files. The existing importer suite is extended; new review, route, and view-model tests are added.

## Run transaction integration test

This focused module integration test requires the project's local PostgreSQL test database:

```powershell
npm --prefix apps/backend run test:integration:modules -- --runTestsByPath src/modules/catalog/__tests__/catalog-import-transaction.integration.spec.ts
```

## Existing suite

```powershell
npm --prefix apps/backend run test:unit
```

## Build and lint

```powershell
npm --prefix apps/backend run build
npm --prefix apps/backend run lint
```

## Data and environment

- Use the existing Jest setup and test fixtures; do not add dependencies.
- Module integration tests require a reachable PostgreSQL test database.
- No source catalog or image downloads are needed for tests. Use synthetic CSV/manifest fixtures.
- Do not put credentials in fixtures or documentation.

## Coverage

No line-coverage floor applies to the express scope. The requirements are covered by focused tests and the existing suite must remain green.
