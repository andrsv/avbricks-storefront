<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-11T22:25:08Z — kept the import prototype deterministic: a fixed 20-item fixture, local catalog/color crosswalk, and role-specific recommendations without a live BrickLink client.
- 2026-12-11T23:03:07Z — treated same-item lots as separate tenant-scoped import records grouped by catalog part, color, condition, and unit price; source positions remain individually persisted while review and inventory consolidate the group.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-11T22:25:08Z — the PostgreSQL-backed HTTP integration test remains unverified because the local connection reports that role "AndersVik" does not exist; no database reset or credential change was attempted.
- 2026-12-11T23:03:07Z — the prescribed integration command was retried after adding atomic-batch and grouped-lot coverage; PostgreSQL setup again failed for missing role "AndersVik", followed by a null-container setup error. No database or credentials were changed.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-11T22:25:08Z — used Medusa core-flows for commerce mutations and compensating actions for batch failures, preserving framework side effects while allowing recovery.
- 2026-12-11T23:03:07Z — selected writes now use a Medusa transaction-manager boundary and propagate its context across commerce, link, and import-state services; this provides a real rollback boundary instead of relying on compensation.
- 2026-12-12T23:02:55Z — replaced cross-module transaction-manager propagation with a reverse-order compensation journal; import runs remain visible, prior values are restored or created records removed on failure, and compensation failure is surfaced as `rollback_failed`.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-11T22:25:08Z — rerun the HTTP integration test when a valid PostgreSQL test connection is available.
- 2026-12-11T23:03:07Z — rerun the database-backed integration suite with a valid test database role to verify cross-module transaction propagation and persisted grouped inventory in Medusa.
- 2026-12-12T23:02:55Z — the HTTP integration suite passed against its isolated test database using the local `postgres` role; the `medusa` role could not create the test database.
