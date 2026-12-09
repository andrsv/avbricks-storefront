# Architecture Analysis

## System Overview

The repository is an npm/Turborepo monorepo with a Medusa v2 backend and a Next.js storefront. Medusa config registers custom tenant and catalog modules; routes and middleware enforce host-derived tenant context. The catalog module parses operator-supplied CSV/manifest content and writes catalog records through Medusa services. The storefront signs the request host with HMAC and forwards it to tenant-aware backend endpoints.

## Architectural Style

Modular monolith with a separate web frontend. The backend is one Medusa application using custom modules, workflows, middleware and file-based REST routes. The storefront is a separate Next.js app. No Bricqer service, distributed job worker implementation, or catalog acquisition service was found in the prior broader scan.

## Component Relationships

```mermaid
flowchart LR
  Operator["Operator / local source files"] --> ImportCLI["Medusa catalog import CLI"]
  ImportCLI --> Importer["Catalog CSV, manifest and image validator"]
  Importer --> CatalogService["Catalog module service"]
  CatalogService --> CatalogDB["PostgreSQL catalog models"]
  CatalogAdmin["Admin exception routes"] --> CatalogService
  CatalogService --> ReviewHistory["Exception status and review history"]
  Admin["Platform administrator"] --> TenantAPI["Tenant admin API and workflows"]
  TenantAPI --> TenantService["Tenant module"]
  TenantService --> TenantDB["PostgreSQL tenant, invitation and membership"]
  Browser["Shopper browser"] --> Next["Next.js storefront"]
  Next -->|HMAC-signed host| TenantMiddleware["Medusa tenant middleware"]
  TenantMiddleware --> StoreAPI["Tenant catalog API"]
  StoreAPI --> CatalogService
  StoreAPI --> TenantDB
  StoreAPI --> Commerce["Medusa product, cart and region modules"]
  Next --> UCP["UCP REST / MCP routes"]
  UCP --> StoreAPI
```

Text fallback: local source files flow through the CLI/importer into catalog tables; held-row dispositions flow through authenticated Admin routes into exception status and review history; tenant administration flows through Medusa workflows into tenant records; the Next storefront signs the host and calls tenant-aware Medusa routes for catalog data. UCP routes reuse the storefront catalog and cart operations. Tenant/storefront/UCP integrations are carried forward from the prior scan and were not re-verified in this focused run.

## Data Flow

1. An operator obtains source files outside the application, verifies terms and supplies `catalog-manifest.json`.
2. `catalog:import` reads parts, colors and category CSVs; it reads `images.csv` only when present and requires image storage configuration.
3. The importer validates source evidence and rows, calculates a digest/version, creates import provenance and held exceptions, then creates or updates catalog parts, colors and permitted image references through a shared transaction context.
4. An authenticated Admin can list held exceptions and reject one, or resolve it after a later import accepts the corrected source key. Each disposition records actor, action, timestamp and resulting status.
5. Prior-scan storefront flow: middleware validates a signed host and resolves the matching active tenant; tenant catalog routes load tenant-linked products and catalog metadata. This portion was not re-verified in this run.

## Key Design Decisions

- Catalog records are separate from tenant inventory and price; catalog import does not modify commerce stock or price.
- Provenance is stored per import. Natural keys (`part_number`, Rebrickable color ID, image storage key) are used for repeat upserts.
- Invalid, ambiguous and unmatched source rows are held rather than published; exception review cannot bypass row/source validation.
- Images are optional and separate, with explicit commercial-use, attribution, HTTPS license URL and storage-path checks.
- Import source acquisition and current legal sufficiency remain operator responsibilities.
- `CatalogModuleService.importCatalog` injects transaction context; importer write operations share that context.
- The inspected catalog models/migrations use text identifiers for provenance/association and do not declare foreign-key relations.

## Improvement Opportunities

- Add scheduled official-source acquisition only after source terms/permissions and source version behavior are verified.
- Document the migration discovery/execution sequence, production database provisioning, backup and rollback policy; the `db:setup` target implementation was outside this scan snapshot.
- Consider recording a digest for the complete acquisition manifest/evidence bundle, not just the input CSV strings, and retain immutable source files according to policy.
- Implement explicit rollback/recovery controls for catalog publication and document their limits.
- Add a real scheduler/worker with retries and observability only after a supported official acquisition mechanism exists.
- Broader tenant, search, price-index and storefront opportunities are retained from the prior scan and are outside the current deep scope.

## Interaction Diagrams

### Metadata import and exception review

```mermaid
sequenceDiagram
  actor Operator
  participant CLI as import-catalog script
  participant Parser as catalog importer
  participant Service as catalog module service
  participant DB as PostgreSQL
  actor Admin
  participant API as Admin exception routes
  Operator->>CLI: Run with source directory
  CLI->>CLI: Read CSV files and manifest
  CLI->>Service: importCatalog(source)
  Service->>Parser: Validate and map rows
  Parser->>Service: Accepted rows and held-row details
  Service->>DB: Persist import, exceptions and catalog upserts in transaction
  Service-->>CLI: Import report
  CLI-->>Operator: Log report
  Admin->>API: List held exceptions or submit reject/resolve
  API->>Service: Review with authenticated actor ID
  Service->>DB: Update held status/count and append review record
  API-->>Admin: Exception status
```

Text fallback: the operator explicitly starts the import; the script loads local files; the service delegates validation and persistence; invalid rows are held and reported. An authenticated Admin can disposition held rows, while resolution requires a later accepted import. There is no automatic weekly trigger.

### Tenant catalog request

```mermaid
sequenceDiagram
  actor Shopper
  participant Web as Next.js middleware
  participant API as Medusa middleware and storefront route
  participant Tenant as Tenant module
  participant Catalog as Catalog module
  Shopper->>Web: Request with storefront Host
  Web->>Web: HMAC-sign host
  Web->>API: Forward signed host
  API->>Tenant: Resolve active tenant by domain
  API->>Catalog: Query catalog metadata and images
  API-->>Web: Tenant-filtered product response
  Web-->>Shopper: Render storefront
```

Text fallback: prior-scan flow says the host signature proves the forwarded hostname originated from the storefront server; Medusa resolves the active tenant, filters products by tenant link, and enriches catalog fields. This transaction was not re-verified in the current focused scan.
