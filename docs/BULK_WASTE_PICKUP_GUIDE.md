# Municipal Bulk Waste Pickup Booking and Missed-Collection Follow-Up (#3595)

Routes: `/bulk-waste-pickup` and `/services/bulk-waste-pickup`

## Overview
This feature provides a locality-configurable guide and local preparation/follow-up tracker for requesting collection of bulky household waste through authorised municipal services.

## Key Modules
- **Locality Data & Statutory Baseline**: `src/data/bulkWasteLocalities.js`
- **Validation, State Machine & Storage Service**: `src/services/bulkWastePickupService.js`
- **Accessible Guide & Tracker UI**: `src/pages/BulkWastePickupPage.jsx` and `src/pages/BulkWastePickupPage.css`
- **Unit & Integration Tests**: `src/services/bulkWastePickupService.test.js` and `src/pages/BulkWastePickupPage.test.jsx`

## Data Sources & Never-Guess Policy
- **National Baseline**: Solid Waste Management Rules, 2016 (`https://mohua.gov.in/`, Ministry of Housing and Urban Affairs), which establish household waste-generator duties (segregation of horticulture, construction & demolition, and domestic hazardous waste; prohibition on dumping or burning on streets, footpaths, drains, or water bodies).
- **Locality Rules & Tariffs**: Because bulk waste pickup eligibility, booking channels, slot windows, and user fees vary across Urban Local Bodies (ULBs), **local rules and fees are never guessed or interpolated**.
  - Pre-seeded localities without verified bulky-pickup circulars in this repository (e.g., Bengaluru BBMP, Delhi MCD) and non-notified areas are explicitly marked `unconfirmed` or `unavailable`, with `null` fees and `unconfirmed` item statuses.
  - Custom locality configurations can only transition to `available` (`Verified Local Rules`) when backed by an `https://` URL on an official `.gov.in` or `.nic.in` domain (`isOfficialSource`) and a valid `YYYY-MM-DD` verification date that is not in the future.
  - Any omitted item category or blank fee field remains explicitly marked `Unconfirmed`.
- **Freshness Tracking**: `evaluateRuleFreshness` classifies verified dates as `fresh` (<= 30 days), `aging` (31–90 days), `stale` (> 90 days), `future-dated`, or `unknown`.

## Privacy Boundaries
- **Zero-PII Enforcement**: `hasForbiddenBulkWastePII` and `redactBulkWastePII` reject or redact Aadhaar numbers, PAN numbers, Indian mobile numbers, email addresses, 9–18 digit bank/account numbers, JWT tokens, and secret keywords (`otp`, `password`, `passcode`, `biometric`, `fingerprint`) across locality configurations, booking references, notes, and missed-pickup follow-up records.
- **No Network Submission**: All checklist progress, custom locality configs, and booking/missed-pickup logs stay strictly in the user's browser; nothing is transmitted to external servers.
- **Governed Browser Storage**: Local persistence is opt-in ("Save Checklist") and routed through `safeStorageWrite` (`src/services/sensitiveStorageGuardService.js`) under allowlisted key `chs_bulk_waste_booking_v1` (`consentRequired: true`, `OFFLINE_DRAFT`). Users can erase saved data at any time via **Clear Saved Data**.
- **Public Safety Reminder**: Users are prominently warned not to leave bulky items on footpaths, tactile paving, stormwater drains, or emergency access routes, and must acknowledge this requirement before recording a booking.

## Failure States & Handling
1. **Unconfirmed or Unavailable Municipal Service**: Displayed with explicit `Unconfirmed — Verify Locally` / `Service Unavailable / Unconfirmed` banners; accepted item cards show `Unconfirmed` and charge cards show `Charges Unconfirmed`.
2. **Invalid or Unofficial Locality Configuration**: Submitting an `available` locality without a valid `.gov.in` or `.nic.in` URL, without a valid past/present verification date, or without an official booking channel displays an accessible `role="alert"` error list and refuses to mark the locality as verified.
3. **Invalid Booking State Transitions**: `transitionBookingStatus` enforces `ALLOWED_BOOKING_TRANSITIONS` (e.g., `booked` -> `missed` -> `follow_up_filed` -> `rescheduled` -> `collected`). Terminal states (`collected`, `closed`) and out-of-order jumps (e.g., `booked` -> `escalated`) are rejected with an explicit error message.
4. **PII Detection**: Entering phone numbers, emails, Aadhaar, PAN, or raw account numbers in notes, references, or locality fields blocks submission and storage writes with an explicit privacy error.
5. **Browser Storage Unavailable or Corrupted**: `loadBulkWasteState` and `saveBulkWasteState` return structured `{ ok: false, error }` responses and fall back to a clean in-memory state without crashing.
6. **Print / Clipboard Unavailable**: If `window.print()` or `navigator.clipboard.writeText()` is unavailable or throws, the UI still populates `#bw-printable-summary` with the plain-text checklist so the user can manually copy or save it.
