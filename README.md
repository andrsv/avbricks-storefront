# Avbricks Storefront

A standalone Medusa v2 and Next.js monorepo for a multi-tenant loose-parts storefront. PostgreSQL stores application-owned state. Bricqer remains authoritative for live inventory, prices, reservations, and fulfillment; the connector and live payment flow are gated on Bricqer's written marketplace contract and a separate payment-provider decision.

## Requirements

- Node.js 24
- PostgreSQL 15 or newer
- npm 11 (the version declared by the root package)
- Redis for production background workers

## Local setup

From the project root, install the workspace dependencies:

```powershell
npm install
```

Create the backend environment file and replace every placeholder with local values:

```powershell
Copy-Item apps\backend\.env.example apps\backend\.env
```

The PostgreSQL role in `DATABASE_ADMIN_URL` must be allowed to create databases. `DATABASE_NAME` must exactly match the database component in `DATABASE_URL`. The `.env` file is ignored by Git; do not commit real credentials.

Create the application database, then apply Medusa-managed migrations:

```powershell
npm run db:setup --workspace=@dtc/backend
```

The bootstrap checks PostgreSQL for the named database, creates it if missing, closes the admin connection, and then runs Medusa's local `db:migrate` command. It stops before migrations if database creation fails and propagates migration failures.

Create the default development tenant after the database is migrated:

```powershell
npm run tenant:dev --workspace=@dtc/backend
```

This command is idempotent and uses `TENANT_PLATFORM_DOMAIN` from the backend environment. In development, `http://localhost:8000` redirects to the default tenant at `http://shop.localhost:8000`; use the tenant-specific host when accessing the storefront directly.

Run the backend and storefront in separate terminals:

```powershell
npm run backend:dev
npm run storefront:dev
```

The backend runs at `http://localhost:9000` and the storefront at `http://localhost:8000`. Configure the storefront's `apps/storefront/.env.local` from its template and set the publishable Medusa key after creating it in the backend.

## Tenant and seller setup

Set `TENANT_PLATFORM_DOMAIN` to the base domain used for store subdomains. The example uses `localhost`; a local tenant can use a host such as `alpha.localhost`.

A platform administrator provisions a tenant with `POST /admin/tenants` using `{ "name": "Alpha", "slug": "alpha", "domain": "alpha.localhost" }`, then issues an invitation with `POST /admin/tenants/{tenant_id}/invitations`. The invitation response includes a one-time token for out-of-band delivery; this foundation does not send invitation email.

The invited seller registers through `POST /auth/seller/seller-emailpass/register` with the invited email and a password of at least 12 characters. They then accept the invitation by posting its ID and token to `POST /seller/invitations/accept` on the tenant's host, using the registration bearer token. Seller requests use a separate actor/provider from Medusa Admin and are denied unless the authenticated identity has an active membership in the host-resolved tenant.

## Catalog metadata and image import

The backend imports operator-downloaded Rebrickable part, color, and category CSVs. Follow [`docs/catalog-data-acquisition.md`](docs/catalog-data-acquisition.md) to verify source terms, prepare the required provenance manifest, and review rejected or unmatched rows before using the catalog. Image imports are optional and require verified commercial rights for every asset; the importer rejects assets unless that permission and attribution are explicitly recorded.

Set `CATALOG_IMAGE_STORAGE_DIR` to the root containing approved image files, then run:

```powershell
npm run catalog:import --workspace=@dtc/backend -- --source-dir .\catalog-downloads
```

The command expects `parts.csv`, `colors.csv`, `part_categories.csv`, and `catalog-manifest.json` in the source directory. Add `images.csv` only for assets whose current commercial-use terms have been checked and whose files are already in the configured image directory.

## Tests and builds

Run the PostgreSQL bootstrap tests without a live database:

```powershell
cd apps\backend
node --test scripts\setup-database.test.mjs
```

Run the backend unit tests and build the storefront from the project root:

```powershell
npm run test:unit --workspace=@dtc/backend
npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/tenant/__tests__/tenant-isolation.unit.spec.ts
npm run test:unit --workspace=@dtc/backend -- --runTestsByPath src/modules/catalog/__tests__/import-catalog.unit.spec.ts
npm run build --workspace=@dtc/backend
npm run build --workspace=@dtc/storefront
```

Medusa HTTP integration tests require an isolated test PostgreSQL database configured in the backend environment. Never point tests at a production database.

## Project layout

```text
apps/
├── backend/      # Medusa APIs, modules, workflows, and database setup
└── storefront/   # Next.js storefront
```

Tenant records, seller authentication, host validation, membership checks, tenant-product linkage, and catalog provenance import provide the foundation. Storefront host routing and checkout preparation remain in subsequent plan tasks. Do not treat this starter as production-ready: tenant-scoped commerce APIs, Bricqer onboarding, live inventory synchronization, and payment behavior must be completed and verified before launch.
