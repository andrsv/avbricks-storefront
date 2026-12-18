# Code Structure

## Focused Source Areas

| Path | Role |
|---|---|
| `apps/backend/src/modules/catalog/` | Catalog source parsing, category resolution, reference models, and persistence service |
| `apps/backend/src/modules/mock-bricklink/` | Fixed local fixture, tenant-scoped import item/group/run models and service |
| `apps/backend/src/workflows/mock-bricklink-import/` | Matching, reconciliation, grouping, Product/inventory operations, and compensation |
| `apps/backend/src/api/admin/mock-bricklink/` | Authenticated Admin preview, selection, confirmation, reset and run-history API |
| `apps/backend/src/admin/routes/mock-bricklink/` | Admin review and confirmation interface |
| `apps/backend/src/api/storefront/products/` | Tenant product response filtering and catalog decoration |
| `apps/storefront/src/modules/products/` | Variant choice and add-to-cart UI |
| `apps/storefront/src/modules/cart/` | Cart line display and quantity update UI |
| `apps/storefront/src/lib/data/cart.ts` | Server-side Medusa cart operations |

## Classification

- **Model/Entity**: `modules/catalog/models/catalog-part.ts`; mock import item/group/run models
- **Service/UseCase**: catalog module service; mock import module service; mock import workflow
- **Utility/Helper**: fixture match helpers; `groupMockImportItems`; storefront `isVariantInStock`; cart server actions
- **Controller/Handler**: Admin mock-BrickLink route handlers; tenant storefront Product route
- **Static/Asset**: catalog CSV source files
- **Test**: tracked mock fixture, module-service, workflow, and Admin API test files are present; their source was not read and tests were not run in this scan
- **Configuration**: package/workspace manifests and CI configuration were outside the scan paths and were not inspected

## Catalog Identity and Categories

The catalog model has a unique `part_number` and stores `name`, `category_id`, `category_name`, and `source_import_id`. The importer parses `part_categories.csv` into a category ID/name map, then validates each `parts.csv.part_cat_id` against it. Part number duplicates and invalid/missing category references are held rather than accepted. Thus `part_num` serves as catalog part identity, while category is a separate property.

The earlier broader scan sampled CSV rows showing `3001` with category `11` (mapped to `Bricks`) and multiple color IDs. Those CSV files were not part of the refreshed exact 23-file snapshot and were not revisited; the current recheck confirms the implementation behavior from source code only.

## Mock Import Grouping and Product Flow

`matchMockBricklinkFixture` looks up catalog parts by `part_number` and maps source BrickLink color IDs to Rebrickable color records. `groupMockImportItems` forms an identity from tenant, catalog part ID, color ID, condition, and unit price, then sums quantity and collects storage positions. The confirm workflow creates or updates a local Product for each selected group and assigns inventory at the group's summed quantity. A color change therefore results in a different group identity; color is not modeled as an option on the same Product in the inspected creation path.

The import Product metadata carries catalog part ID/number and color ID. Although category is present on the catalog record, the mock matching service requests only part ID/number/name, and the Product payload does not apply the catalog category.

## Storefront Quantity Flow

The cart item component renders a select capped at 10 and sends the selected number to `updateLineItem`. The code includes a TODO to obtain actual maximum inventory. The Product detail action adds quantity `1`; the custom tenant Product route returns variants/options but does not return inventory quantities. Medusa inventory validation remains the server-side authority. The wrapper error prefix and reported inventory message were not traced to a definitive backend source during this scan.

## Scope and Freshness

The focused scan deeply read only the source files listed in `reverse-engineering-timestamp.md`. Other code structure and retained project-wide prose come from the older CodeKB and are not represented as current deep coverage. Old analyzed paths are demoted to shallow for this stale-store merge.

## Prior Code Structure Findings Preserved

The prior inventory described `apps/backend/` as the Medusa application and `apps/storefront/` as the Next.js App Router frontend, with `docs/` for catalog guidance/API research and root package/Turbo/ESLint configuration. Its backend map included tenant and seller identity, catalog exception administration, seed scripts, tenant workflows and links, search, jobs/subscribers, and supporting utilities. Its storefront map included App Router pages, internal search/image proxy APIs, UCP routes, server-side Medusa SDK access, cart/customer/order/region helpers, utility functions, and account/cart/checkout/catalog/layout UI modules. These paths were not re-read in this focused run.

Earlier source-pattern notes describe Medusa file-based route handlers, service-backed modules/workflows, storefront server actions/SDK use, and Jest/Medusa test conventions. They are retained as prior-scan context only; build/test commands were not run and manifests were not re-opened.
