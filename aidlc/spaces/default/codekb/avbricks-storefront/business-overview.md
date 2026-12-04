# Business Overview

## Purpose

Avbricks Storefront is a multi-tenant loose-parts commerce foundation. It combines a Medusa v2 commerce backend with a Next.js customer storefront, using PostgreSQL for application-owned state. A tenant is resolved from its configured subdomain and sees its own published, tenant-linked products.

## Business Capabilities

- Platform administrators provision tenants and issue seller invitations.
- Sellers register with a separate seller email/password provider and accept an invitation tied to their email, tenant and role.
- Storefront customers browse and search a tenant catalog, manage a cart and enter checkout preparation.
- Operators import Rebrickable parts, colors and categories from downloaded CSVs with source version, license, attribution and content hash provenance. Optional images require explicit rights evidence and files already held in configured storage.
- The storefront exposes Universal Commerce Protocol (UCP) catalog, cart and checkout-preparation interfaces, including REST-shaped routes and MCP JSON-RPC tools.

## Business Boundaries

Bricqer is documented as authoritative for live inventory, prices, reservations and fulfillment. No Bricqer connector or live inventory synchronization was found. Payment authorization, capture and order placement are disabled; the repository states that a written marketplace contract and separate payment-provider decision are prerequisites. Invitation tokens are returned to operators for out-of-band delivery; invitation email is not implemented.

## Primary Actors

- Platform administrator — provisions a tenant and issues invitations.
- Invited seller — registers, accepts a tenant invitation and operates within an active membership.
- Store customer or commerce agent — browses tenant products, prepares a cart and receives a buyer-facing checkout continuation URL.
- Catalog operator — obtains and verifies data rights, then imports catalog files and optional approved images.

## Current State

This is a foundation, not a production-complete marketplace: the host-routed storefront and checkout preparation exist, while tenant-scoped commerce APIs, external marketplace onboarding, live inventory synchronization and payment behavior still require completion and verification. The root README's final status sentence is behind the implementation for storefront host routing and checkout preparation.
