# Public Library Facility Repair & Accessible-Service Feedback (Issue #3615)

Route: `/library-facility-feedback`

## Overview
The **Public Library Facility Repair and Accessible-Service Feedback** workflow helps residents report physical facility and accessibility issues in public libraries across seven core areas—**lighting**, **drinking water**, **toilets**, **ramps**, **lifts**, **seating**, and **reading-room access**—while keeping reporting anonymous by default and strictly prohibiting collection of borrowing history or reading preferences.

Key capabilities:
- **Verified Library-Authority Channels**: Sources verified library records from `VERIFIED_LIBRARY_FACILITIES` (`src/data/libraryFacilities.js`), displaying jurisdiction, managing authority, official portal/email/phone channels, official source URLs, and verification dates with freshness indicators.
- **Explicit Unknowns & Anti-Fabrication**: Unrecorded repair turnaround SLAs, feedback fees, local maintenance desk extensions, and per-floor statuses are explicitly labelled `Unknown (not recorded in verified source)` (`null` in data) and never fabricated. Custom/unlisted libraries also show `Unknown` for unverified authority contacts.
- **Privacy & Zero Reading-History Guardrails**: Anonymous reporting is enabled by default. The schema has zero fields for personal identifiers, library card numbers, book titles, borrowing history, or reading preferences, and `detectProhibitedPrivacyData` actively rejects accidental disclosure before submission, correction, status transition, or storage.
- **Acknowledgement & Repair Tracking**: Tracks feedback through `submitted` / `channel_linked` → `acknowledged` → `repair_scheduled` → `repaired_verified` (or `cannot_verify`), with chronological audit history and a plain-text authority feedback slip generator.
- **Consent-Gated Correction & Deletion**: Stored user records remain strictly on-device under `chs_library_facility_feedback_v1` (registered in `STORAGE_INVENTORY_ALLOWLIST`), persist only when explicit consent is enabled, and support inline correction, individual deletion, and full erasure on consent withdrawal.

---

## Setup

No new environment variables, backend services, or dependencies are required.

```bash
npm install
npm run dev
# Visit http://localhost:5173/library-facility-feedback
```

---

## Architecture & Files

| File | Responsibility |
| --- | --- |
| `src/services/libraryFacilityFeedbackService.js` | Pure domain service: directory normalization, privacy/borrowing-history detection, validation & sanitization, anonymous report creation, correction, status transitions, and authority feedback slip formatting. |
| `src/services/libraryFacilityFeedbackStorage.js` | Consent-gated, actor-scoped `localStorage` persistence (`chs_library_facility_feedback_v1`) with `safeStorageWrite`, corrupt-JSON error handling, correction, deletion, and full erasure. |
| `src/pages/LibraryFacilityFeedbackPage.jsx` + `.css` | Responsive, accessible UI with loading, error/retry, empty, and validation states; jurisdiction/search filtering; authority provenance cards; anonymous submission; correction editor; status tracker; and deletion controls. |
| `src/App.jsx` | Registers lazy route `/library-facility-feedback`. |
| `src/services/sensitiveStorageGuardService.js` | Registers `chs_library_facility_feedback_v1` in `STORAGE_INVENTORY_ALLOWLIST`. |
| `src/utils/diagnostics.js` | Adds `/library-facility-feedback` to `ROUTE_PATTERNS`. |

---

## Data Model

### 1. Normalized Library Directory Entry (`buildLibraryDirectory`)
- `id`, `name`, `libraryType`, `managingAuthority`, `jurisdictionLabel`, `state`, `district`
- `authorityChannels`: `{ channelStatus: 'verified_channel' | 'unknown_channel', portalUrl, opacUrl, email, phones }`
- `officialSource`: `{ sourceUrl, verifiedBy, effectiveDate, lastVerified, formattedLastVerified, freshness }`
- `accessibilityBaseline`: `{ wheelchairAccessible, accessibleRestrooms, brailleSection, screenReaderWorkstations, audioBooksAvailable, drinkingWaterStatus, liftStatus, lightingStatus, seatingStatus }` (`'available' | 'not_available' | 'unknown'`)
- `repairTurnaroundSla`, `feedbackFee`, `localMaintenanceDeskPhone`: `null` (rendered as `Unknown (not recorded in verified source)`)

### 2. Facility Feedback Record (`createFacilityFeedbackReport`)
- `schemaVersion`: `1`
- `id`, `trackingCode` (`LIB-XXXXXX`)
- `libraryId`, `isCustomLibrary`, `customLibraryName`, `customJurisdiction`, `libraryName`, `jurisdictionLabel`
- `facilityCategory`: `'lighting' | 'drinking_water' | 'toilets' | 'ramps' | 'lifts' | 'seating' | 'reading_room_access'`
- `locationZone`, `severity`: `'high' | 'medium' | 'low'`, `description` (10–400 chars, sanitized plain text)
- `isAnonymous` (default `true`), `visitorRole` (non-identifying context only)
- `authorityRouting`: `{ libraryName, jurisdictionLabel, managingAuthority, channelStatus, portalUrl, email, phones, officialSourceUrl, lastVerified, formattedLastVerified, isSourceStale, repairTurnaroundSla: null, personalDataShared: false, borrowingHistoryCollected: false }`
- `acknowledgement`: `{ ackRef, acknowledgedAt }`
- `repairTracking`: `{ scheduledDate, verifiedAt }`
- `status`: `'submitted' | 'channel_linked' | 'acknowledged' | 'repair_scheduled' | 'repaired_verified' | 'cannot_verify'`
- `createdAt`, `updatedAt`, `history`: `[{ at, status, actor, note }]`

---

## Automated Verification

```bash
npx vitest run src/services/libraryFacilityFeedbackService.test.js src/services/libraryFacilityFeedbackStorage.test.js src/pages/LibraryFacilityFeedbackPage.test.jsx src/services/sensitiveStorageGuardService.test.js
npm run lint:security
npm run contracts:check
npm run build
```

---

## Manual Verification Steps

1. Start the dev server (`npm run dev`) and navigate to `/library-facility-feedback`.
2. Verify the **Privacy Guarantee** and **Verified Data & Unknowns Policy** banners appear at the top.
3. Filter libraries by State and search query; confirm the empty state appears with **Reset Library Filters** when no library matches, and verify that selecting **Delhi Public Library** or **State Central Library Kerala** shows jurisdiction, official source link, verification date (including `Annual Audit Due` for older records), and `Unknown (not recorded in verified source)` for unrecorded SLAs/fees/per-floor statuses.
4. Select **Custom / Unlisted Public Library** and confirm authority contact details are explicitly labelled `Unknown` rather than fabricated.
5. Submit an empty form to verify the focusable `role="alert"` error summary and inline field validation messages.
6. Attempt to submit text containing a phone number, email, library card ID, or borrowing history phrase (e.g., `"borrowing history"`) and verify submission is blocked with a privacy error.
7. Enable **Enable On-Device Save Consent**, submit a valid anonymous facility report (e.g., `Drinking Water` or `Ramps`), copy the generated authority feedback slip, click **Correct** to edit the zone/description, click **Update Status** to record an acknowledgement reference or scheduled repair date, and click **Delete** (or **Withdraw Consent & Delete All**) to confirm immediate erasure.
8. Resize the viewport to mobile width (`<= 640px`) and verify clean single-column stacking, readable wrapping, and `44px+` touch targets.
