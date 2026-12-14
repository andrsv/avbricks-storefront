# Architecture Analysis

## System Overview

The repository is an npm/Turborepo monorepo with a Medusa v2 backend and a Next.js storefront. The backend registers custom tenant and catalog modules; file-based routes and middleware enforce Admin authentication and host-derived tenant context. The Rebrickable catalog importer parses operator-supplied CSV/manifest content and writes reference records through the catalog module. The storefront signs the request host and forwards it to tenant-aware backend endpoints.

The focused scan found no BrickLink mock service, import workflow, or GUI-started importer. The current data path ends at catalog reference records. Sellable Products, tenant ownership and inventory use Medusa commerce records and the tenant-product link independently.

## Architectural Style

Modular monolith with a separate web frontend. The backend is one Medusa application using custom modules, workflows, middleware and file-based REST routes. The storefront is a separate Next.js app. No Bricqer service, distributed job worker implementation, or catalog acquisition service was found in the prior broader scan.

## Component Relationships

```mermaid
flowchart LR
  Operator["Operator / local Rebrickable files"] --> ImportCLI["Medusa catalog import CLI"]
  ImportCLI --> Importer["CSV and manifest validator"]
  Importer --> CatalogService["Catalog module service"]
  CatalogService --> CatalogDB["PostgreSQL catalog reference records"]
  Admin["Platform administrator"] --> AdminUI["Catalog exception Admin page"]
  AdminUI --> ExceptionAPI["Authenticated exception routes"]
  ExceptionAPI --> CatalogService
  ProductAdmin["Medusa Product administration / core workflows"] --> Product["Medusa Product and variants"]
  Product --> TenantLink["Tenant-to-Product module link"]
  CatalogService -. "no Product creation or explicit catalog link" .-> Product
  Storefront["Next.js storefront"] --> TenantAPI["Signed-host tenant API"]
  TenantAPI --> TenantLink
  TenantAPI --> Product
  TenantAPI -. "optional metadata.catalog_part_number lookup" .-> CatalogService
  Storefront --> UCP["UCP REST / MCP routes"]
  UCP --> TenantAPI
  Product --> Inventory["Medusa inventory items and levels"]
```

Text fallback: the existing CLI imports Rebrickable reference metadata and its Admin page handles held-row review. Product/variant and inventory creation is a separate Medusa core path; a tenant association is an explicit module link. The storefront filters by that link and may look up a part from the Product metadata string. UCP REST/MCP routes reuse storefront catalog/cart operations (retained from the prior scan, not re-verified here). There is no current BrickLink mock import or direct catalog-to-Product link.

## Data Flow

1. An operator obtains source files outside the application, verifies terms and supplies `catalog-manifest.json`.
2. The existing `catalog:import` command reads parts, colors and category CSVs; it reads `images.csv` only when present and requires image storage configuration.
3. The importer validates source evidence and rows, calculates a digest/version, creates import provenance and held exceptions, then creates or updates catalog parts, colors and permitted image references through a shared transaction context.
4. An authenticated Admin can list held exceptions and reject one, or resolve it after a later import accepts the corrected source key. Each disposition records actor, action, timestamp and resulting status.
5. Medusa seed scripts independently create example Products and inventory levels. The `tenant-product` module link is the tenant association used by the tenant-scoped storefront route.
6. The current request flow signs the incoming storefront host, resolves the active tenant, filters to published tenant-linked Products, and enriches a Product using the optional `metadata.catalog_part_number` value.

The intent's future mock flow (mock API response → review/confirm → 20 catalog-linked local Products/listings/inventory) has no implementation in the scanned repository and is not depicted as a current transaction.

## Key Design Decisions

- Catalog records are separate from tenant inventory and price; catalog import does not modify commerce stock or price.
- Provenance is stored per import. Natural keys are used for repeat upserts.
- Invalid, ambiguous and unmatched source rows are held rather than published; exception review cannot bypass row/source validation.
- Images are optional and separate, with explicit commercial-use, attribution, HTTPS license URL and storage-path checks.
- Import source acquisition and current legal sufficiency remain operator responsibilities.
- `CatalogModuleService.importCatalog` injects transaction context; importer write operations share that context.
- The inspected catalog models/migrations use text identifiers for provenance/association and do not declare foreign-key relations.
- The `Tenant`-to-`Product` module link is explicit; catalog-to-Product is currently only an optional metadata-string convention. The separation preserves global reference data independently of tenant listings but gives that metadata lookup no relational integrity. A formal catalog/Product link is an alternative with stronger integrity and added module/schema coupling; no implementation choice was made in this scan.
- Security/compliance implications: current Admin exception routes authenticate a Medusa user and require an actor ID; storefront Product data is tenant-filtered. A mock flow should remain local and deterministic, avoid handling real BrickLink credentials, and keep marketplace writes and live calls out of scope. Current API terms and field details require verification before any real connector.

## Improvement Opportunities

- Add a deterministic BrickLink-shaped mock API and an Admin-started review/confirm path only as specified by the active intent; this is absent from the source.
- Define and validate the crosswalk from BrickLink item/lot fields to catalog reference rows, Product variants, tenant listing links and Medusa inventory.
- Preserve the boundary between imported reference data and store-specific sellable records; ensure review/confirmation and Product creation are separate auditable operations.
- Add scheduled official-source acquisition only after source terms/permissions and source version behavior are verified.
- Document the migration discovery/execution sequence, production database provisioning, backup and rollback policy; the `db:setup` target implementation was outside this scan snapshot.
- Consider recording a digest for the complete acquisition manifest/evidence bundle, not just the input CSV strings, and retain immutable source files according to policy.
- Implement explicit rollback/recovery controls for catalog publication and document their limits.
- Add a real scheduler/worker with retries and observability only after a supported official acquisition mechanism exists.
- Broader tenant, search, price-index and storefront opportunities are retained from the prior scan and are outside the current deep scope.

## Interaction Diagrams

### Existing metadata import and exception review

```mermaid
sequenceDiagram
  actor Operator
  participant CLI as import-catalog script
  participant Parser as catalog importer
  participant Service as catalog module service
  participant DB as PostgreSQL
  actor Admin
  participant API as Admin exception routes
  participant UI as Admin exception page
  Operator->>CLI: Run with local Rebrickable source files
  CLI->>CLI: Read CSV files and manifest
  CLI->>Service: importCatalog(source)
  Service->>Parser: Validate and map rows
  Parser->>Service: Accepted rows and held-row details
  Service->>DB: Persist provenance, exceptions and catalog upserts in transaction
  Service-->>CLI: Import report
  CLI-->>Operator: Log report
  Admin->>UI: Open held exception list
  UI->>API: GET held exceptions
  Admin->>UI: Reject or resolve a held row
  UI->>API: PATCH action
  API->>Service: Review with authenticated actor ID
  Service->>DB: Update held status/count and append review record
  API-->>UI: Updated exception
```

Text fallback: the operator explicitly starts the existing Rebrickable import; the script loads local files; the service delegates validation and persistence; invalid rows are held and reported. The Admin page lists held exceptions and posts reject/resolve actions; resolution requires a later accepted import. The code has no automated schedule.

### Existing tenant-scoped Product request

```mermaid
sequenceDiagram
  actor Shopper
  participant Web as Next.js middleware
  participant API as Medusa middleware and storefront route
  participant Tenant as Tenant module
  participant Product as Medusa Product and tenant link
  participant Catalog as Catalog module
  Shopper->>Web: Request with storefront Host
  Web->>Web: HMAC-sign host
  Web->>API: Forward signed host
  API->>Tenant: Resolve active tenant by signed host
  API->>Product: Query tenant-associated published products
  API->>Catalog: Optional metadata.catalog_part_number enrichment
  API-->>Web: Tenant-filtered Product response
  Web-->>Shopper: Render Product detail
```

Text fallback: the signed host resolves tenant context; the route returns only published Products linked to that tenant and may add catalog attributes from a Product metadata key. It does not create Products, listings or inventory.
