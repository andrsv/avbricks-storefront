# Requirements: Local-First Catalog Refresh

## Intent Analysis

Provide a safe way to refresh the store's catalog from licensed source data. For now, operators will run refreshes ad hoc using official-source files they have obtained. Clean metadata may publish automatically during an import; exceptions must remain visible for review in Medusa Admin. A weekly cron job is a future enhancement, not part of this implementation. Image acquisition remains separate and is blocked unless commercial-use and attribution rights are verified.

## Functional Requirements

### FR1 — Ad-hoc licensed metadata import

The system shall allow an operator to start an ad-hoc import of official-source part, color, and category metadata from local files, using the existing catalog import entry point.

- **FR1.1** The importer shall require a manifest identifying the official source, retrieval time, source version or file digest, applicable license, and required attribution.
- **FR1.2** The importer shall not scrape catalog pages or fetch from undocumented endpoints. If a documented source and permission for automated acquisition are unavailable, the operator shall supply the official downloaded files; the importer shall not attempt automated acquisition.
- **FR1.3** The import report shall identify the source version/digest and counts of accepted, updated, held, and rejected records.

### FR2 — Validate before publishing

The system shall validate source-level evidence and each metadata row before publishing catalog changes.

- **FR2.1** A source-level license or attribution failure shall block publication of the entire import; the system shall retain the previous published catalog.
- **FR2.2** Valid rows in an otherwise valid source batch shall publish automatically, even when separate rows are held for review.
- **FR2.3** Invalid, unmatched, or ambiguous rows shall not be published. Each held row shall retain its source version, row identifier or source key, validation reason, and review status.
- **FR2.4** A repeated import of unchanged source data shall not create duplicate catalog parts, colors, or image assets.
- **FR2.5** Catalog rows absent from a later source file shall not be silently deleted or unpublished.

### FR3 — Review held records in Medusa Admin

The system shall provide an authenticated Medusa Admin interface for operators to review and resolve held catalog records.

- **FR3.1** An operator shall be able to list held records and inspect their source key, source version, validation reason, and current review status.
- **FR3.2** An operator shall be able to mark an exception rejected or resolved after correcting the source data and revalidating it. A review action shall not bypass source-level licensing checks or row validation.
- **FR3.3** Review actions shall record the actor, action, timestamp, and resulting status.

### FR4 — Keep tenant commerce data separate

The system shall not derive or modify tenant inventory, prices, availability, ownership, or fulfillment data from catalog metadata imports.

- **FR4.1** A failed or rolled-back catalog import shall leave tenant inventory, prices, and tenant-product links unchanged.

### FR5 — Separate image acquisition and import

The system shall treat images as a separate optional input from catalog metadata.

- **FR5.1** The system shall not download, copy, or publish an image unless its source and current permission for the intended commercial use and storage/redistribution are verified and its required attribution is recorded.
- **FR5.2** When image rights are missing, ambiguous, or cannot be verified, the image shall be withheld and the import report shall identify the reason; this shall not be treated as permission to use another site's images.
- **FR5.3** A permitted image import shall validate the source URL, license evidence, attribution, file presence, format, and safe storage key before publishing the asset.

### FR6 — Transaction safety and recovery

The system shall preserve catalog consistency if an import fails during persistence.

- **FR6.1** The accepted catalog changes, import provenance, held-row records, and import result shall commit together; a database failure before commit shall roll back the run without partial publication.
- **FR6.2** An operator shall be able to rerun an ad-hoc import after correcting its input without creating duplicate accepted records or losing existing catalog data.

## Non-Functional Requirements

- **NFR1 — Authorization:** Only authenticated users authorized for Medusa Admin catalog operations may view or change held-record dispositions. Unauthenticated users and seller/storefront users shall not access the review interface or mutate global catalog records.
- **NFR2 — Provenance:** Every published import shall retain a SHA-256 digest of its source files and the manifest's source, retrieval time, version, license, and attribution fields. These values shall be queryable from the import record.
- **NFR3 — Atomicity:** For an injected persistence failure in an import, zero changes from that run shall remain in the catalog or its related provenance/review records; the pre-run catalog state shall remain queryable.
- **NFR4 — Idempotency:** Running the same source files twice shall leave the counts of catalog records unchanged after the first successful import; the second run shall report updates/no-ops without creating duplicate catalog entities.
- **NFR5 — Local operation:** The ad-hoc import and exception-review flow shall operate in the existing local Medusa/PostgreSQL setup and shall not require a cloud scheduler or production deployment.

## Constraints

- Current acquisition instructions identify the official Rebrickable download page, but the project has not verified current terms or an automated download mechanism. Do not fetch data until the current source terms and permitted use are confirmed.
- Catalog metadata rights and image rights are separate. A metadata license does not authorize image use.
- Do not use Bricqer gallery images, BrickLink/BrickOwl content, or LEGO-owned photos without written permission.
- Preserve the existing separation between global catalog reference data and tenant commerce data.
- The project is brownfield: extend existing Medusa catalog services and importer patterns rather than duplicating the catalog.

## Assumptions

- Operators can obtain official metadata files manually and place them in a local source directory for the ad-hoc import.
- The first exception-review interface is a Medusa Admin page, as selected by the user.
- Row-level errors can be held while clean rows publish, but source-level rights failures block the batch.
- A weekly cron schedule is not needed now; any future schedule will invoke the same safe import path and will require its own approved source/terms check.

## Out of Scope

- Implementing or enabling a weekly cron job or other automatic schedule.
- Automated downloading until a documented official download mechanism and its current terms permit it.
- Downloading or importing images until the required commercial-use and attribution evidence is verified.
- Bricqer integration or synchronization of stock, price, reservations, orders, or fulfillment.
- Silent deletion or unpublishing of catalog records missing from a source snapshot.
- Production deployment; the initial flow is local-first.

## Open Questions

- Which official source/version and license will be approved for the next acquisition? The current published terms and any automated-download permissions must be verified before an acquisition is performed.
- If an image source is later approved, what exact license evidence and attribution must be retained for each image?
- For the future weekly schedule, what day, time, timezone, and missed-run policy should be used? The current release remains ad hoc.

## Sources

- User request: “Implement a weekly catalog refresh: automatically acquire and import clean metadata only from official sources whose terms permit it; hold exceptions for review; keep image acquisition separate until commercial rights and attribution are verified. Preserve provenance, tenant inventory/prices, idempotency, and rollback; test failure and repeat-run cases. Keep this local-first.”
- User clarification: ad-hoc refreshes for now; plan a cron job for the future.
- User decision: auto-publish clean metadata updates and review exceptions.
- User decision: review held exceptions in a Medusa Admin page.
- `aidlc/spaces/default/codekb/avbricks-storefront/business-overview.md`
- `aidlc/spaces/default/codekb/avbricks-storefront/architecture.md`
- `docs/catalog-data-acquisition.md`
- `apps/backend/src/modules/catalog/importer.ts`
