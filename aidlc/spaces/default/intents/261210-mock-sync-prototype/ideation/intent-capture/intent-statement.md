# Intent Statement

## Sources

- [desc] Initial description: "thanks, lets continue on that path"

## Problem Statement

Imported catalog records are reference data and do not appear in Admin Products as sellable items. This initiative tests a path from external import through shared-catalog matching to a store-specific sellable item, while exploring how platform and provider data relate. [Q4] [Q6] [Q9] [Q13]

## Target Customer

The initial user is the platform owner, who will also test as the owner and operator of the first store. Store owners and operators are often the same person. A few buyers may be invited to test the storefront, and approximately five customers of the owner's other application are potential future prospects, not confirmed customers. [Q5] [Q8] [Q9]

## Success Metrics

Complete one GUI-started mock BrickLink import using BrickLink's documented API shape. Review and confirm the imported data, then create 20 catalog-linked sellable Medusa Product records in the first store and link each store listing and inventory. Treat this initial import as independent of the store's eventual master/slave role. [Q11] [Q13] [Q14] [Q17] [Q18] [Q19] [Q21]

## Initiative Trigger

The Admin visibility gap and the need to understand platform-versus-provider data relationships before live integrations are driving the work. [Q6] [Q7]

## Initial Scope Signal

- **Workflow-selected:** `poc`. [scope]
- **User-confirmed product boundary:** Build a retained in-app demo and test environment with a reusable demo user and store, resettable mock data, and mock APIs. Start with one store while keeping future multi-store support possible. [Q3] [Q9] [Q12]
- **First-version behavior:** Provide a GUI flow that requests an import from a mock API using BrickLink's documented API shape. Present imported items for review and confirmation; create Product records for the confirmed catalog-linked items and link their listings and inventory. Start with 20 items in the demo store. Hold unmatched imports for review; defer custom store-only items. Keep this initial import independent of the store's eventual master/slave role. [Q10] [Q11] [Q13] [Q14] [Q17] [Q18] [Q19] [Q21]
- **First-version exclusions:** No live marketplace integrations or writes, scheduled syncing, reservations, payments, or fulfillment. [Q7] [Q14]
- **Future internal master/slave exploration:** Store roles may have different or unavailable functions. An internal API could sync between master and slave stores so both roles can be tested, with future connections to other solutions in mind. This is future exploration, not part of the first flow. [Q18] [Q20]
- **Future provider direction:** Explore the platform as master for BrickLink stores and as a slave for Bricqer stores; defer Bricqer integration until its private documentation is available. [Q12] [Q15] [Q17]

## Assumptions & Open Questions

- Detailed field-level ownership and authority between the platform and external providers remain undecided; the first import does not choose a permanent owner for every field. [assumption] [Q4] [Q18] [Q20]
