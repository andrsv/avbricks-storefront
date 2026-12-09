# Requirements Analysis Questions

## Q1. [operations engineer] Local database actions

You asked to set up the catalog on localhost, and the earlier inspection found no catalog tables in `medusa_storefront`. How far should this work go against your local database? Production will remain untouched.

A. Apply pending catalog migrations and then import catalog metadata after you provide the source directory.
B. Apply the catalog migrations, but leave catalog data import for later.
C. Prepare the reproducible steps and code only; make no local database changes.
X. Other (please specify)

[Answer]: A, I dont have a source directory, but you created some scripts, so it should be possible to download the catalog metadata. Follow-up: "I've downloaded the terms and api info. I've also downloaded the catalog, and i downloaded the images for dark red color 320. The url to download all images for dark red color is https://cdn.rebrickable.com/media/downloads/ldraw/parts_320.zip. The other colors have similar files" Follow-up: "continue, I want the photos downloaded (with a plan for downloading it to prod as well, and I want the catalog imported into my database, including running migration scripts if necessary"

## Q2. [operations engineer] Catalog source files

Which local directory should supply the catalog import? The importer expects `part_categories.csv`, `parts.csv`, `colors.csv`, and `catalog-manifest.json`. Image import remains excluded unless current commercial-use permissions and attribution are verified.

A. Use the existing directory I identify in my answer (include the exact path).
B. The source files are not ready; prepare the reproducible process but defer import.
X. Other (please specify)

[Answer]: X, I thought you had made scripts for importing the catalogs and images. Whats the status. Follow-up request: "can you make a script for downloading the metadata from sources where copyright is ok. In case you need to read any documentation, please store any relevant documentation you find online." The downloaded catalog files are under `catalog/`.

## Q3. [product manager] Metadata download source

The source review is saved in `docs/catalog-metadata-research.md`. Rebrickable appears promising, but its official downloads and terms pages returned HTTP 403, so current reuse terms and exact official download links could not be verified. Which path should this work take?

A. Use Rebrickable only after its current terms and official CSV download links are verified; do not download data before then.
B. Use a different source; I will provide its official license or terms and download endpoint.
C. Keep the existing manual import process and defer a downloader until a clearly permitted source is verified.
X. Other (please specify)

[Answer]: X, show me the links you need to open, and I will downdoad for you. Follow-up: "I've downloaded the terms and api info. I've also downloaded the catalog, and i downloaded the images for dark red color 320. The url to download all images for dark red color is https://cdn.rebrickable.com/media/downloads/ldraw/parts_320.zip. The other colors have similar files"

## Q4. [operations engineer] Image download scope

Your downloaded Rebrickable terms say external use of parts images is permitted subject to conditions, and identify LDraw-rendered parts archives on the Downloads page as the bulk-download source. Should the downloader include image archives as well as metadata?

A. Keep the downloader metadata-only; leave the already downloaded Dark Red images separate for now.
B. Include official LDraw parts archives for all catalog colors, using the `parts_<color_id>.zip` pattern.
C. Include only the already downloaded Dark Red archive (`parts_320.zip`).
X. Other (please specify)

[Answer]: B. Include official LDraw parts archives for all catalog colors, using the `parts_<color_id>.zip` pattern. This follows the request: "I want the photos downloaded" and "The other colors have similar files". Also provide a production download plan; do not download to or change production now.

## Q5. [operations engineer] Metadata archive URLs

The local catalog files are present, but the exact official download URLs for the three importer inputs were not captured, and the Rebrickable Downloads page returns HTTP 403 from this environment. Which direct URLs should the downloader use?

A. I will provide the official Rebrickable URLs for `parts.csv`, `colors.csv`, and `part_categories.csv` in my answer.
B. Use the local files for this setup and defer the downloader until the official URLs are available.
X. Other (please specify)

[Answer]: https://cdn.rebrickable.com/media/downloads/all_downloads.zip?1796740042.754888. Verification on 2026-12-09: the supplied URL and the same URL without the query string both return HTTP 200 as application/zip; the archive reports 20,379,207 bytes.

## Q6. [operations engineer] Importing downloaded image assets

The importer treats image assets separately from metadata and requires an `images.csv`, local files, and per-asset rights and attribution evidence. After downloading the LDraw archives, should this work also register the images in the catalog database?

A. Import/register the downloaded image assets locally when the required source and rights evidence is available.
B. Download the image archives only; leave image registration/import for later.
X. Other (please specify)

[Answer]:A

