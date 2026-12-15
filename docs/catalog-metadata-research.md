# Catalog metadata source research

**Accessed:** 2026-12-09  
**Scope:** Download and reuse of parts, colors, and categories metadata. This is a source review, not legal advice.

## Rebrickable

The user supplied a downloaded copy of Rebrickable's [Terms of Service](https://rebrickable.com/terms/), now archived at `docs/references/rebrickable-terms-of-service.md`. Section 5.1 states that the API may be used for any purpose, including commercial use, without licensing or payment, and asks users to acknowledge Rebrickable as the data source. It says full catalog data is also available from the daily-updated Downloads page, which is the preferred method. The copy has no visible retrieval date. Direct page requests returned HTTP 403 during the initial review; a later check of the official Downloads page surfaced its statement that downloads are free for personal and commercial use when Rebrickable is acknowledged.

The same downloaded terms copy says images of sets, parts, and minifigs may be used on external websites or apps subject to its conditions. It identifies LDraw-rendered parts images as available for bulk download from the Downloads page and prohibits automated bulk image downloads from other site locations. It also warns that some catalog images are sourced from LEGO and are subject to LEGO's own terms. These conditions do not establish rights for other image sources.

The directly accessible [API documentation](https://rebrickable.com/api/v3/docs/) and user-supplied copy at `catalog/rebrickable info/rebrickable-api.info` say to use CSV downloads rather than the API for complete catalog lists and warn that the API is overloaded. API calls require a key. List responses are paginated, with a documented maximum page size of 1,000; the average request limit is one per second with limited bursts. The documentation warns that repeatedly ignoring HTTP 429 responses can result in a temporary IP ban.

The terms do not name a standardized data license. The user's supplied image URL is `https://cdn.rebrickable.com/media/downloads/ldraw/parts_320.zip`; verify that each archive being processed is from this official LDraw-rendered download set.

## BrickLink

The directly fetched [BrickLink API terms](https://www.bricklink.com/helpLang.asp?topicID=453) redirected to a BrickLink help page containing English terms. They grant a limited, revocable API license, restrict content storage to reasonable periods, require item/product information to be no more than six hours stale (other content no more than 24 hours stale), and state a default allocation of 5,000 calls per day. They also specify attribution and trademark/non-endorsement requirements when BrickLink marks are used. The terms do not establish a general license for bulk catalog-data reuse.

The [official API manual](https://static.bricklink.com/alpha/default/api_wiki.html) documents color and category list endpoints and catalog-item lookup, but this review found no suitable bulk parts download. It also documents API credentials tied to registered client locations. Consequently, BrickLink is not a verified source for this downloader.

## Decision and limitations

**Rebrickable is the supported source for the downloader**, based on its first-party terms and Downloads page. Implementation uses official CSV downloads, acknowledges Rebrickable, respects the download-page-only automation conditions, and avoids scraping. The archived terms copy has no retrieval timestamp; the Downloads page was checked on 2026-12-14.

Image acquisition is separate from metadata. The supplied terms describe permitted external use of parts images and a specific LDraw bulk-download path, but do not cover every catalog image. Restrict image handling to the official LDraw parts archives and retain the source/attribution evidence; see the project’s [catalog acquisition and import notes](catalog-data-acquisition.md).
