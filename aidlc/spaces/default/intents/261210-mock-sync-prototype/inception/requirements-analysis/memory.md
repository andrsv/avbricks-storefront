<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
- 2026-12-11T20:27:19Z — The confirmed import choices preserve the intent's mock-only, review-before-creation boundary while requiring repeat imports to be idempotent and batch creation to be atomic. Detailed ownership of fields remains unresolved, so the requirements must limit confirmed ownership claims to the current demo flow.
- 2026-12-11T20:55:23Z — The revision adds a role-aware difference review, selectable local updates, a disabled remote-update path, reusable demo setup/reset, and a 20-item fixture with 19 matchable records plus one fake. This refines the original 20-Product target to 19 eligible Products; the consolidated summary will make this change explicit for confirmation.
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
