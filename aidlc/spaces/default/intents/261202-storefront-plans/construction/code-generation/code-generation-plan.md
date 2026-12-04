# Code Generation Plan: Converted storefront plan

## Summary

- Builds: the Superpowers multi-tenant Bricqer storefront plan, converted to an AI-DLC plan covering only outstanding work
- Touches: `docs/plans/` (new plan document and its structure test); no application code
- Tests: 1 node:test file with 5 documentation-structure checks

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```

## Scope Decisions

Source files: `.superpowers/2026-12-01-multi-tenant-bricqer-storefront.md` (plan) and `.superpowers/2026-12-01-multi-tenant-bricqer-storefront-design.md` (spec). Outstanding work is derived from the source ledger `.superpowers/sdd/.../progress.md` and the reverse-engineering artifacts.

| Source task | Status in this repository | Converted plan treatment |
| --- | --- | --- |
| Task 1: scaffold and PostgreSQL bootstrap | Implemented (setup script and tests exist) | Omitted (FR3) |
| Task 2: tenant ownership, seller auth | Implemented (tenant module, seller auth, unit tests) | Omitted; only the Task 6 route-level matrix remains |
| Task 3: licensed catalog import | Implemented (catalog module, importer, `docs/catalog-data-acquisition.md`) | Omitted |
| Task 4: host routing, discovery, checkout preparation | Implemented per reverse engineering | Omitted; its `storefront-scope.spec.ts` integration test is not present and is carried as a gap |
| Task 5: Bricqer integration | Not started; blocked on contract | Included as deferred (FR4) |
| Task 6: isolation and recovery verification | Not present (no `integration-tests/http/` specs) | Included (partly deferred) |

## Steps

- [ ] Step 1: Create `docs/plans/` and the plan document `docs/plans/2026-12-01-multi-tenant-bricqer-storefront.md` skeleton: title, goal, architecture summary, global constraints and review focus carried over from the source, with the destination path corrected to this repository (FR1, FR1.1, FR5, FR6).
- [ ] Step 2: Verify the existing test runner: `node --test` runs under Node 22 with no extra dependency; this is the unit-scoped command recorded in `unit-test-instructions.md`.
- [ ] Step 3: Write the "Already implemented, not planned" section listing each omitted source task with a one-line reason and the evidence path (FR3, FR3.1, FR3.2).
- [ ] Step 4: Write work item W1, "Storefront scope integration tests" (source Task 4 Step 1, Task 6 Step 1): tenant-host and cart-scope tests in `apps/backend/integration-tests/http/storefront-scope.spec.ts`, plus the cross-tenant API matrix in `tenant-boundaries.spec.ts`. Include goal, affected paths, prerequisites (isolated PostgreSQL test database) and verification (FR2.2, NFR1, NFR2).
- [ ] Step 5: Write deferred work item W2, "Bricqer connector and order flow" (source Task 5): its files, interfaces and the six contract-backed tests. Put the prerequisites first: written Bricqer onboarding approval, the complete API contract, the production credential-encryption strategy. State that payment capture stays disabled (FR4, FR4.1, FR4.2).
- [ ] Step 6: Write deferred work item W3, "Recovery verification and run documentation" (source Task 6 Steps 2 to 4): `bricqer-recovery.spec.ts`, `doesNotEnablePaymentWithoutProvider`, README run and test commands. Mark it as depending on W2 except for the payment-gating test (FR2.2, FR4).
- [ ] Step 7: Add the "Open decisions" section: payment provider, hosting, production and custom domains, tax, shipping, tenant fees, left open exactly as in the spec; and the "Corrections to carry" note about the stale README status sentence (FR5, FR6).
- [ ] Step 8: Write `docs/plans/plan-structure.test.mjs` with checks: every work item has Source, Prerequisites and Verification lines; the Bricqer item lists the contract, onboarding and encryption prerequisites; the document names no `avbricks-vue3\storefront` destination; no secret-looking values; the omitted-task table covers source Tasks 1 to 4 (NFR1, NFR2, NFR3).
- [ ] Step 9: Run the structure test and confirm it passes; run the existing backend unit tests command to confirm the suite stays green.
- [ ] Step 10: Documentation and traceability: write `code-summary.md` and `traceability.json` mapping FR1 to FR6 and NFR1 to NFR4 to the steps above.

## Requirement Traceability

| Requirement | Steps |
| --- | --- |
| FR1, FR1.1, FR1.2 | 1, 3 |
| FR2, FR2.1, FR2.2 | 1, 4, 6 |
| FR3, FR3.1, FR3.2 | 3 |
| FR4, FR4.1, FR4.2 | 5, 6 |
| FR5 | 1, 7 |
| FR6 | 1, 7 |
| NFR1 | 4, 8 |
| NFR2 | 4, 8 |
| NFR3 | 8 |
| NFR4 | 1 to 7 |

## Assumptions

- The plan directory is `docs/plans/`, which does not exist yet and is created by Step 1.
