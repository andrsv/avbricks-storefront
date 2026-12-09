# API Documentation

## Backend Custom REST APIs

| Method and path | Request | Response / behavior | Access and notes |
|---|---|---|---|
| `POST /admin/tenants` | JSON `{name, slug, domain}` | `201 {tenant}` | User/admin bearer or session auth; domain must be a subdomain of configured platform domain (prior scan) |
| `POST /admin/tenants/{id}/invitations` | JSON `{email, role?}` | `201` invitation details plus one-time token | User/admin auth; role is `owner` or `staff`, default `staff` (prior scan) |
| `POST /seller/invitations/accept` | JSON `{invitation_id, token}` | `200 {membership}` | Seller auth; active tenant context and authenticated email must match invitation (prior scan) |
| `GET /storefront/tenant` | Signed forwarded host headers | `{tenant:{id,slug,domain}}` | Tenant context middleware (prior scan) |
| `GET /storefront/products` | `id`, `handle`, `variant_id`, `collection_id`, `category_id`, `option_value_id`, `q`, `offset`, `limit` | `{products,count,offset,limit}` | Signed tenant host; only published products linked to that tenant (prior scan) |
| `GET /storefront/catalog-images/{id}` | Catalog image asset ID | Image bytes and content-type/security/cache headers | Signed tenant host; requires commercial-use flag and attribution and file within configured image root (prior scan) |
| `GET /admin/catalog-exceptions` | None | `200 {catalog_exceptions}` containing held rows | Authenticated Medusa Admin/user session or bearer; handler requires actor type `user` and actor ID |
| `PATCH /admin/catalog-exceptions/{id}` | Strict JSON `{action: "reject" \| "resolve"}` | `200 {catalog_exception}` with resulting status | Authenticated Admin/user session or bearer; only held rows may be reviewed; resolving requires a later import that accepted the source key |
| `GET /admin/custom` | None | `200` | Starter/template route (prior scan) |
| `GET /store/custom` | None | `200` | Starter/template route (prior scan) |

The backend middleware also guards built-in Medusa routes: rejects global `/store/products` and `/store/search`, stamps and validates tenant ownership on cart operations, requires seller membership on `/seller/*`, and denies payment session/completion requests while payment is disabled. These broader routes are retained from the prior scan and were not re-verified in this focused run.

## Storefront APIs

- `GET /api/storefront/search?countryCode=...&q=...&limit=...&offset=...`: validates query bounds and returns tenant-scoped product summaries and count (prior scan).
- `GET /storefront/catalog-images/{id}`: proxies the backend image response with a signed host; permits only JPEG, PNG, WebP or GIF content types and adds `nosniff` (prior scan).
- `GET /api/payment-return`: returns `410` because payment returns are disabled (prior scan).

## UCP Discovery and Operations

Prior scan documented `GET /.well-known/ucp`, `GET /ucp/v1`, catalog search/lookup, cart and checkout-session operations, and JSON-RPC `POST /ucp/mcp` / `POST /ucp/v1`. These APIs were not re-verified in the current scan. Checkout completion does not authorize payment or place an order. UCP idempotency is process-local, limited to ten minutes, and bounded to 500 cache entries; it is not durable across restarts or instances (prior scan).

## Catalog Import CLI

`npm run catalog:import --workspace=@dtc/backend -- --source-dir <directory>` reads `parts.csv`, `colors.csv`, `part_categories.csv`, `catalog-manifest.json`, and optionally `images.csv`. It logs `accepted`, `imported`, `updated`, `held`, `rejected`, `unmatched`, held-row details and source version. Invalid rows are stored as held exceptions; the importer reports rejected count as zero until Admin disposition. See `docs/catalog-data-acquisition.md` for required columns, provenance and rights checks. This is a local Medusa exec command, not an HTTP API.

## API Contract Limitations

- No OpenAPI document was identified in the prior scan; that broader finding was not re-verified.
- External catalog acquisition is not exposed as an API or scheduled job.
- Catalog exception handlers authenticate Admin users and enforce action/transition rules in route and service code.
- The catalog API routes do not define a separate rate limiter in the inspected paths.
- Error responses mainly use Medusa errors or route-specific JSON; a single documented error envelope was not identified in the prior scan.
