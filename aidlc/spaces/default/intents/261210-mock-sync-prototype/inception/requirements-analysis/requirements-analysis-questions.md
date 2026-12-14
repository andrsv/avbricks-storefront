## Q1. [Product] Import and confirmation access

You will test as the platform owner and demo store owner/operator, and may invite buyers to test the storefront. Who should be allowed to start the mock import and approve imported data before Products are created?

- A. Only the platform owner
- B. The demo store owner/operator
- C. Both the platform owner and the demo store owner/operator
- D. Any demo user, including invited buyers
- E. Not yet defined
- X. Other (please specify)

[Answer]: C. Both the platform owner and the demo store owner/operator

## Q2. [Product] Store listing price and inventory quantity

The shared catalog identifies an item, while each store has its own sellable listing and inventory. Where should the selling price and starting quantity come from for each confirmed item?

- A. Use mock API values and show them for confirmation
- B. Have the operator enter the values during review
- C. Use editable demo defaults
- D. Create without sellable inventory until values are provided later
- E. Not yet defined
- X. Other (please specify)

[Answer]: A. Use mock API values and show them for confirmation

## Q3. [Product] Repeated mock imports

The demo data is resettable and the import will be run repeatedly for testing. If a later run returns an item that was imported before, how should the demo behave?

- A. Update existing records by provider item identity without duplicates
- B. Create a batch and hold duplicate candidates for review
- C. Require resetting demo data before each run
- D. Skip duplicates and report them
- E. Not yet defined
- X. Other (please specify)

[Answer]: A. Update existing records by provider item identity without duplicates

## Q4. [Product] Partial failure during Product creation

After you confirm an import, creating a Product, listing, or inventory record could fail for an individual item. How should the rest of the batch behave?

- A. All-or-nothing rollback if any item fails
- B. Allow partial completion and report successes and failures
- C. Keep the whole batch pending until all item errors are resolved
- D. Allow partial completion but require a reset before retrying
- E. Not yet defined
- X. Other (please specify)

[Answer]: A. All-or-nothing rollback if any item fails

## Consolidated Summary Confirmation

- Import access: both the platform owner and demo store owner/operator may start and approve the import.
- Listing price and starting quantity: use the documented BrickLink inventory fields and show the mock values for confirmation.
- Repeat imports: identify prior records by provider inventory identity, show field differences, and recommend a direction based on the store's master/slave role; store updates are enabled and remote updates are disabled.
- Selection and fixture: the owner can select importable items; unavailable items are disabled with a reason; the fixed fixture has 20 items, 19 catalog-matched and one fake, so at most 19 Products are created.
- Partial failure: roll back the entire batch if any item's Product, listing, or inventory creation fails.
- Demo setup/reset proposal: create or reuse the same demo owner and store; reset only importer-generated mock data and preserve those identities.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

## Q5. [Product] Repeat-import differences and direction

On later imports, how should the store owner review and apply differences between received mock data and current store data?

- A. Show the differences, let the owner select items to update in the store or remote, and recommend a direction based on the store's role; store updates are enabled and remote updates are disabled
- B. Automatically apply every received value to the store
- C. Only show differences without update choices
- D. Use the same update direction regardless of store role
- E. Not yet defined
- X. Other (please specify)

[Answer]: The repeat-import should work differently depending if the store is master or slave, if it is slave, The differences should be documented in a way so that the store-owner can review the differences. It should have options for selecting which items should be updated in store according to the data received, and which items should be updated in remote according to the data in store, there should be a recommendation based on if the store is master or slave. Updating remote should be disabled for now, while updating store should be enabled.

## Q6. [Product] Selectable items and fixed fixture

How should the first demo fixture handle items that cannot be imported?

- A. Require every fixture item to match the catalog and be importable
- B. Use 20 items, with 19 catalog items and one fake item shown as disabled; let the owner select which importable items to import
- C. Import unmatched items as store-only Products
- D. Not yet defined
- X. Other (please specify)

[Answer]: The products imported should be stored in a way so that store owner should be able to select which items should be imported or not. If some are not possible to import, then it should be stated (disabled those products). For the first version, let's just hard code 20 items. 19 which belongs in catalog and 1 fake.
