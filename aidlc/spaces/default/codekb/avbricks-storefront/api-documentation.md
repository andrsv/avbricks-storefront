# API Documentation

## Backend Custom REST APIs

| Method and path | Request | Response / behavior | Access and notes |
|---|---|---|---|
| `POST /admin/tenants` | JSON `{name, slug, domain}` | `201 {tenant}` | User/admin bearer or session auth; domain must be a subdomain of configured platform domain |
| `POST /admin/tenants/{id}/invitations` | JSON `{email, role?}` | `201` invitation details plus one-time token | User/admin auth; role is `owner` or `staff`, default `staff` |
| `POST /seller/invitations/accept` | JSON `{invitation_id, token}` | `200 {membership}` | Seller auth; active tenant context and authenticated email must match invitation |
| `GET /storefront/tenant` | Signed forwarded host headers | `{tenant:{id,slug,domain}}` | Tenant context middleware; used by Next.js to verify the storefront hostname |
| `GET /storefront/products` | `id`, `handle`, `variant_id`, `collection_id`, `category_id`, `option_value_id`, `q`, `offset`, `limit` | `{products,count,offset,limit}` | Signed tenant host; only published products linked to that tenant |
| `GET /storefront/catalog-images/{id}` | Catalog image asset ID | Image bytes and content-type/security/cache headers | Signed tenant host; requires commercial-use flag and attribution and file within configured image root |
| `GET /admin/custom` | None | `200` | Starter/template route |
| `GET /store/custom` | None | `200` | Starter/template route |

The backend middleware also guards built-in Medusa routes: rejects global `/store/products` and `/store/search`, stamps and validates tenant ownership on cart operations, requires seller membership on `/seller/*`, and denies payment session/completion requests while payment is disabled.

## Storefront APIs

- `GET /api/storefront/search?countryCode=...&q=...&limit=...&offset=...`: validates query bounds and returns tenant-scoped product summaries and count.
- `GET /storefront/catalog-images/{id}`: proxies the backend image response with a signed host; permits only JPEG, PNG, WebP or GIF content types and adds `nosniff`.
- `GET /api/payment-return`: returns `410` because payment returns are disabled.

## UCP Discovery and Operations

`GET /.well-known/ucp` publishes protocol version, REST/MCP endpoints and capability schemas. `GET /ucp/v1` lists supported REST operations. Implemented operations:

| Method and path | Purpose |
|---|---|
| `POST /ucp/v1/catalog/search` | Search products with country context and cursor/limit |
| `POST /ucp/v1/catalog/lookup` | Lookup product, variant or handle identifiers |
| `POST /ucp/v1/cart` | Create cart with line items; accepts idempotency key |
| `GET /ucp/v1/cart/{cartId}` | Retrieve open cart |
| `PUT /ucp/v1/cart/{cartId}` | Replace line items |
| `DELETE /ucp/v1/cart/{cartId}` | Mark cart canceled |
| `POST /ucp/v1/checkout-sessions` | Start checkout from line items or cart; accepts idempotency key |
| `GET /ucp/v1/checkout-sessions/{id}` | Read checkout session |
| `PUT /ucp/v1/checkout-sessions/{id}` | Update line items/buyer/address |
| `POST /ucp/v1/checkout-sessions/{id}/complete` | Returns current session; payment requires buyer handoff |
| `POST /ucp/v1/checkout-sessions/{id}/cancel` | Cancel an open checkout |
| `POST /ucp/mcp` and `POST /ucp/v1` | Stateless JSON-RPC `initialize`, `ping`, `tools/list`, and `tools/call` |

Checkout completion does not authorize payment or place an order. UCP idempotency is process-local, limited to ten minutes, and bounded to 500 cache entries; it is not durable across restarts or instances.

## Catalog Import CLI

`npm run catalog:import --workspace=@dtc/backend -- --source-dir <directory>` reads `parts.csv`, `colors.csv`, `part_categories.csv`, `catalog-manifest.json`, and optionally `images.csv`. It logs a report with imported/updated/rejected/unmatched counts and row details. See `docs/catalog-data-acquisition.md` for required columns, provenance and rights checks.

## API Contract Limitations

- No OpenAPI document was found in the scanned paths.
- External catalog acquisition is not exposed as an API or scheduled job.
- Backend storefront endpoints are tenant-aware; UCP routes are served by Next.js and use the incoming host context when proxying to Medusa.
- Error responses mainly use Medusa errors or route-specific JSON; a single documented error envelope was not identified.
