# Build and Test Questions

## Previous Build-and-Test Decision (Resolved)

The initial Build and Test run found three issues in the approved Code
Generation outputs:

- The backend build fails because the acquisition test calls `jest.fn()` without
  importing `jest` from `@jest/globals`.
- The downloader stops at the valid Rebrickable sentinel row `id=-1`,
  `[Unknown]`, before requesting any LDraw color archives.
- The traceability check reports 18 uncovered IDs because
  `traceability.json` stores descriptive prose in `coverage[].target` instead
  of file paths.

The candidate repair is to import `jest`, skip negative color sentinel IDs
while retaining color ID `0`, and map traceability targets to actual evidence
paths. Estimated impact: 30–60 minutes of engineering effort, no direct cost,
low code-change risk. The total image-archive download size is still unknown;
the workstation had about 60 GB free before acquisition. Loop-backs used:
0/3.

**How should this work proceed?**

1. **Retry with fix** — return to Code Generation, repair the three issues,
   then rerun Build and Test and the acquisition.
2. **Accept failure** — keep the failures documented and proceed to this
   stage's approval gate without claiming the build, downloads, or traceability
   passed.
3. **Abort** — stop this workflow here so it can be resumed later.

**Answer:** Retry with fix. The repair plan and impact estimate are recorded
in `test-results.md` under `## Loop-Back Log`.

## LDraw Archive Availability

The downloader reused the metadata archive and retrieved 197 of 274 color
archives, including the requested color 320 archive. The other 77 requested
URLs returned HTTP 404; the per-color outcomes are in
`catalog-downloads/download-manifest.json`. No alternate source or mapping has
been verified, so those URLs were not retried.

**Required Build-and-Test decision:**

1. **Accept failure** — record DATA-01 as Not Met and proceed to the stage
   approval gate with the missing archives documented.
2. **Abort** — stop this workflow here so it can be resumed later.

**Answer:** Accept failure. DATA-01 remains Not Met and is carried to the
Build and Test approval gate; no retry or alternate source was authorized.

The missing color IDs are: 1052, 1063, 1064, 1066, 1068, 1070, 1072, 1074,
1075, 1076, 1078, 1079, 1080, 1081, 1082, 1083, 1084, 1085, 1086, 1087,
1088, 1090, 1091, 1092, 1093, 1095, 1096, 1097, 1098, 1099, 1100, 1101,
1102, 1103, 1104, 1105, 1106, 1107, 1108, 1109, 1110, 1111, 1112, 1113,
1114, 1115, 1116, 1117, 1118, 1119, 1120, 1121, 1122, 1123, 1124, 1125,
1126, 1127, 1128, 1129, 1130, 1131, 1132, 1133, 1134, 1135, 1137, 1138,
1139, 1140, 1141, 1142, 1143, 1144, 1145, 1146, 1147.

## Image-Use Rights

Current image-use permission, storage/redistribution terms, and required
attribution are still unverified. The supplied terms copy has no retrieval
date and warns that some catalog images may be LEGO-owned. What current
permission and attribution evidence should govern extraction, registration,
and production use? Until verified evidence is available, no image contents
will be extracted, registered, or published.

## Local Commit Status

Commit completed locally on branch `storefront-implementation` as
`60e6881e6e0dbd932391cf4181487a6875a8ebf1` (`Add Rebrickable catalog
acquisition and import`). Git still reports a malformed derived pack index at
`.git/objects/pack/pack-7eb175b25fc33a5e6b18dfd7012edaae35a4f04f6926cf01d86afef060cd563b.idx`,
but this warning did not prevent the commit. The user's `catalog/img/` remains
untracked and was intentionally excluded; image-use rights are not verified.
