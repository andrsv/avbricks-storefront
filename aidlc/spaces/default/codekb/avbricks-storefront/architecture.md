# Architecture Analysis

## System Overview

The repository is an npm/Turborepo monorepo with a Medusa v2 backend and a Next.js storefront. Medusa config registers custom tenant and catalog modules; routes and middleware enforce host-derived tenant context. The catalog module parses operator-supplied CSV/manifest content and writes catalog records through Medusa services. The storefront signs the request host with HMAC and forwards it to tenant-aware backend endpoints.

## Architectural Style

Modular monolith with a separate web frontend. The backend is one Medusa application using custom modules, workflows, middleware and file-based REST routes. The storefront is a separate Next.js app. No Bricqer service, distributed job worker implementation, or catalog acquisition service was found.

## Component Relationships

```mermaid
flowchart LR
  Operator["Operator / local source files"] --> ImportCLI["Medusa catalog import CLI"]
  ImportCLI --> Importer["Catalog CSV and manifest importer"]
  Importer --> CatalogService["Catalog module service"]
  CatalogService --> CatalogDB["PostgreSQL catalog models"]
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

Text fallback: local source files flow through the CLI/importer into catalog tables; tenant administration flows through Medusa workflows into tenant records; the Next storefront signs the host and calls tenant-aware Medusa routes for catalog data. UCP routes reuse the storefront catalog and cart operations.

## Data Flow

1. An operator downloads source files outside the application, verifies terms and supplies `catalog-manifest.json`.
2. `catalog:import` reads parts, colors and category CSVs; it reads `images.csv` only when present and requires image storage configuration.
3. The importer validates rows, calculates a source digest, creates an import provenance record, then creates/updates catalog parts, colors and optional image assets.
4. The storefront middleware signs the inbound host. Backend middleware validates the signature and resolves the matching active tenant.
5. The tenant catalog API loads products linked to the tenant, filters published records, decorates them with catalog metadata/approved image attribution, and returns a page.
6. Storefront UCP routes use tenant-aware storefront data and Medusa cart APIs. Payment and order placement are gated off.

## Key Design Decisions

- Tenant identity is resolved on the server from a signed host, not from caller-provided tenant IDs.
- Catalog records are separate from tenant inventory and price; catalog import does not modify commerce stock or price.
- Provenance is stored per import. Natural keys (`part_number`, Rebrickable color ID, image storage key) are used for repeat upserts.
- Images are optional and separate, with explicit commercial-use, attribution, HTTPS license URL and storage-path checks.
- Import source acquisition and current legal sufficiency remain operator responsibilities.
- `CatalogModuleService.importCatalog` injects transaction context; importer write operations share that context. No explicit user-facing dry-run or rollback workflow was found.

## Improvement Opportunities

- Add the requested scheduled official-source acquisition only after source terms/permissions and source version behavior are verified.
- Persist rejected/unmatched records with statuses and reviewer decisions; distinguish row validation from source-level failure and publish clean rows only after a deterministic gate.
- Add repeat-run and injected mid-write failure tests that assert durable idempotency, transaction rollback and preservation of tenant stock/pricing.
- Record a digest for the complete acquisition manifest/evidence bundle, not just data CSV content, and retain immutable source files according to policy.
- Implement rollback/recovery controls for catalog publication and document their limits.
- Add a real scheduler/worker with retries and observability only after a supported official acquisition mechanism exists.
- Ensure price/search index changes are refreshed for all eventless pricing/link workflows noted in `src/search/product.ts`.

## Interaction Diagrams

### Metadata import transaction

```mermaid
sequenceDiagram
  actor Operator
  participant CLI as import-catalog script
  participant Parser as catalog importer
  participant Service as catalog module service
  participant DB as PostgreSQL
  Operator->>CLI: Run with source directory
  CLI->>CLI: Read CSV files and manifest
  CLI->>Service: importCatalog(source)
  Service->>Parser: Validate and map rows
  Parser->>Service: Counts, rejected and unmatched rows
  Service->>DB: Create import provenance record
  Service->>DB: Create/update parts, colors and permitted images
  Service-->>CLI: Import report
  CLI-->>Operator: Log report
```

Text fallback: the operator explicitly starts the import; the script loads local files; the service delegates validation and persistence; the resulting report is logged. There is no automatic weekly trigger or built-in human exception workflow.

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

Text fallback: host signature proves the forwarded hostname originated from the storefront server; Medusa resolves the active tenant, filters products by tenant link, and enriches catalog fields before response.
