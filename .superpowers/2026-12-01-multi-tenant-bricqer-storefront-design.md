# Multi-tenant Bricqer storefront design

**Status:** Approved by user  
**Date:** 1 December 2026

## Intent

Create a separate, sellable storefront platform for the user's own store and other stores. Each store connects to Bricqer, which remains the source of truth for inventory, prices, reservations, and fulfillment. Shoppers can browse and search store inventory, use a cart, and begin checkout.

The application must live outside the current `avbricks-vue3` project. Proposed sibling path: `C:\Users\AndersVik\dev-other\avbricks-storefront`. The current app's Lambda/DynamoDB architecture will not be reused.

## Goals

- Support multiple independent store tenants from the first release.
- Let a platform administrator provision and invite each tenant; use a platform subdomain per storefront initially.
- Provide each tenant with a customer-facing storefront, product discovery, cart, and checkout flow.
- Limit the initial catalog to individual loose parts; set listings are deferred.
- Integrate with Bricqer's Custom Marketplaces API, subject to Bricqer's onboarding and API contract.
- Use PostgreSQL transactions for application-owned state.
- Provide a script to create the PostgreSQL application database and apply Medusa's migrations.
- Provide a responsible commercial-catalog data acquisition plan with attribution and image-license boundaries.

## Non-goals

- Rebuild Bricqer's inventory, pricing, picking, shipping, or order-fulfillment systems.
- Copy or redistribute Bricqer's full part catalog or image gallery without written permission.
- Scrape or rehost BrickLink or BrickOwl catalog data or imagery.
- Implement direct BrickLink/BrickOwl integrations in the first release; Bricqer already synchronizes a seller's connected channels.
- Select a payment processor in this design. Payment-provider research is a separate decision.

## Anti-goals and safety boundaries

- Never treat Medusa sales channels, regions, or storefront domains as tenant security boundaries.
- Never trust a client-supplied tenant identifier to authorize access.
- Do not charge a customer before the Bricqer order/stock-acceptance flow is defined and succeeds.
- Do not duplicate Bricqer quantity or price as an independent source of truth.
- Do not use any catalog/image asset for which commercial reuse rights are not established.

## Approaches considered

1. **Medusa with a custom shared multi-tenant layer — selected.** Medusa provides PostgreSQL transactions, cart/checkout primitives, workflows, and extension points. It is self-hostable and fits the desired custom platform, but tenant ownership and authorization must be implemented and tested across API, admin, background jobs, and all tenant-owned records.
2. **OroCommerce Enterprise with native multi-organization isolation.** This is the closest verified self-hosted PostgreSQL option with native organization separation. It is commercial, quote-based, and a broader/heavier platform; the seller-tenant fit and Bricqer extension effort need validation.
3. **commercetools with SaaS Project isolation.** It offers native isolated projects but does not provide the customer-controlled PostgreSQL transaction layer desired here. Saleor channels do not meet the strict tenant-isolation requirement.

## Proposed architecture

- **Backend:** Medusa v2, self-hosted, with a custom tenant module and tenant-aware authorization. One shared application deployment is the initial working assumption; all tenant-owned products, carts, customers, orders, configuration, integration records, and administrative operations must be scoped by tenant on the server.
- **Storefront:** The Medusa-maintained Next.js storefront starter, in the separate sibling project.
- **Tenant onboarding and routing:** A platform administrator provisions tenant records and invites store owners. Resolve the tenant from its assigned platform subdomain; custom domains are a later enhancement.
- **Database:** PostgreSQL for Medusa and platform-owned data. A Node.js bootstrap script reads database connection settings from environment variables, creates the target database if absent, and applies Medusa-managed migrations. Do not hand-maintain a second schema for Medusa tables.
- **Background work:** Medusa worker mode and Redis/infrastructure for asynchronous synchronization, retries, and reconciliation. The app is conventional server/worker infrastructure, not Lambda/DynamoDB.
- **Bricqer:** Implement the Custom Marketplaces API as a connector/provider. Bricqer owns live inventory, prices, reservations, and fulfillment status. Storefront availability is read from/synchronized from Bricqer; order submission and updates must use the Bricqer-approved marketplace flow. Keep local integration state durable and use idempotency, retries, and reconciliation because PostgreSQL transactions cannot atomically include remote Bricqer calls.
- **Payments:** Keep checkout behind Medusa's payment-provider abstraction. Each tenant is expected to connect a merchant account and receive its sales, but the provider and settlement mechanics are intentionally undecided. Do not enable live payment capture until the provider is selected and Bricqer confirms order acceptance/reservation semantics.
- **Catalog and images:** Use official Rebrickable bulk catalog CSVs as the initial catalog-data candidate, preserving required attribution. Use bulk LDraw renders only where the relevant license terms are retained and respected. Treat catalog metadata and image rights separately. Do not use Bricqer gallery assets outside a confirmed licensed integration.

## Data acquisition plan

1. Request the official Rebrickable bulk CSV downloads rather than scraping or repeatedly calling the API. Begin with part, color, and category records needed to identify store listings; add set/inventory data only if the storefront actually sells sets.
2. Keep the Rebrickable source attribution visible in the storefront or its legal/about area and record dataset source/date/version during imports.
3. Fetch only the published bulk LDraw-rendered images where needed; record their license/provenance and provide required attribution. Do not substitute LEGO-owned element photos or Bricqer images without separate permission.
4. Map each Bricqer listing to licensed catalog identifiers; keep tenant stock, pricing, condition, and location authoritative in Bricqer. Make unmatched catalog rows visible for review rather than silently inventing matches.
5. Before import/launch, verify the current source terms and coverage. See `docs/research/lego-catalog-and-image-licensing.md` and `docs/research/bricqer-marketplace-api-and-data-rights.md`.

## First-release scope

- Establish the standalone Medusa/Next.js project and PostgreSQL setup.
- Define and test tenant-scoped access before exposing store/customer/order data.
- Build loose-part catalog browsing, search, product detail, cart, and checkout preparation.
- Implement the Bricqer connector only after Bricqer provides the Custom Marketplaces onboarding and API details.
- Keep payment-provider implementation gated on the separate provider investigation and the Bricqer order flow.
- Do not treat production multi-store checkout as complete until Bricqer has approved/connected the marketplace and the end-to-end order/payment failure cases are tested.

## Constraints and open dependencies

- Bricqer's public Custom Marketplaces announcement does not specify the complete API contract, payment handoff, idempotency guarantees, rate limits, or cancellation semantics. Obtain these from Bricqer before finalizing order orchestration.
- Bricqer's public docs do not grant general rights to download or redistribute its part information or gallery. Obtain written clarification before using those assets beyond documented Bricqer integrations.
- Medusa's multi-tenancy is custom work and a security-critical requirement. Tenant-scoping must cover API endpoints, admin access, workflow execution, workers, and all reads/writes; test cross-tenant access denial.
- Hosting provider, production domain strategy, payment provider, tenant subscription/fees, tax treatment, and shipping options are not selected here.
- The new application must be created outside the current repository. Research/design notes remain in this repository.

## Acceptance criteria

- A new Medusa backend and Next.js storefront can run from the separate project directory against PostgreSQL.
- The database bootstrap is repeatable, does not embed credentials, reports setup failures, and invokes Medusa migrations.
- Automated tests prove a tenant cannot read or modify another tenant's catalog, cart, customer, order, configuration, or Bricqer connection.
- Bricqer inventory/order updates are processed idempotently and recover from retries or temporary outages without creating duplicate orders or stock.
- Product catalog imports preserve required Rebrickable attribution and source provenance; unlicensed Bricqer/BrickLink/BrickOwl assets are not imported.
- Checkout cannot charge before the approved Bricqer stock/order flow is satisfied; live payment behavior remains disabled until its provider and Bricqer semantics are confirmed.

## Decisions made

- Multi-tenant from the first release.
- Platform-admin-provisioned tenants and platform subdomains for the first release; custom domains later.
- Loose LEGO parts only for the initial catalog; set listings are deferred.
- Medusa is the primary candidate, with custom tenant isolation; OroCommerce Enterprise remains the native-isolation alternative.
- Bricqer remains authoritative for inventory and fulfillment, with the Custom Marketplaces API as the intended connector.
- PostgreSQL; no Lambda/DynamoDB.
- The standalone app uses Medusa's Next.js storefront starter and lives at the proposed sibling path.
- Payment provider selection is explicitly deferred; each tenant is expected to receive its own sales through a connected merchant account.
- Licensed Rebrickable CSVs/LDraw renders are the initial catalog-data candidates; Bricqer gallery reuse needs written rights clarification.
