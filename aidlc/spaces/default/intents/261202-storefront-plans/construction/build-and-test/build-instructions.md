# Build Instructions

## Scope

This work adds only documentation (`docs/plans/`) and a Node test. No application source changed, so there is nothing new to compile or bundle.

## Dependencies

- Node 22.22+ (already required by the project).
- Backend dependencies installed: `npm install` at the repo root (package manager: npm, `package-lock.json`).

## Environment

No environment variables or services are needed for this work's tests. The existing backend unit tests need none either.

## Build commands

None for this change. The existing backend build, if wanted: `npm --prefix apps/backend run build`.

## Build verification

```powershell
node --test docs/plans/plan-structure.test.mjs
npm --prefix apps/backend run test:unit
```

## Troubleshooting

- `node --test` finds no tests: run from the repo root and pass the file path.
- Jest ESM errors: use the npm script, which sets `NODE_OPTIONS=--experimental-vm-modules`.
