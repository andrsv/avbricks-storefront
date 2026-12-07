# Test Results

## Build

Not applicable: documentation and a Node test only. Status: success (nothing to build).

## Commands run

| Command | Exit | Total | Passed | Failed | Skipped |
| --- | --- | --- | --- | --- | --- |
| `node --test docs/plans/plan-structure.test.mjs` | 0 | 5 | 5 | 0 | 0 |
| `npm --prefix apps/backend run test:unit` | 0 | 21 | 21 | 0 | 0 |

The Jest run reported 4 suites passed. Jest printed a "Force exiting" notice, which comes from the existing `--forceExit` flag and is not a failure.

## Coverage

No line-coverage floor applies: the express scope adds none and the work has no executable source.

## Failures

None.
