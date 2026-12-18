# API Documentation

## Admin Mock Import API

Routes are under `apps/backend/src/api/admin/mock-bricklink/`. Handlers require an authenticated Medusa Admin user and resolve the configured active demo tenant.

| Method and path | Request | Response / behavior |
|---|---|---|
| `GET /admin/mock-bricklink` | None | Preview fixture rows, local Product reconciliation, role recommendation and run information |
| `POST /admin/mock-bricklink` | Optional `{action: "confirm"}`; rejects other action values and remote update | Confirms selected local changes |
| `POST /admin/mock-bricklink/selections` | `{inventory_ids: string[]}` | Persists selected fixture inventory IDs |
| `POST /admin/mock-bricklink/reset` | None | Resets tenant-scoped imported demo data |
| `GET /admin/mock-bricklink/runs` | None | Lists import run history |
| `POST /admin/mock-bricklink/remote-update` | None | Explicitly rejects remote BrickLink updates |

The workflow matches fixture item numbers to catalog `part_number` and maps color IDs. It groups confirmation operations by tenant, catalog part, color, condition, and price; each group is a separate local Product/inventory identity. The Admin UI displays source and local quantity and price, selection state, differences, and import run status.

## Tenant Storefront Product API

`GET /storefront/products` is implemented at `apps/backend/src/api/storefront/products/route.ts`. It resolves tenant context and filters Products by IDs, handles, variant IDs, collections, categories, option values, and query string, then paginates with `offset` and `limit`. It decorates responses with catalog part number/name and optional image/attribution. The selected response fields include variant IDs and options but not inventory quantity.

## Storefront Cart Operations

The storefront cart server actions call Medusa Store APIs:

- Add a line item with `variant_id` and `quantity`.
- Update a line item with a requested `quantity`.
- Retrieve, create, and update a cart.

The exact underlying Medusa endpoint schema and error status mapping are outside the focused source set. The cart item UI catches the update error and displays its message. `medusa-error.ts` formats response errors differently from errors lacking a response/request; the user-reported message does not establish the cause of the inventory failure.

## Catalog Import Interface

`apps/backend/src/modules/catalog/service.ts` exposes import and exception-review module methods to internal callers. The importer requires `parts.csv` columns `part_num`, `name`, `part_cat_id`, plus category file `id`, `name`; category IDs resolve the part's category name. Catalog import is a local service/script path rather than an API described in the scanned routes.

## Contract Limitations

- No OpenAPI schema or repository-wide endpoint inventory was inspected in this focused scan.
- The user-reported inventory error was not located verbatim in the scanned backend/storefront sources.
- Inventory availability is not included in the custom tenant Product API response inspected here.
- API auth details above are limited to the inspected Admin mock-import handlers and tenant context; no claims are made about routes outside the current scan.
- Existing CodeKB endpoint documentation for other APIs is preserved as prior prose but was not re-verified in this run.

## Prior API Findings Preserved

The previous CodeKB documented tenant creation and invitation/acceptance endpoints under Admin/Seller routes; signed-host `GET /storefront/tenant`; tenant-scoped `GET /storefront/products`; catalog image delivery; and authenticated catalog exception list/review routes. It also described global Medusa route guards, storefront search and payment-return endpoints, and UCP discovery, catalog search/lookup, cart, checkout-session, REST, and JSON-RPC/MCP operations. Those contracts and their auth details are not re-verified by this focused scan.

The older record noted that payment/order completion was disabled; UCP idempotency was process-local; no OpenAPI document was identified; catalog ingestion was local rather than an HTTP/scheduled API; and the catalog exception routes had no separate rate limiter. It also summarized the legacy BrickLink manual's API shape and cautioned that it was not current v3 contract confirmation. Treat these as historical CodeKB statements pending a broader rescan.
