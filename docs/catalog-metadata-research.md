# Catalog metadata source research

**Accessed:** 2026-12-09  
**Scope:** Download and reuse of parts, colors, and categories metadata. This is a source review, not legal advice.

## Rebrickable

The user supplied a downloaded copy of Rebrickable's [Terms of Service](https://rebrickable.com/terms/) at `catalog/rebrickable info/rebrickable-terms.md`. Section 5.1 states that the API may be used for any purpose, including commercial use, without licensing or payment, and asks users to acknowledge Rebrickable as the data source. It says full catalog data is also available from the daily-updated Downloads page, which is the preferred method. The copy has no visible retrieval date; direct requests to the [terms](https://rebrickable.com/terms/) and [downloads](https://rebrickable.com/downloads/) pages returned HTTP 403, so the current live text and exact archive URLs could not be independently confirmed.

The same downloaded terms copy says images of sets, parts, and minifigs may be used on external websites or apps subject to its conditions. It identifies LDraw-rendered parts images as available for bulk download from the Downloads page and prohibits automated bulk image downloads from other site locations. It also warns that some catalog images are sourced from LEGO and are subject to LEGO's own terms. These conditions do not establish rights for other image sources.

The directly accessible [API documentation](https://rebrickable.com/api/v3/docs/) and user-supplied copy at `catalog/rebrickable info/rebrickable-api.info` say to use CSV downloads rather than the API for complete catalog lists and warn that the API is overloaded. API calls require a key. List responses are paginated, with a documented maximum page size of 1,000; the average request limit is one per second with limited bursts. The documentation warns that repeatedly ignoring HTTP 429 responses can result in a temporary IP ban.

The terms do not name a standardized data license. Before automating, verify the current Downloads page, exact official archive URLs, and that each image archive is the LDraw-rendered download described by the terms. The user's supplied image URL is `https://cdn.rebrickable.com/media/downloads/ldraw/parts_320.zip`.

## BrickLink

The directly fetched [BrickLink API terms](https://www.bricklink.com/helpLang.asp?topicID=453) redirected to a BrickLink help page containing English terms. They grant a limited, revocable API license, restrict content storage to reasonable periods, require item/product information to be no more than six hours stale (other content no more than 24 hours stale), and state a default allocation of 5,000 calls per day. They also specify attribution and trademark/non-endorsement requirements when BrickLink marks are used. The terms do not establish a general license for bulk catalog-data reuse.

The [official API manual](https://static.bricklink.com/alpha/default/api_wiki.html) documents color and category list endpoints and catalog-item lookup, but this review found no suitable bulk parts download. It also documents API credentials tied to registered client locations. Consequently, BrickLink is not a verified source for this downloader.

## Decision and limitations

**Rebrickable is the supported candidate for a downloader**, based on the first-party terms copy supplied by the user, which permits commercial API use and identifies full catalog downloads as the preferred source. Implementation should use official CSV downloads, acknowledge Rebrickable, respect the stated download-page-only automation conditions, and avoid scraping. The live pages and exact CSV archive endpoints remain unverified from this environment; the supplied terms copy has no retrieval timestamp.

Image acquisition is separate from metadata. The supplied terms describe permitted external use of parts images and a specific LDraw bulk-download path, but do not cover every catalog image. Restrict any image handling to the official LDraw parts archives and retain the source/attribution evidence; see the project’s [catalog acquisition and import notes](catalog-data-acquisition.md).
