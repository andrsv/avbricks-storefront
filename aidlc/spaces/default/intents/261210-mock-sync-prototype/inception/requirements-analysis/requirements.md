# Requirements Analysis

## Intent Analysis

Build a retained in-app demo and test flow for a BrickLink-shaped mock import. An authorized operator starts the import from the GUI, reviews item differences, selects eligible items, and creates or updates catalog-linked Products, store listings, and inventory in the first demo store. The revised first-version fixture has 20 source records: 19 catalog-matched items and one deliberately fake, non-importable item. The fake item is shown disabled with a reason; importing all eligible items creates 19 Products. This revision refines the earlier 20-Product target from the approved intent. [scope] [Q1] [Q2] [Q3] [Q4] [Q5] [Q6]

## Functional Requirements

### FR1. Authorized import and confirmation

The system shall allow a platform owner or the demo store owner/operator to start the mock import and confirm selected changes. Other demo users, including invited buyers, shall not be able to start or approve an import. [Q1]

**Acceptance criteria**

- Given a signed-in platform owner or demo store owner/operator in the demo environment, when they start an import or confirm selected changes, then the action is accepted.
- Given an invited buyer or another unauthorized demo user, when they attempt either action, then the request is denied and no import or commerce records are created.

### FR2. Documented mock inventory contract

The mock API shall return a fixed fixture shaped as a BrickLink v3 store inventory resource. Each record shall contain `inventory_id`, `item.no`, `item.type`, `color_id`, `quantity` (integer), `unit_price` (fixed-point decimal string), and `new_or_used`. The fixture shall contain 20 records: 19 whose `(item.type, item.no, color_id)` matches a catalog item and one deliberately fake identity with no catalog match. [Q2] [Q6]

**Acceptance criteria**

- Given an authorized operator starts the import, when the application requests the mock data, then it receives exactly 20 records with all listed fields and the documented value types.
- Given the fixture is checked against the shared catalog, then exactly 19 records match and one record does not.
- Given any source record, then `inventory_id` identifies the provider inventory record and the item, color, quantity, condition, and unit price fields are available to the review flow.

### FR3. Difference review, item selection, and disabled items

The GUI shall show each source item alongside its corresponding store data and display the field-level differences. The owner shall be able to select importable items for an update. Items that cannot be imported, including the fake item without a catalog match, shall be visibly disabled and show the reason; they cannot be selected. [Q5] [Q6]

**Acceptance criteria**

- Given the 20-record fixture, when the review screen is displayed, then all records show their provider identity, catalog-match state, and available price and quantity values.
- Given a record matches the catalog, when the owner reviews the difference, then the record can be selected or left unselected for the store update.
- Given the fake record has no catalog match, then it is disabled, displays a no-catalog-match reason, and cannot be selected.
- Given an item is not selected or is disabled, when the owner confirms the selection, then no Product, listing, or inventory change is made for that item.

### FR4. Role-based update recommendation and direction

For each import or repeat-import review, the system shall show the store's master/slave role and recommend an update direction. A master store shall be recommended to update remote data from store data; a slave store shall be recommended to update store data from received mock data. The owner shall be able to select items for store updates or remote updates. Store updates shall be enabled; remote updates shall be disabled and shall not make any remote request or write. [Q5]

**Acceptance criteria**

- Given a store with the master role, when the owner reviews differences, then the recommendation is to update remote data from store data, and that action is visibly disabled.
- Given a store with the slave role, when the owner reviews differences, then the recommendation is to update store data from received mock data, and that action is enabled.
- Given the owner selects eligible items for a store update, when they confirm, then only those selected local records are updated with the corresponding received mock values.
- Given the owner attempts to choose a remote update, then the option remains disabled and no remote call or write occurs.

### FR5. Repeat-import identity and updates

The system shall use `inventory_id` to recognize a previously imported provider inventory record and shall not create duplicate Products, listings, or inventory records for that identity. During a repeat import, the difference review and role-based update controls in FR3 and FR4 shall apply. A selected store update shall apply the received values for the selected item, including `quantity` and `unit_price`. [Q3] [Q5]

**Acceptance criteria**

- Given a source record with a previously imported `inventory_id`, when the owner selects and confirms a store update, then the corresponding existing local records are updated and no duplicate Product, listing, or inventory record is added.
- Given the same fixture is imported twice and all 19 catalog-matched items are selected both times, then the second run leaves the counts at 19 Products, 19 corresponding listings, and 19 corresponding inventory records.
- Given a previously imported item's `quantity` or `unit_price` differs from the received mock value, when the owner selects a store update, then the local value equals the received value after the update.

### FR6. Create catalog-linked sellable records

For each selected, catalog-matched fixture item, the system shall maintain a sellable Medusa Product linked to the shared catalog and the first demo store, with a store listing and inventory. The listing price and starting quantity shall use the mock values shown during review. [scope] [Q2] [Q6]

**Acceptance criteria**

- Given all 19 catalog-matched fixture items are selected, when the initial import succeeds, then exactly 19 sellable Products exist and each is linked to its catalog item and the first demo store.
- Given the successful import, then each Product has a listing and inventory record whose price and quantity match the selected mock values.
- Given the fake unmatched item, then it creates no Product, listing, or inventory record.

### FR7. Reusable demo environment and reset

The demo setup shall create the demo owner and store when absent and reuse the same identities on repeated setup. A reset shall restore the fixed mock fixture and remove only records and review state generated by this demo import; it shall preserve the demo owner, demo store, and unrelated store data. [scope]

**Acceptance criteria**

- Given the demo owner and store do not exist, when setup runs, then one reusable owner and one demo store are created.
- Given setup runs again, then the same owner and store identities remain and no duplicate owner or store is created.
- Given import-generated Products, listings, inventory, and review state exist, when the demo reset runs, then those import-generated records and review state are removed and the 20-record fixture is restored.
- Given unrelated store data exists before reset, then it remains unchanged after reset.

### FR8. Import failure reporting and rollback

If creation or updating fails for any selected local item in a confirmed batch, the system shall report the failure to the operator and leave no partial changes from that batch. [Q4]

**Acceptance criteria**

- Given any selected item fails while a confirmed batch is being written, when the import ends, then the operator receives a failure result and none of that batch's Product, listing, or inventory changes remain persisted.
- Given no selected item fails, then all selected local changes complete successfully and are persisted.

## Non-Functional Requirements

### NFR1. Mock-only external boundary

The demo import shall make zero requests to live BrickLink services, use no real BrickLink credentials, and perform no marketplace writes. This can be verified by exercising setup, import, repeat-import review, reset, and store update flows and observing no outbound requests to BrickLink hosts and no credential access. [scope] [Q5]

### NFR2. Batch atomicity

The import shall have a 100% all-or-nothing outcome for each confirmed local batch: a successful batch persists all selected local changes; a batch with any failed selected item persists zero changes. The failure case shall be verifiable by comparing affected Product, listing, and inventory state before and after the attempted batch. [Q4]

## Constraints

- The first version operates on one demo store; the design should not prevent later multi-store support. [scope]
- The fixed mock fixture has 20 records: 19 catalog-matched and one deliberately fake/unmatched record. With all eligible items selected, the first import produces 19 Products, not 20. This latest user direction refines the earlier 20-Product success metric. [Q6]
- Remote updates remain disabled. The enabled update direction only changes local demo-store records from mock data; it does not connect to or write to a remote marketplace. [Q5]
- The first version excludes live marketplace integrations or writes, scheduled syncing, reservations, payments, and fulfillment. [scope]
- Shared catalog reference records and store-specific sellable commerce records are separate concerns. Product-to-catalog association and store ownership must be explicit in the resulting data. [intent-statement.md; business-overview.md; architecture.md]
- Master/slave role selects the UI recommendation for the current demo flow; it does not establish permanent field ownership or enable remote synchronization. [intent-statement.md; Q5]

## Assumptions

- **A1 [assumption]** `inventory_id` is stable across repeat mock responses and uniquely identifies a provider inventory record. Owner: Product/Architecture. Status: to be verified against the selected fixture contract.
- **A2 [assumption]** The first demo store has one configured role, `master` or `slave`, available to the review flow. Owner: Product/Architecture. Status: unvalidated.
- **A3 [assumption]** A master role means the store is the source of truth and therefore the recommendation is to update remote data; a slave role means received data is the source and therefore the recommendation is to update the store. Owner: Product. Status: proposed in this revision.
- **A4 [assumption]** Reset can identify all records and review state created by this import independently from unrelated demo-store data. Owner: Architecture. Status: unvalidated.
- **A5 [assumption]** The BrickLink `unit_price` is displayed using the demo store's configured currency; currency mapping and precision rules require confirmation in design. Owner: Product/Architecture. Status: unvalidated.

## Out of Scope

- Live BrickLink API calls, credentials, or marketplace writes, including the disabled remote-update option.
- Scheduled synchronization, reservations, payment processing, or fulfillment.
- Bricqer integration and actual master/slave remote synchronization.
- Creating store-only Products for unmatched imports.
- Establishing long-term field ownership or authority rules beyond the role-based recommendation for this demo.

## Open Questions

- The selected inventory representation identifies `inventory_id`, `item.no`, `item.type`, `color_id`, `quantity`, `unit_price`, and `new_or_used`; confirm any additional fields needed for the demo UI or local listing creation.
- What currency and display precision should be used for `unit_price` in the first demo store?
- Which exact catalog fields form the local match key for `(item.type, item.no, color_id)`, and what message should be shown for other mismatch reasons?
- Which master/slave role setting is used for the demo store, and where should the owner see or change it?
- Can Product, tenant link, listing, inventory, and reset operations share a transaction boundary that satisfies the all-or-nothing requirement?
- What performance, accessibility, and operational observability targets are required beyond this proof of concept?

## Sources

- [desc] Initial description recorded in `project-description.json`: "thanks, lets continue on that path".
- [scope] Workflow-selected scope: `poc`; approved mock-only demo boundary in `intent-statement.md`, refined by the current revision feedback.
- [Q1] Import and confirmation access answer in `requirements-analysis-questions.md`.
- [Q2] Listing price and inventory quantity answer in `requirements-analysis-questions.md`.
- [Q3] Original repeat-import identity decision in `requirements-analysis-questions.md`.
- [Q4] Partial-failure behavior answer in `requirements-analysis-questions.md`.
- [Q5] Role-based repeat-import and difference-review direction in `requirements-analysis-questions.md`.
- [Q6] Selectable items and fixed fixture direction in `requirements-analysis-questions.md`.
- BrickLink API v3, Catalog resource representations: `https://www.bricklink.com/v3/api.page?page=resource-representations-catalog`.
- BrickLink API v3, Create Inventory request fields: `https://www.bricklink.com/v3/api.page?page=create-inventory`.
- `aidlc/spaces/default/intents/261210-mock-sync-prototype/ideation/intent-capture/intent-statement.md` - approved goal, demo scope, exclusions, and unresolved field ownership.
- `aidlc/spaces/default/codekb/avbricks-storefront/business-overview.md` - current catalog and commerce boundaries and absent BrickLink import capability.
- `aidlc/spaces/default/codekb/avbricks-storefront/architecture.md` - existing separation between catalog records, Products, tenant links, and inventory.
- `aidlc/spaces/default/codekb/avbricks-storefront/code-structure.md` - relevant existing application components and patterns.
