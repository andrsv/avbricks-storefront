# BrickLink API reference

Last checked: 2026-12-10

## Official documentation

- [BrickLink Store API manual](https://www.bricklink.com/v3/api.page)
- [Authentication](https://www.bricklink.com/v3/api.page?page=auth)
- [Getting started](https://www.bricklink.com/v3/api.page?page=started)
- [API references](https://www.bricklink.com/v3/api.page?page=references)
- [API registration and welcome page](https://www.bricklink.com/v2/api/welcome.page)
- [Legacy single-page API manual](https://static.bricklink.com/alpha/default/api_wiki.html)
- [API Terms of Use](https://www.bricklink.com/v3/terms_of_use_api.page)

The legacy single-page manual is stored locally at [`bricklink-api-legacy-manual.html`](bricklink-api-legacy-manual.html). The user reports receiving direct permission from BrickLink's owner to download and store the documentation in this repository's Git history on 2026-12-10. This records the user's authorization report; it is not an independent legal determination.

## Notes for integration planning

BrickLink documents a REST API over HTTPS. Its authentication uses OAuth 1.0-style HMAC-SHA1 signing, and API registration associates credentials with registered client IP addresses. The documented API areas include catalog items, store inventory, orders, set contents, and price guides. Consult the linked reference for the current endpoint and field details.

The saved HTML is BrickLink's legacy single-page manual. The current v3 manual is rendered by BrickLink's website. No official OpenAPI/Swagger specification or documentation package was found during this review; that does not prove none exists. Use the current v3 pages for current endpoint and field details.

## Local-copy and mock policy

The public [API Terms of Use](https://www.bricklink.com/v3/terms_of_use_api.page) remains linked for future reference. The user's reported direct permission is the basis for storing the legacy manual in Git. Its example OAuth consumer key, token, and signature values were replaced with `REDACTED_EXAMPLE`; do not commit real BrickLink credentials.

For development before a provider integration is approved, use a deterministic mock API with representative responses. Do not put BrickLink credentials in this repository or make live API calls as part of the mock flow. Verify current endpoint details and applicable terms against the official pages before implementing a real connector.
