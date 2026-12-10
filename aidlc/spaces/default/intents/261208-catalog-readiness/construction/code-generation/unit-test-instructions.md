# Unit Test Instructions

## Framework and Runner

The backend uses Jest with `@swc/jest`. The existing unit-test script sets `TEST_TYPE=unit`, loads the backend test configuration, and runs tests serially. The project requires Node.js `>=22.23.4` and uses npm workspaces.

## Test Commands

Run from the repository root. Each command selects only the named catalog unit-test file:

```powershell
npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/catalog/__tests__/catalog-acquisition.unit.spec.ts
npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/catalog/__tests__/import-catalog.unit.spec.ts
```

The acquisition test file contains 8 focused cases for archive validation, safe staging, provenance, color URL construction, partial failures, retries, and the image-rights gate. The importer test command covers the existing import contract and rights checks. Build and Test remains responsible for broader project checks and any database-dependent migration/import validation.

## Test Data and Isolation

- Generate small ZIP fixtures in memory with `yazl`; do not use downloaded catalog archives in unit tests.
- Mock or locally serve HTTP responses so tests require no external network access.
- Use a unique temporary directory for each filesystem test and remove it in `finally` blocks.
- Assert failed downloads/extractions leave previously valid staged files unchanged.
- Do not connect to PostgreSQL or read `.env` files from these unit tests.

## Coverage Expectations

The active strategy is Minimal, with the express scope floor that existing tests remain green. Cover each acquisition requirement with a focused behavior test and include a happy path for each acquisition component. No project-wide line-coverage percentage is imposed by this scope; Build and Test checks the full applicable test suite.
