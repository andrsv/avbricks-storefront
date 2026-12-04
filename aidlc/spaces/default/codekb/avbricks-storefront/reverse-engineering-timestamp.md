# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-02
- Commit: ef89bf597090bc6963d8b2ed30b2a6fe342dbde6

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: storefront-plans
fingerprint: bbaf244437b48133d6d28d7eeeaf285a00545c15
analyzed:
  paths:
    - ./
  components:
    - Next.js Storefront
    - Medusa Backend
    - Tenant Module and Seller Authentication
    - Catalog Module and Importer
    - Tenant-Scoped Storefront API
    - UCP REST/MCP Adapter
    - PostgreSQL
    - Redis Background Workers
shallow:
  paths:
    - apps/storefront/src/modules/
    - apps/storefront/src/app/[countryCode]/
```
