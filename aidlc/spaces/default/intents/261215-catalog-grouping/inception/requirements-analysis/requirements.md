# Requirements Analysis

## Intent Analysis

Extend the Rebrickable catalog import so the storefront can organize and sell parts, sets, and minifigures; group a part across colors without losing per-variant stock or price; and retain cross-catalog identifiers and part relationships. Make stock-aware quantity selection usable beyond the current 1–10 limit, and identify Rebrickable as the catalog data source.

## Sources

- [desc] Initial description: We have a file named part_categories.csv. It should be used when categorizing the items. Also, the part_num from parts.csv should be used when grouping parts. For example, each part can have multiple colors.
- [scope] Workflow-selected scope: bugfix.
- [Q1] `requirements-analysis-questions.md` — curated Medusa Product Categories; exclude categories for merchandise not sold; import sets and minifigures; use Rebrickable IDs as canonical IDs; retain mappings for Brickset, BrickLink, BrickOwl, LEGO, and LDraw; represent part relationships with their source codes.
- [Q2] `requirements-analysis-questions.md` — one Product per part number, with a variant per color/condition combination and separate stock and price per variant.
- [Q3] `requirements-analysis-questions.md` — show available quantity on product pages and in the cart; remove the fixed maximum of 10; do not allow quantities above stock.
- User direction: “We should follow the rebrickable terms and inform about our datasource somewhere discrete.”
- Rebrickable Terms of Service: `docs/references/rebrickable-terms-of-service.md`, especially §§ 5.1–5.4 and 6.1–6.2.
- Brownfield evidence: `aidlc/spaces/default/codekb/avbricks-storefront/business-overview.md`, `architecture.md`, and `code-structure.md`.

## Functional Requirements

### Catalog import and categorization

**FR1 — Import catalog entity types.** The catalog import shall ingest Rebrickable parts, sets, and minifigures from the official catalog download files, including the identifiers and source attributes needed to distinguish and display each entity.

- Given a valid Rebrickable catalog download containing these entity files, when the import completes, then the catalog contains the supplied part, set, and minifigure records keyed by their Rebrickable identifiers.
- Given a required entity or mapping file is missing or invalid, when import validation runs, then the import reports the affected file and does not silently treat the incomplete data as a successful full import.

**FR2 — Use a curated store category tree.** The import shall create or maintain Medusa Product Categories organized around the sellable inventory, with top-level categories for Parts, Sets, and Minifigures. Apparel and other merchandise categories that the store does not sell shall not be created from the source taxonomy.

- Given a part has a source category in `part_categories.csv`, when it is imported, then the category is mapped to the relevant curated Parts category.
- Given a source category has no approved store-category mapping, when it is imported, then it is surfaced for review rather than silently assigned to an unrelated category.
- Given a set or minifigure is imported, when it is assigned to the store taxonomy, then it appears under Sets or Minifigures respectively; source subcategories are used only where available and applicable.

### Product identity and cross-catalog data

**FR3 — Group parts by part number.** The mock import shall create one Medusa Product for each part number (`part_num`). Each distinct color and condition combination shall have its own variant, with its own inventory and source unit price; repeated rows for the same combination shall contribute to that variant's summed quantity.

- Given source rows share a part number but differ in color or condition, when imported, then they are represented as variants of the same Product and retain separate stock and price.
- Given source rows share the same part number, color, and condition, when imported, then their quantities are combined without creating duplicate variants.
- Given a set or minifigure is imported, when its Product identity is assigned, then its Rebrickable identifier is the canonical identity; it is not grouped by a part number.

**FR4 — Retain external catalog mappings.** For each imported entity, the catalog shall retain every external identifier provided by Rebrickable, associated with its external system code: `BS` (Brickset), `BL` (BrickLink), `BO` (BrickOwl), `LE` (LEGO), and `LD` (LDraw). These systems shall be represented as database-backed reference data with stable source codes and labels, rather than free-form strings. A missing mapping shall remain absent rather than being fabricated.

- Given a Rebrickable record contains an external identifier, when imported, then the identifier is stored against the same canonical Rebrickable entity and the correct external system code.
- Given a later catalog download changes an external identifier for a Rebrickable entity, when imported, then the current mapping reflects the new source value without changing the entity's Rebrickable identity or creating a duplicate entity.
- Given an external identifier conflicts with a different Rebrickable entity, when the import detects the conflict, then it is surfaced for review and is not silently reassigned.

**FR5 — Retain part relationships as structured data.** The catalog shall store each supplied part relationship with its Rebrickable source and related-part identifiers and its relationship code and label. Relationship types shall be database-backed reference data with stable codes, rather than free-form strings. The initial types are `P` (Print), `R` (Pair), `B` (Sub-Part), `M` (Mold), `T` (Pattern), and `A` (Alternate).

- Given a part relationship is present in the source files, when imported, then its source ID, related ID, and relationship type are queryable separately from category and display-name fields.
- Given a relationship type is not recognized, when import validation runs, then it is preserved or surfaced for review rather than silently discarded.

**FR6 — Support stock-aware quantities.** Product pages and cart lines shall show the available quantity and allow selection of any positive whole quantity up to the currently available stock, without a hard-coded maximum of 10.

- Given a variant has available stock, when a shopper selects a quantity, then every quantity from 1 through that available count can be selected.
- Given the selected quantity exceeds current availability, when the cart is updated or inventory has changed, then the shopper receives a clear stock-related message and the cart does not imply the unavailable quantity was accepted.
- Given the available stock is zero, when a shopper views or updates the item, then an unavailable quantity cannot be added.

**FR7 — Identify the data source discreetly.** The storefront shall display a discreet text attribution, proposed as “Catalog data sourced from Rebrickable.” It shall not imply Rebrickable endorsement or use the Rebrickable logo.

- Given a shopper views the storefront, when the page footer is rendered, then the source attribution is visible as readable text without dominating the shopping experience.

## Non-Functional Requirements

**NFR1 — Canonical identity and import idempotence.** Rebrickable identifiers shall remain the canonical catalog identity. Re-importing the same source data shall not create duplicate catalog entities, Products, variants, or mappings.

- Pass when two consecutive imports of the same dataset produce the same entity and mapping counts and no additional duplicate records.

**NFR2 — Mapping integrity.** External mappings shall remain associated with the correct canonical entity and system code.

- Pass when a mapping update changes the active value for that entity, retains any configured change history, and a collision is reported for operator review without silently moving the identifier to another entity.

**NFR3 — Inventory correctness.** Storefront quantity selection shall reflect current available inventory, while Medusa's server-letside inventory validation remains authoritative.

- Pass when a quantity within available stock succeeds and an unavailable quantity is rejected with a clear message; no storefront-only selector change bypasses inventory validation.

## Constraints

- Rebrickable IDs are the default canonical IDs. External system IDs are mappings, not replacements for canonical identity.
- The source of catalog data is the official Rebrickable API or Downloads page; automated scraping or automated traffic outside the methods allowed by the Terms of Service is out of scope.
- Rebrickable MOC-related data and images shall not be imported or used. Rebrickable content shall not be used to train AI or machine-learning models.
- Rebrickable's terms state that a statement identifying Rebrickable as the data source is appreciated. The store will provide the requested attribution.
- Any use of catalog images remains subject to their own rights; the Terms of Service notes that some images are LEGO-owned and does not establish permission for their use.

## Assumptions & Open Questions

- [assumption] The official download contains the required parts, sets, minifigures, external mappings, and relationship data. Exact filenames and field layouts were not part of the focused Reverse Engineering snapshot and must be checked against the actual download during implementation.
- [assumption] When a mapping changes, the latest source value becomes current while the prior value is retained as change history; conflicting mappings are held for review. The user requested support for mapping changes but did not specify the history or conflict-resolution policy.
- [assumption] The curated category tree starts with Parts, Sets, and Minifigures. Part subcategories are created only for sellable inventory and mapped from applicable source categories; the full leaf taxonomy can be refined after inspecting the source data.
- [assumption] “Available quantity” means stock available to this tenant and variant, not total catalog quantity across all sellers.
- Open question: The exact wording and footer placement of the Rebrickable attribution should be confirmed during UI implementation; the proposed text and location above are the working default.

## Out of Scope

- Importing or selling apparel, merchandise, MOCs, or MOC images.
- Scraping Rebrickable or automating traffic outside the API and official Downloads page.
- Allowing backorders or quantities above available inventory.
- Changing how stock is sourced or replenished beyond exposing and respecting the available quantity.
- Choosing rights or permissions for images not covered by the catalog data import.
