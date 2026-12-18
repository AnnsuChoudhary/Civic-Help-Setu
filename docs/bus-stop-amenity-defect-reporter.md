# Public Bus Stop Amenity Defect Reporter (#3607)

## Overview

The **Public Bus Stop Amenity Defect Reporter** provides residents with a privacy-conscious workflow to report missing or damaged bus-stop amenities (`seating`, `shelter`, `route_display`, `lighting`, and `accessible_boarding_space`), look up verified bus stops and responsible authorities without guessing ownership, attach optional EXIF-stripped photos, and track, correct, or delete complaint references.

- **UI Routes:** `/bus-stop-defect-reporter`, `/bus-stop-amenity-defects` ([BusStopAmenityDefectWorkspace.jsx](../src/pages/BusStopAmenityDefectWorkspace.jsx))
- **Core Service:** [busStopAmenityDefectService.js](../src/services/busStopAmenityDefectService.js)
- **Browser API & EXIF Stripper:** [busStopAmenityDefectApi.js](../src/services/busStopAmenityDefectApi.js)
- **API Handler:** [bus-stop-amenity-defects.js](../api/_lib/handlers/bus-stop-amenity-defects.js) (mounted at `/api/bus-stop-amenity-defects` in [api/[...path].js](../api/[...path].js))

---

## Setup & Verification Commands

1. Install dependencies (Node.js 22+):
   ```bash
   npm ci
   ```
2. Run the unit, API, and React workspace tests:
   ```bash
   npx vitest run \
     src/services/busStopAmenityDefectService.test.js \
     tests/bus-stop-amenity-defects.test.js \
     src/pages/BusStopAmenityDefectWorkspace.test.jsx
   ```
3. Run ESLint and security lint on the feature files:
   ```bash
   npx eslint \
     src/services/busStopAmenityDefectService.js \
     src/services/busStopAmenityDefectService.test.js \
     src/services/busStopAmenityDefectApi.js \
     src/pages/BusStopAmenityDefectWorkspace.jsx \
     src/pages/BusStopAmenityDefectWorkspace.test.jsx \
     api/_lib/handlers/bus-stop-amenity-defects.js \
     tests/bus-stop-amenity-defects.test.js
   npx eslint -c eslint.security.config.js --max-warnings 0 \
     src/services/busStopAmenityDefectService.js \
     src/services/busStopAmenityDefectApi.js \
     src/pages/BusStopAmenityDefectWorkspace.jsx
   ```
4. Verify production Vite build:
   ```bash
   npm run build
   ```
5. Start local dev server and navigate to `http://localhost:5173/bus-stop-defect-reporter`:
   ```bash
   npm run dev
   ```

---

## Data Model

### 1. Verified Stop Lookup Entry
Sourced from `BUS_STOP_AUDIT_DIRECTORY` in `src/services/transitAccessibilityService.js`:

| Field | Type | Notes |
|---|---|---|
| `stopId` | `string \| null` | Official GTFS/stop code when verified (`null` for unlisted stops) |
| `stopName` | `string` | Human-readable stop name or intersection |
| `jurisdiction` | `string` | City/state jurisdiction or `'Unknown / Unverified'` |
| `verificationStatus` | `'VERIFIED_OFFICIAL' \| 'COMMUNITY_AUDITED' \| 'PENDING_INSPECTION' \| 'unverified'` | Explicit verification tier |
| `officialSourceUrl` | `string \| null` | Validated `http(s)` source URL, or `null` when unverified |
| `verificationDate` | `string \| null` | `YYYY-MM-DD` inspection/effective date, or `null` (`Unknown / Unverified`) |
| `authority` | `AuthorityLookup` | Responsible-authority lookup summary |

### 2. Responsible-Authority Lookup (`AuthorityLookup`)
- **`status`**: `'verified_transit_operator' | 'community_attributed' | 'unknown_unverified'`
- **`authorityName`**: Official operator name when verified/community-attributed, or `null` when unverified/unlisted (never guessed).
- **`fees` / `deadline` / `contact` / `legalRequirement`**: Always explicitly marked `'Not specified / Unverified'` or `'Not verified here — use official source portal when available (never fabricated)'`.

### 3. Defect Report (`DefectReport`)

| Field | Type | Notes |
|---|---|---|
| `reportId` / `complaintRef` | `string` | Generated reference (`BSR-YYYYMMDD-XXXX`) |
| `stopMode` | `'verified' \| 'unlisted'` | Whether stop came from directory lookup |
| `stop` | `object` | Snapshot of stop metadata, source URL, jurisdiction, verification date |
| `authority` | `AuthorityLookup` | Snapshot of authority lookup result |
| `defects` | `Array<{ amenity, label, condition }>` | `amenity` in `seating \| shelter \| route_display \| lighting \| accessible_boarding_space`; `condition` in `missing \| damaged` |
| `note` | `string` | Optional non-personal defect note (max 240 chars, PII blocked) |
| `externalComplaintRef` | `string \| null` | Optional external portal docket reference |
| `photo` | `PhotoEvidence \| null` | Optional; requires `exifStripped: true`, `facesAndPlatesRedacted: true`, JPEG/PNG/WebP `<= 1.5 MB` |
| `status` | `'reported' \| 'portal_submitted' \| 'acknowledged' \| 'repaired' \| 'withdrawn'` | Tracking lifecycle status |
| `createdAt` / `updatedAt` | `string` | ISO-8601 timestamps |
| `correctionHistory` | `Array<{ updatedAt, fieldsUpdated }>` | Non-PII audit of citizen corrections |

---

## Privacy & Anti-Fabrication Guarantees

1. **Data Minimisation:** No reporter name, phone number, email address, Aadhaar, PAN, or home address fields exist. Submitted text and keys are scanned by `findDisallowedPersonalData` and rejected if personal identifiers are present.
2. **Optional Privacy-Safe Photos:** Photos are strictly optional. In the browser, `stripPhotoExif` re-encodes JPEG/PNG/WebP files via an HTML5 `<canvas>` to strip EXIF/GPS metadata, blocks SVG/script payloads, and requires explicit confirmation that faces and license plates are not visible.
3. **Correction & Deletion:** Residents can update/correct any stored report (`PATCH /api/bus-stop-amenity-defects/reports/:id`), remove an attached photo, delete an individual report (`DELETE /api/bus-stop-amenity-defects/reports/:id`), or erase all stored reports (`DELETE /api/bus-stop-amenity-defects/reports`).
4. **No Guessed Ownership or Fabricated Details:** Unlisted stops and `PENDING_INSPECTION` stops (`MTC_803`) display `Unknown / Unverified Authority`. Fees, SLAs/deadlines, direct phone/email contacts, and legal rules are never fabricated.

---

## Manual Verification Steps

1. **Verified Stop Lookup & Provenance:**
   - Open `/bus-stop-defect-reporter`.
   - Confirm `Koramangala Water Tank Bus Stop (BMTC_1042)` displays Jurisdiction (`Bengaluru, Karnataka`), Verification date (`2026-11-18`), and Official source link (`https://mybmtc.karnataka.gov.in/`).
   - Select `Adyar Depot Junction Bus Stop (MTC_803)` and verify that Responsible-Authority Lookup displays `Unknown / Unverified` and does not guess ownership or fabricate contacts, fees, or deadlines.
2. **Unlisted Stop & Validation:**
   - Switch **Stop selection mode** to **Report unlisted / unverified bus stop**.
   - Click **Submit Amenity Defect Report** without entering a stop name or selecting an amenity; confirm accessible `role="alert"` validation errors appear and receive focus.
   - Enter a stop name, tick **Bus-stop seating**, enter a phone number (e.g. `9876543210`) in the note, and verify submission is blocked with a PII warning.
3. **Optional Privacy-Safe Photo:**
   - Attach a small JPEG/PNG image and verify EXIF stripping status appears along with the mandatory face/license-plate confirmation checkbox; verify removing the photo works.
4. **Complaint-Reference Tracking, Correction & Deletion:**
   - Submit a valid report and confirm a `BSR-YYYYMMDD-XXXX` reference is returned.
   - Open **Track, Correct & Delete**, search by the `BSR-...` reference, click **Correct / Update**, change the tracking status or note, save, and verify the updated state persists.
   - Click **Delete** on the report (and test **Delete all stored reports**) and verify the empty state renders cleanly.
5. **Accessibility & Responsive Check:**
   - Navigate tabs, radio buttons, checkboxes, selects, inputs, and action buttons using `Tab` / `Shift+Tab` / `Enter` / `Space`, and resize viewport to 375px width to verify no horizontal overflow.
