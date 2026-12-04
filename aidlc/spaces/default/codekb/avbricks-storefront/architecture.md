# Architecture Analysis

## System Overview

The project is a two-application TypeScript monorepo. The Medusa backend hosts core commerce modules plus custom tenant and catalog modules, file-based APIs, workflows, search indexing and operator scripts. The Next.js App Router frontend renders country-aware storefront pages, calls the backend through the Medusa JS SDK, and serves search, catalog-image and UCP endpoints. PostgreSQL holds tenant, seller membership, catalog-provenance and Medusa commerce state. Production background work is expected to use Redis.

Tenant routing is anchored on the request host. The Next.js middleware signs that host with HMAC-SHA-256 and checks that the backend resolves it to an active tenant; server-side API calls generate the same signed context. Backend middleware uses the resolved tenant for seller membership and storefront cart/product isolation. A Medusa product-to-tenant link associates catalog products with tenants.

## Architectural Style

Modular monolith with a separate web frontend: one Medusa backend process and one Next.js storefront app within a Turborepo/npm workspace. No independently deployed service boundary, Bricqer connector, or payment service was found in the project code.

## Component Relationships

```mermaid
flowchart LR
  Buyer[Customer or commerce agent] --> Web[Next.js App Router storefront]
  Web --> TenantHost[Signed tenant host context]
  TenantHost --> API[Medusa file APIs and middleware]
  Web --> UCP[UCP REST and MCP adapters]
  UCP --> API
  API --> Tenant[Tenant module and seller auth]
  API --> Catalog[Catalog module and importer]
  API --> Commerce[Medusa commerce modules]
  Tenant --> DB[(PostgreSQL)]
  Catalog --> DB
  Commerce --> DB
  Operator[Catalog operator and source CSVs] --> Catalog
  Catalog --> Images[Configured local image storage]
  API -. payment actions blocked .-> Payment[Provider decision pending]
  Commerce -. live inventory and fulfillment not synchronized .-> Bricqer[Bricqer contract and connector pending]
  Commerce --> Redis[(Redis for production workers)]
```

Text fallback: customer and commerce-agent traffic enters the Next.js storefront; tenant identity is resolved from a signed host context at the Medusa API boundary. Tenant, catalog and commerce modules persist to PostgreSQL. Operators import verified catalog files and optionally approved images. Redis supports production workers. Payment and Bricqer integrations remain pending.

## Data Flow

1. A request arrives for a tenant host. Next middleware HMAC-signs the host and calls the backend tenant endpoint. The backend validates the signature, platform-domain suffix and active tenant record.
2. The storefront loads tenant-scoped published products from `/storefront/products`; the backend filters by tenant link and decorates catalog metadata and approved image URLs.
3. Cart operations use Medusa commerce APIs. Backend middleware stamps tenant metadata on cart creation/update and checks cart and line-item tenant ownership.
4. UCP operations translate catalog, cart and checkout requests to storefront data helpers and Medusa cart APIs. Checkout preparation collects buyer/shipping details, but live payment/order placement is unavailable.
5. Catalog operators supply Rebrickable CSVs and a provenance manifest. The importer validates rows, calculates source hashes, upserts catalog records and reports unmatched/rejected rows. Image metadata is stored only when commercial use, attribution, source and file-path checks pass.

## Key Design Choices Observed

- **Per-tenant host routing rather than client-selected tenant IDs**: the signed host binds a request to a server-resolved active tenant; this avoids trusting an arbitrary tenant header.
- **Custom modules plus Medusa commerce primitives**: tenant, invitation and catalog records are app-owned; commerce entities and workflows remain in Medusa.
- **Explicit operational gates**: payment and marketplace integration remain disabled until business/provider conditions are resolved.
- **Local image storage with evidence metadata**: catalog image rights are recorded and validated, rather than treating an imported image as automatically licensed.
- **Alternatives visible in the codebase**: a single global storefront/catalog would be simpler but would not model tenant isolation; live provider integration now would couple the foundation to terms and provider decisions that README says are unresolved. The current tenant-scoped, gated design defers those risks.

## Improvement Opportunities

- Reconcile the stale README statement about future host routing and checkout preparation with the implemented behavior.
- Establish and document a verified tenant-scoped product, inventory, price and order lifecycle before enabling payment.
- Select and integrate a payment provider only after the recorded business decision; maintain blocked behavior until then.
- Add human-authored CI validation and a storefront test command; ensure type checking cannot be silently bypassed by production builds.
- Evaluate search-index event coverage for price-list and relationship updates identified by TODOs.

## Interaction Diagrams

### Tenant catalog-to-cart checkout preparation

```mermaid
sequenceDiagram
  participant Buyer as Storefront visitor
  participant Next as Next.js storefront
  participant Medusa as Medusa API and middleware
  participant Tenant as Tenant module
  participant Commerce as Medusa commerce modules
  participant DB as PostgreSQL
  Buyer->>Next: Request tenant host and browse products
  Next->>Next: HMAC-sign actual host
  Next->>Medusa: GET /storefront/tenant with signed host
  Medusa->>Tenant: Resolve active tenant by normalized domain
  Tenant->>DB: Read tenant
  DB-->>Tenant: Tenant record
  Tenant-->>Medusa: Tenant identity
  Medusa-->>Next: Tenant resolved
  Next->>Medusa: GET /storefront/products with signed host
  Medusa->>Tenant: Attach tenant context
  Medusa->>Commerce: Query products and tenant links
  Commerce->>DB: Read products and cart state
  DB-->>Commerce: Tenant-linked product records
  Medusa-->>Next: Filtered published catalog
  Next-->>Buyer: Render products
  Buyer->>Next: Add selected variant to cart
  Next->>Medusa: Create/update cart and line item
  Medusa->>Medusa: Stamp tenant ID and verify cart/product scope
  Medusa->>Commerce: Persist cart changes
  Commerce->>DB: Write cart
  DB-->>Commerce: Cart state
  Commerce-->>Next: Cart response
  Next-->>Buyer: Show cart and checkout preparation
  Buyer->>Next: Request payment or order completion
  Next->>Medusa: Payment-session or cart-completion request
  Medusa-->>Next: Denied; payment provider is not configured
  Next-->>Buyer: Checkout remains preparation-only
```

Text fallback: the actual host is signed, resolved to an active tenant and used to filter products. Cart metadata and line items are tenant-checked before persistence. A payment or completion attempt is denied while provider selection and live commerce integration remain unresolved.
