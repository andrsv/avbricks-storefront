# Unit Test Instructions

## Framework

Node's built-in test runner (`node:test`); Node 22.22+ is already required by the project. No dependency or configuration is added.

## Run this stage's tests

```powershell
node --test docs/plans/plan-structure.test.mjs
```

## Existing suite (must remain green)

```powershell
npm --prefix apps/backend run test:unit
```

## Checks (Minimal strategy, one per requirement area)

1. Every work item has Source, Prerequisites and Verification lines (NFR1, NFR2).
2. The Bricqer work item lists written onboarding approval, the API contract and the credential-encryption strategy as prerequisites (FR4.1).
3. Payment capture is stated as disabled (FR4.2).
4. The document does not name `avbricks-vue3\storefront` as a destination (FR6).
5. The omitted-task table covers source Tasks 1 to 4 and no secret-looking values appear (FR3, NFR3).

## Coverage targets

No line-coverage floor applies: the express scope adds none, and the plan document has no executable source.

## Mocking and test data

None. The test reads the Markdown file from disk.
