# Dependencies

## Workspace Dependencies

- Root npm workspace includes `apps/backend` and `apps/storefront`; Turborepo orchestrates app scripts.
- `@dtc/backend` uses Medusa 2.23.1 packages and exposes custom tenant/catalog modules through `medusa-config.ts`.
- `@dtc/storefront` consumes the Medusa backend using `@medusajs/js-sdk` and Medusa shared types.
- Backend and storefront rely on PostgreSQL-backed Medusa resources; production backend worker operations require Redis.

## Principal External Runtime Dependencies

- Backend: `@medusajs/framework`, `@medusajs/medusa`, `@medusajs/cli`, Medusa auth/admin/dashboard packages, `pg`, `zod`, React Router, React Query.
- Storefront: Next.js, React, `@medusajs/js-sdk`, `@medusajs/types`, Medusa UI/icons, Tailwind CSS, Headless UI/Radix, InstantSearch, Adyen/Stripe client libraries.
- Test/tooling: Jest and SWC in backend, ESLint/Medusa plugin, Prettier, Turbo and TypeScript.
- Package-lock dependency graph was not inspected; this inventory reflects direct application manifests, not the full transitive tree.

## Internal Dependency Graph

```text
root workspace
├── @dtc/backend
│   ├── Medusa API/workflows ──> tenant module ──> PostgreSQL
│   │                         ├─> catalog module ──> PostgreSQL
│   │                         └─> Medusa commerce modules ──> PostgreSQL
│   ├── tenant-product link ──> Medusa product module
│   └── catalog import CLI ──> importer/service ──> catalog records
└── @dtc/storefront
    ├── App Router/UI ──> lib/data + Medusa JS SDK ──> backend
    ├── tenant-context helper ──> signed host headers ──> backend
    ├── image proxy ──> tenant-scoped backend image endpoint
    └── UCP REST/MCP ──> UCP operations ──> lib/data/SDK
```

## Notable Operational Dependencies

- Required backend configuration includes `DATABASE_URL`, CORS settings, JWT/cookie secrets, `TENANT_PLATFORM_DOMAIN`, and `TENANT_CONTEXT_SIGNING_SECRET`; the signing secret must be at least 32 characters.
- Storefront requires `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, backend URL and the matching tenant signing secret. The Next config checks required values at startup/build time.
- Catalog image import depends on verified manifests and files inside `CATALOG_IMAGE_STORAGE_DIR`.
- No Bricqer client/SDK, payment-provider server integration, or custom Redis job code was found.
