# Architecture Analysis

## System Overview

The focused implementation is a Medusa backend and Next.js storefront. A catalog module imports reference metadata; a distinct mock-BrickLink module stores selected fixture rows, group identities, and import runs. An Admin route/UI invokes a workflow that matches the fixed fixture to catalog records, reconciles existing Products, and applies local Product/inventory changes. The shopper cart uses the storefront's Medusa cart actions.

## Architectural Style

Modular commerce application with a separately routed storefront. The backend uses Medusa modules, workflows, Admin APIs, Product/Inventory/Pricing services, and module links. This scan does not re-verify the repository's full deployment topology or all application modules.

## Component Relationships

```mermaid
flowchart LR
  CSV["Local catalog CSV inputs"] --> Importer["Catalog importer"]
  Categories["part_categories.csv"] --> Importer
  Parts["parts.csv"] --> Importer
  Importer --> Catalog["Catalog module: parts, colors, imports"]
  AdminUI["Admin mock-import UI"] --> AdminAPI["Authenticated Admin API"]
  AdminAPI --> Workflow["Mock import workflow"]
  Fixture["Fixed local BrickLink fixture"] --> Workflow
  Catalog --> Workflow
  Workflow --> ImportState["Mock import item/group/run records"]
  Workflow --> Product["Medusa Products and variants"]
  Workflow --> Inventory["Medusa inventory levels"]
  Workflow --> TenantLink["Tenant and sales-channel links"]
  Shopper["Shopper"] --> Storefront["Next.js storefront"]
  Storefront --> CartUI["Product actions and cart quantity UI"]
  CartUI --> CartActions["Storefront cart server actions"]
  CartActions --> MedusaCart["Medusa cart APIs"]
```

Text fallback: the catalog import supplies reference records. The authenticated Admin UI requests preview/selection/confirmation through a backend workflow. The workflow applies groups as local Products and inventory and links them to tenant/sales channel. Shopper cart actions call Medusa cart endpoints; the quantity UI does not currently derive its cap from inventory.

## Data Flow

1. The catalog importer parses category rows into an ID-to-name map, requires `parts.csv` fields `part_num`, `name`, and `part_cat_id`, and holds rows whose category is missing, ambiguous, or not present. Accepted records persist `part_number`, `category_id`, and `category_name`.
2. The fixed mock fixture contains item number, BrickLink color ID, quantity, unit price, and condition. Matching uses catalog `part_number` and a BrickLink-to-Rebrickable color mapping.
3. During confirmation, selected source items are grouped by tenant, catalog part ID, color ID, condition, and unit price. Quantities in a group are summed.
4. The workflow creates or updates local Products, variants, inventory items/levels, prices, and tenant/sales-channel links. The Product metadata carries catalog part/color identity and import group metadata. Product category assignment is not present in the inspected creation payload.
5. Cart quantity changes invoke `updateLineItem` with the selected quantity. Medusa validates inventory; the scanned code does not establish the cause of the user-reported error.

## Key Design Decisions

- Catalog metadata is separate from sellable commerce records. This limits import side effects but requires explicit mapping when creating Products.
- Mock import is local and fixed-fixture-only; remote BrickLink updates are rejected. This avoids live credentials and marketplace writes in the inspected flow.
- Group identity includes color, condition, and price, so distinct values create different group identities. An alternative is grouping by part number into one Product with color variants; this requires a different identity and Product/variant modeling. A third approach is to keep one Product per color/condition/price group and expose those as separate listings. This scan records current behavior and does not choose between future designs.
- Category data is validated and persisted on catalog reference parts, but is not loaded by `loadCatalogMatches` or applied in the mock Product payload. Propagating catalog category to storefront Product categories is a separate mapping decision.
- Product and stock operations use Medusa services/workflows and are accompanied by compensation callbacks in the mock import workflow.
- Security boundary: Admin endpoints require an authenticated Medusa user; tenant identity is resolved to the configured demo tenant. Remote updates are disabled.

## Improvement Opportunities

- Requirements should settle whether a part number represents one Product with color variants or multiple color-specific Products; account for condition and price differences in the chosen identity.
- Define whether catalog categories should become Medusa Product categories, remain reference-only, or be presented as storefront facets.
- Retrieve and expose accurate available inventory through a supported Medusa contract; distinguish stock available for a variant from requested cart quantity.
- Replace the fixed cart selector with a quantity interaction aligned to agreed stock and validation behavior. Preserve server-side inventory checks.
- Add targeted regression coverage for repeated part numbers across colors, category mapping, inventory availability and cart quantity rejection/acceptance.

## Interaction Diagrams

### Mock fixture confirmation

```mermaid
sequenceDiagram
  actor Admin
  participant UI as Admin mock-import page
  participant API as Authenticated Admin API
  participant Flow as Mock import workflow
  participant Catalog as Catalog module
  participant Commerce as Product and inventory services
  Admin->>UI: Preview and select fixture items
  UI->>API: GET preview / POST selection
  API->>Flow: Run tenant-scoped preview/selection
  Flow->>Catalog: Match part number and color
  Catalog-->>Flow: Matching reference records
  Admin->>UI: Confirm selected changes
  UI->>API: POST confirm
  API->>Flow: Run confirmation
  Flow->>Flow: Group by part, color, condition, price
  Flow->>Commerce: Create/update Product, variant, stock and price
  Flow-->>UI: Import run result
```

Text fallback: Admin previews and selects fixture rows, then confirms. The workflow matches catalog references and creates or updates local commerce records grouped by the current identity fields.

### Cart quantity change

```mermaid
sequenceDiagram
  actor Shopper
  participant UI as Cart item component
  participant Action as Storefront cart action
  participant API as Medusa cart API
  participant Inventory as Medusa inventory validation
  Shopper->>UI: Select a quantity
  UI->>Action: updateLineItem(lineId, quantity)
  Action->>API: Update cart line item
  API->>Inventory: Validate required inventory
  Inventory-->>API: Accept or reject quantity
  API-->>Action: Cart response or error
  Action-->>UI: Refresh cart or show error
```

Text fallback: the UI submits the selected quantity through a server action to Medusa. Inventory validation occurs server-side; the UI currently limits selection to 10 and does not display a verified available count.

## Prior Architecture Findings Preserved

The stale CodeKB described the broader system as a modular monolith with a separate web frontend: one Medusa backend with custom tenant/catalog modules, workflows, middleware, and file-based routes, plus a Next.js storefront. It recorded tenant host signing, tenant Product links, and optional catalog enrichment through Product metadata `catalog_part_number`. That broader tenant request path and UCP REST/MCP flow were not re-verified here.

The previous scan documented a local Rebrickable CLI import, transactional catalog persistence, held invalid/unmatched/ambiguous rows, and Admin exception review. It recorded that catalog and commerce Products were separate, tenant association used an explicit Tenant-to-Product module link, and the catalog-to-Product string lookup lacked relational integrity. These statements remain useful context, but their old deep paths have been demoted in the current scope record.

Previously identified opportunities included formal catalog/Product mapping, source-version/digest and rights-evidence handling, migration/backup/rollback documentation, and broader observability/search work. Current requirements analysis should distinguish these inherited observations from the present catalog grouping and cart inventory questions.
