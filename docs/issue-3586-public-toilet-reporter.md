# Public Toilet Cleanliness and Essential-Amenities Reporter (#3586)

## Overview
- **Issue**: #3586
- **Routes**: `/public-toilet-reporter`, `/report-public-toilet` (linked from `/public-toilets`)
- **UI Page**: [`PublicToiletReporterWorkspace.jsx`](../src/pages/PublicToiletReporterWorkspace.jsx)
- **Domain & Routing Service**: [`publicToiletReporterService.js`](../src/services/publicToiletReporterService.js)
- **Metadata Stripper**: [`imageMetadataStripper.js`](../src/utils/imageMetadataStripper.js)

## Scope & Capabilities
1. **Mapped or Manual Location**: Residents can choose a mapped public toilet from the municipal registry (`SEED_PUBLIC_TOILETS` / `loadFacilities()`) or enter a location manually (landmark/name, city/district, optional ward, street/area, state).
2. **Issue Types**: Captures `cleanliness`, `water`, `lighting`, `lock`, `accessibility`, and `safety` with urgency/severity classification.
3. **Optional Photo Evidence with Automatic Metadata Removal**: Strips EXIF, GPS, XMP, IPTC, ICC, text chunks, and comments client-side before attaching.
4. **Verified Authority Routing**: Matches the facility's managing authority or manual jurisdiction against verified municipal sanitation contacts, with national Swachhata Helpline (`1969`) fallback and explicit staleness warnings (`> 180` days).
5. **Reference Number & Follow-Up Log**: Issues a `PTR-YYYYMMDD-XXXXXX` reference number without requiring an account and maintains a state-machine-validated follow-up log.

## Data Sources
- **Mapped Public Toilets**: Loaded via `publicToiletStorage.js` (`SEED_PUBLIC_TOILETS` in `src/data/publicToilets.js`), containing facility-level attributes only.
- **Verified Local Authority Routing Contacts**: `VERIFIED_AUTHORITY_CONTACTS` in `src/services/publicToiletReporterService.js`. Official municipal and MoHUA portal URLs use verified domains (`bbmp.gov.in`, `english.bmrc.co.in`, `ndmc.gov.in`, `portal.mcgm.gov.in`, `ghmc.gov.in`, `mohua.gov.in`); placeholder desk emails are explicitly marked `synthetic: true`.

## Privacy Boundaries
- **No Account Creation**: Reporting, authority routing, reference lookup, and follow-up updates work anonymously without login or Clerk authentication.
- **Zero Reporter Identity**: Forbidden identity and location-history keys (`reporterName`, `reporterEmail`, `reporterPhone`, `reporterId`, `reporterUserId`, `reporterIp`, `reporterIdentity`, `userLocationHistory`, `reporterLocationHistory`, `deviceInfo`) are rejected on validation and stripped by `maskReportForPublicView`.
- **Zero-PII Text Guard**: Descriptions, manual location fields, and follow-up notes reject Aadhaar, PAN, Indian mobile phone numbers, and email addresses via `containsPII`.
- **Photo Metadata Boundary**:
  - When browser `Canvas` re-encoding is available, images are decoded and re-encoded into fresh pixel buffers, stripping all container metadata.
  - When Canvas is unavailable or fails, pure-JS binary strippers (`stripJpegMetadataBytes`, `stripPngMetadataBytes`) remove JPEG `APP1`–`APP15` & `COM` segments and PNG `eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`, `pHYs`, and `iCCP` chunks.
  - Original device filenames (e.g., `IMG_20261218_...`) are replaced with `sanitized-evidence.jpg` or `sanitized-evidence.png`.

## Failure States
- **Metadata Removal Not Feasible**: SVG/HTML payloads (`image/svg+xml` or `<svg` magic bytes), files over 5 MB, malformed JPEG/PNG streams, or formats requiring unavailable Canvas decoding (such as WebP in headless environments) return `not_feasible` / `rejected` and are **refused** rather than attaching raw unstripped metadata. Residents can always submit without a photo.
- **Offline Reporting**: When `navigator.onLine` is false, reports are saved locally with status `queued_offline`, a reference number, and verified routing contact details.
- **Backend Sync Unavailable**: If `/api/public-toilets` returns an error or is unreachable, the submission is preserved locally with `syncState: 'api_sync_unavailable'` and an explicit notice to the resident.
- **Stale or Unverified Authority Contacts**: Contacts older than 180 days display a re-verification warning; unverified contacts withhold direct phone/email fields and direct residents to verified official portals.

## Verification
```bash
npx vitest run src/utils/imageMetadataStripper.test.js src/services/publicToiletReporterService.test.js src/pages/PublicToiletReporterWorkspace.test.jsx
```
