# API Documentation

## Medusa Backend — Custom Routes

| Method and path | Contract | Tenant/auth behavior |
|---|---|---|
| `POST /admin/tenants` | JSON `{ name, slug, domain }`; creates an active tenant; returns `201 { tenant }`. | Requires authenticated Medusa `user`; domain must be a subdomain of `TENANT_PLATFORM_DOMAIN`. |
| `POST /admin/tenants/:id/invitations` | JSON `{ email, role? }`, role `owner` or `staff` (defaults to `staff`); returns `201` with invitation data and one-time token. | Requires authenticated Medusa `user`; invitation is delivered out of band. |
| `POST /seller/invitations/accept` | JSON `{ invitation_id, token }`; returns `{ membership }`. | Seller bearer/session identity plus host-resolved tenant; acceptance checks identity email, token, expiry, tenant and single-use state. |
| `GET /storefront/tenant` | Returns `{ tenant: { id, slug, domain } }`. | Requires signed storefront host context and resolves an active tenant. |
| `GET /storefront/products` | Query: `id`, `handle`, `variant_id`, `collection_id`, `category_id`, `option_value_id`, `q`, `offset`, `limit`; returns `{ products, count, offset, limit }`. Defaults: offset `0`, limit `12`; limit max `100`. | Signed host context; only published products linked to the resolved tenant are returned. |
| `GET /storefront/catalog-images/:id` | Returns an approved image file with MIME type, `nosniff` and cache headers. | Requires signed tenant host; asset must record commercial use and attribution and resolve inside configured storage. |
| `GET /admin/custom`, `GET /store/custom` | Starter routes return HTTP 200 without domain payload. | No project-specific contract. |

The backend's file-based Medusa auth route `/auth/seller/seller-emailpass/register` accepts invited seller credentials through the Medusa auth provider. The README specifies an invited email and password of at least 12 characters. Seller requests use an actor distinct from Medusa admin.

## Medusa Middleware Contract

- `/store/*` and `/storefront/*` resolve tenant context from HMAC-signed `x-storefront-host` and `x-storefront-signature`; the signing secret must be at least 32 characters.
- `/seller/*` adds Medusa seller authentication and requires an active `owner` or `staff` membership, except invitation acceptance.
- Cart create/update stamps `metadata.tenant_id`; cart access and line-item variant/product links are checked against the current tenant.
- Global `GET /store/products`, `GET /store/products/:id` and `POST /store/search` are blocked in favor of tenant-scoped storefront catalog APIs.
- Cart completion and payment-collection/session creation are rejected until payment is configured.

## Next.js Storefront Routes

- `GET /api/storefront/search?countryCode=...&q=...&limit=...&offset=...` — same-origin search proxy returning product id/title/handle/thumbnail and count.
- `GET /storefront/catalog-images/:id` — proxies an image with signed host context and accepts only supported image MIME types.
- `POST /[countryCode]/cart/add` — parses product/variant form data, validates region/variant and adds a bounded-quantity item.
- `GET /[countryCode]/cart/resume/:cartId` — validates open cart and redirects to checkout preparation.
- `GET /[countryCode]/products/:handle/markdown` — Markdown product representation; rewrites also serve `.md` and `Accept: text/markdown`.
- `GET /api/payment-return` — `410`, payment returns disabled.
- `GET /buy/:items` — UCP permalink that creates a cart from variant/quantity pairs then redirects to checkout preparation.

## UCP REST and MCP

- `GET /.well-known/ucp` advertises UCP shopping capabilities and REST/MCP endpoints.
- `GET /ucp/v1` lists the REST operation paths; `POST /ucp/v1` accepts MCP JSON-RPC messages. `POST /ucp/mcp` is the MCP endpoint; `GET` there returns 405.
- REST capabilities use UCP version `2026-08-25`:
  - `POST /ucp/v1/catalog/search` — search by query/context country and cursor pagination.
  - `POST /ucp/v1/catalog/lookup` — lookup product, variant or handle identifiers.
  - `POST /ucp/v1/cart` — create cart; `GET|PUT|DELETE /ucp/v1/cart/:cartId` — retrieve, replace line items, cancel.
  - `POST /ucp/v1/checkout-sessions` — create from cart or line items; `GET|PUT /ucp/v1/checkout-sessions/:id` — read/update.
  - `POST /ucp/v1/checkout-sessions/:id/complete` — reports current session; open checkout requires buyer escalation rather than taking payment.
  - `POST /ucp/v1/checkout-sessions/:id/cancel` — cancels an open session.
- Line items are constrained to 50 entries, each quantity `1..100`; catalog search and lookup cap result identifiers. Idempotency keys are held in process memory for ten minutes and are instance-local.
- UCP responses include version/capability metadata and no-store caching. Payment handlers are empty; checkout preparation returns a buyer-facing continuation URL.

## Error and Status Behavior

Validation uses Medusa errors or route-specific JSON/text responses. Tenant misses generally appear as not found; malformed query values are invalid data; unknown search country is 400; absent product/variant is 404 or UCP item-unavailable; disabled payment paths are denied. Exact error envelope details are framework- or handler-specific rather than globally normalized.
