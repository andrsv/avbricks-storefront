# Requirements Analysis Questions

## Q1. [Product catalog] Where should imported part categories be used?

The catalog import resolves category IDs and names from `part_categories.csv`, but the mock import does not assign Medusa Product categories.

A. Assign imported Products to matching existing Medusa Product categories; surface categories with no match for review.
B. Keep categories as catalog reference data only; do not assign Product categories.
C. Use categories only for storefront browsing or filtering; do not assign Medusa Product categories.
X. Other (please specify)

[Answer]: X: I think I want to add new Medusa Product Categories. I would also probably want main categories like part, set etc. Are there any reason not to add Medusa categories? Also, I don't want the original categories as I will not sell shirt/merch/pants and sweatshirts. Do you have some suggestions on how to organize it? Feel free to take inspiration from bricklink and brickowl

**Additional direction:**

> yes, I sell both sets and minifigures, I see that the rebrickable downloadable file has both files, so you should be able to update the script to extract info about sets and minifigures also. I see that rebrickable also have mapping info for bricklink, brickowl and lego as well. Those mappings will be very relevant for us. And I know the mappings sometimes change, so we should be able to handle changes to the mapping. We will use rebrickable id's as our default id's.
>
> they also has brickset and LDraw id's. Here's the full list: External systems
> BS Brickset · BL BrickLink · BO BrickOwl · LE LEGO · LD LDraw
>
> and we should probably store this as an enum or in database or something like that: Part relationships
> P Print · R Pair · B Sub-Part · M Mold · T Pattern · A Alternate

## Q2. [Product catalog] How should items with the same part number be grouped?

The part number (`part_num` from `parts.csv`) can have multiple colors. The current import creates separate Products for different color, condition, and price groups.

A. Create one Medusa Product per part number, with each color/condition combination as a variant with its own stock and price.
B. Keep separate Products for each part number, color, condition, and price group.
C. Group by part number for Admin/catalog review, but keep separate storefront Products for each color.
X. Other (please specify)

[Answer]: A

## Q4. [Product catalog] Which Rebrickable catalog categories should be sellable?

Earlier you excluded apparel and merchandise categories, then said anything in the Rebrickable catalog should be sellable. These imply different scopes; MOC content remains excluded under the Terms of Service.

A. Import and make sellable all catalog entities and part categories in the official Rebrickable downloads, including apparel and merchandise.
B. Make parts, sets, and minifigures sellable, but continue to exclude apparel and merchandise categories.
X. Other (please specify)

[Answer]:

## Q3. [Storefront] What quantity behavior should shoppers get?

The cart currently has a fixed maximum of 10, and the storefront does not show available stock. The reported inventory error's exact cause is still unknown.

A. On product pages and in the cart, show the available count and allow any positive quantity up to that stock, with a clear message if stock is insufficient.
B. Apply the quantity selector and stock count in the cart only; adding from a product page remains one item at a time.
C. Allow quantities beyond current stock (backorders).
X. Other (please specify)

[Answer]: A
