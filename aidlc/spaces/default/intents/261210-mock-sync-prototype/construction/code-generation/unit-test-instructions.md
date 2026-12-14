# Unit Test Instructions

## Runner and configuration

- Backend test runner: Jest with `@swc/jest`, configured by `apps/backend/jest.config.js`.
- The existing Jest configuration recognizes `.unit.spec.ts` tests under `apps/backend/src/**/__tests__/`.
- The change is brownfield; do not add a test dependency or modify Jest configuration unless the exact scoped command below fails for a demonstrated reason.

## Runner readiness

Run this targeted readiness check from the workspace root before the first test step. It verifies Jest can resolve the scoped test paths before those files have been created without trying to execute nonexistent files; `--listTests` is only for this readiness check.

```powershell
npm --prefix apps/backend run test:unit -- --runTestsByPath src/modules/mock-bricklink/__tests__/fixture.unit.spec.ts src/modules/mock-bricklink/__tests__/service.unit.spec.ts src/workflows/mock-bricklink-import/__tests__/workflow.unit.spec.ts src/api/admin/mock-bricklink/__tests__/route.unit.spec.ts src/admin/routes/mock-bricklink/__tests__/view-model.unit.spec.ts --listTests
```

## Unit test files and command

Create these test files and keep them limited to the POC import:

- `apps/backend/src/modules/mock-bricklink/__tests__/fixture.unit.spec.ts`: fixture shape and count, stable IDs, 19 catalog matches, and the disabled fake item.
- `apps/backend/src/modules/mock-bricklink/__tests__/service.unit.spec.ts`: role default/values, tenant-scoped inventory identity, saved selection, catalog mapping, lot-group ownership, per-lot position, import-run status/progress, and reset ownership.
- `apps/backend/src/workflows/mock-bricklink-import/__tests__/workflow.unit.spec.ts`: local-only import, role recommendations, selected-only updates, repeat upsert, compensation restoring created/updated state after a mid-batch failure, rollback-failure reporting, tenant-safe group reuse, and no outbound calls.
- `apps/backend/src/api/admin/mock-bricklink/__tests__/route.unit.spec.ts`: authenticated operator access, buyer denial without writes, remote-update rejection, run-status visibility, and reset isolation.
- `apps/backend/src/admin/routes/mock-bricklink/__tests__/view-model.unit.spec.ts`: difference rows, selection eligibility, disabled reasons, role recommendations, same-item lots consolidated with summed quantity and distinct positions, and import-run status/progress display.

Run the unit tests from the workspace root:

```powershell
npm --prefix apps/backend run test:unit -- --runTestsByPath src/modules/mock-bricklink/__tests__/fixture.unit.spec.ts src/modules/mock-bricklink/__tests__/service.unit.spec.ts src/workflows/mock-bricklink-import/__tests__/workflow.unit.spec.ts src/api/admin/mock-bricklink/__tests__/route.unit.spec.ts src/admin/routes/mock-bricklink/__tests__/view-model.unit.spec.ts
```

The existing focused suite currently has 29 passing cases. Add focused regressions for visible run status, a failure after at least one successful write restoring prior commerce state, rollback-failure reporting, unowned Product collision, reset ownership, persisted lot positions/group identity, and grouped display with summed quantity. Keep at least one successful path per component and at least one requirement-driven test for each FR/NFR. The POC scope adds no coverage percentage floor; preserve the repository's existing thresholds and keep the existing suite green.

## Integration test

Use `apps/backend/integration-tests/http/mock-bricklink-import.spec.ts` and the repository's Medusa integration test utilities to prove successful repeat and reset behavior; a successful attempt is recorded as completed; and an injected failure after an earlier commerce write runs compensations, restores the pre-import Product/listing/inventory/review state, and leaves a visible failed run record. Also create two source inventory records for the same tenant/catalog item with different positions, verifying one group/listing, summed quantity, both positions, and no cross-tenant Product reuse. If a compensation fails, the run must remain visibly marked `rollback_failed` with the error surfaced.

Run the focused integration test from the workspace root:

```powershell
npm --prefix apps/backend run test:integration:http -- --runTestsByPath integration-tests/http/mock-bricklink-import.spec.ts
```

This test requires the backend's documented PostgreSQL test database configuration. Do not reset or drop a database to make it run.

## Test data and mocking

- Use the fixed in-code fixture; do not call BrickLink or any external service.
- Use `jest.fn()` for route dependencies and injected workflow failures. Stub outbound `fetch` so any attempted network request fails the test.
- Unit tests should use stable in-memory catalog parts, colors, tenant identities, and Product/variant/inventory responses. Do not depend on a developer's local catalog contents.
- The database-backed test should create only its own records through the Medusa test utilities and clean them through test teardown; it must not alter unrelated persistent store data.
- For price assertions, use the configured demo-store default currency and preserve the fixture's fixed-point value at the API boundary.
