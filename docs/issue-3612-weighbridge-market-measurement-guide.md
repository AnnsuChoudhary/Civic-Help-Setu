# Public Weighbridge and Municipal Market Measurement Complaint Guide (#3612)

## Overview
- **Issue**: #3612
- **Routes**:
  - `/weighbridge-measurement-guide`
  - `/market-measurement-complaint-guide`
- **Page Component**: `src/pages/WeighbridgeMeasurementGuidePage.jsx`
- **Service Module**: `src/services/weighbridgeMeasurementGuideService.js`
- **Diagnostics Route Registration**: `src/utils/diagnostics.js` (`ROUTE_PATTERNS`)
- **Tests**:
  - `src/services/weighbridgeMeasurementGuideService.test.js`
  - `src/pages/WeighbridgeMeasurementGuidePage.test.jsx`

This guide helps residents safely observe and report concerns regarding public weighbridges (Dharmakantas) and municipal market weighing scales through State/UT Legal Metrology channels and Municipal Market authorities without on-site confrontation, instrument tampering, fraud inference from personal estimates, or unnecessary personal data collection.

---

## Setup

No additional environment variables, API keys, or backend services are required. The feature runs client-side with optional browser `localStorage` persistence for privacy-minimised observation drafts.

1. Install locked dependencies (if not already installed):
   ```bash
   npm ci
   ```
2. Start the local development server:
   ```bash
   npm run dev
   ```
3. Open `/weighbridge-measurement-guide` or `/market-measurement-complaint-guide` in your browser.

---

## Data Model

### 1. Official Source Record (`OFFICIAL_METROLOGY_SOURCES`)
| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Unique identifier (`doca-legal-metrology`, `national-consumer-helpline`, `cpgrams`) |
| `name` | `string` | Official department or portal name |
| `url` | `string` | Verified `.gov.in` URL |
| `helpline` | `string` (optional) | Verified helpline number (`1915` for NCH) |
| `jurisdiction` | `string` | Geographic/administrative scope |
| `covers` | `string` | Statutory or intake scope |
| `lastVerified` | `string` (`YYYY-MM-DD`) | Date sources were verified (`2026-12-18`) |
| `verificationStatus` | `'verified'` | Verification status badge |

### 2. State Legal Metrology Channel (`STATE_METROLOGY_CHANNELS`)
| Field | Type | Description |
| --- | --- | --- |
| `stateCode` | `string` | State/UT code (`MH`, `DL`, `KA`, `UP`, `TN`, `WB`, `GJ`, `RJ`, `OTHER`) |
| `stateName` | `string` | Display name |
| `jurisdiction` | `string` | Formal jurisdiction label |
| `stateAuthority` | `string` | State Controller / Directorate of Legal Metrology |
| `municipalBody` | `string` | Municipal Market authority for market premises |
| `verifiedStatePortal` | `object \| null` | Verified state grievance portal object (`name`, `url`, `verificationStatus`, `lastVerified`) or `null` when unverified |
| `dedicatedMetrologyPortalStatus` | `string` | Explicit label stating whether a dedicated metrology portal is unverified locally |
| `feeGuidance` | `string` | Explicitly marked `Unknown / State-specific (unverified)` |
| `deadlineGuidance` | `string` | Explicitly marked `Unknown / State-specific (unverified)` |
| `localContactGuidance` | `string` | Explicitly marked `Unverified` with official lookup guidance |
| `lastVerified` | `string` (`YYYY-MM-DD`) | Verification date (`2026-12-18`) |

### 3. Minimised Observation Draft (`civic_help_setu_weighbridge_drafts_v1`)
Stored locally in browser `localStorage` under `WEIGHBRIDGE_DRAFTS_STORAGE_KEY`. No user name, phone number, email, Aadhaar, PAN, OTP, or bank account is collected or stored.

| Field | Type | Constraints / Privacy Rule |
| --- | --- | --- |
| `id` | `string` | Generated local ID (`wm-obs-<timestamp>`) |
| `stateCode` | `string` | Selected State/UT code |
| `instrumentSetting` | `string` | `public_weighbridge` \| `market_retail_scale` \| `market_bulk_platform` |
| `observationDate` | `string` | `YYYY-MM-DD`, validated not in the future |
| `facilityLocation` | `string` | 4–140 chars, generic facility/area only, PII-checked |
| `certificateStatus` | `string` | `visible_valid` \| `expired_or_unclear` \| `not_visible_unknown` |
| `observationDetails` | `string` | 10–600 chars, objective observations only, PII & accusatory-language checked |
| `residentEstimate` | `string` | Optional, max 160 chars, PII-checked, always labelled unverified |
| `checkedSafetyIds` | `string[]` | IDs of confirmed items from `SAFE_OBSERVATION_CHECKLIST` |
| `createdAt` | `string` | ISO-8601 timestamp |
| `updatedAt` | `string` | ISO-8601 timestamp updated on every correction |
| `correctedCount` | `number` | Incremented each time the user edits/corrects a saved draft |

---

## Safeguards Implemented
- **Non-Confrontation & Anti-Tampering**: Explicit guidance and interactive safety checklist instructing residents not to touch, calibrate, test-load, or disturb seals/wiring and to avoid on-site confrontation.
- **No Fraud Inference**: Accusatory language (`fraud`, `cheat`, `scam`, `thief`, `rigged`, `tampered`, `corrupt`) is flagged during validation and neutralized; any resident weight estimate is explicitly tagged as unverified and not proof of defect or fraud.
- **No Fabricated Facts**: State-specific fees, inspection SLAs, and district officer contacts are clearly marked `Unknown / State-specific (unverified)` rather than guessed.
- **Data Minimization, Correction & Deletion**: Free-text fields block email addresses, phone numbers, Aadhaar, PAN, bank account numbers, OTPs, and personal name declarations. Users can edit/correct individual drafts, delete individual drafts, or delete all saved drafts with one click.

---

## Manual Verification Steps

1. **Automated Checks**:
   ```bash
   npx vitest run src/services/weighbridgeMeasurementGuideService.test.js src/pages/WeighbridgeMeasurementGuidePage.test.jsx src/utils/diagnostics.test.js src/utils/routeDiagnosticsMonitor.test.js
   npm run lint
   npm run lint:security
   npm run build
   ```
2. **Route & Provenance Check**:
   - Navigate to `/weighbridge-measurement-guide` and `/market-measurement-complaint-guide`.
   - Confirm Jurisdiction, Statute (`Legal Metrology Act, 2009`), Verification Date (`2026-12-18`), and Official Sources (`consumeraffairs.gov.in`, `consumerhelpline.gov.in`, `pgportal.gov.in`) are visible.
   - Confirm Fees, Deadlines, and Local Inspector Contacts are explicitly labelled `Unknown / State-specific (unverified)`.
3. **Responsive & Keyboard / Screen-Reader Check**:
   - Test at mobile (`375px`) and desktop (`1280px`) viewports to ensure no horizontal overflow.
   - Tab through all inputs, selects, checkboxes, and buttons; verify visible focus rings and that every input announces an associated `<label>` and error/hint via `aria-describedby` and `role="alert"`.
4. **Validation, PII & Non-Inference Check**:
   - Submit an empty form and verify `role="alert"` error summary receives focus and field-level errors appear.
   - Enter a phone number (`9876543210`) or Aadhaar (`1234 5678 9012`) and verify submission/saving is blocked.
   - Enter an accusatory word (`fraud`) and verify validation requires neutral wording.
   - Enter valid neutral observations and an optional resident estimate; verify the generated summary explicitly states the estimate is unverified and makes no allegation of fraud or tampering.
5. **Loading, Error, Empty, Correction & Deletion States**:
   - Verify the empty state appears before saving any draft and when filtering states with a non-matching query (with working `Reset state filter`).
   - Save a draft locally, click `Edit / Correct`, update the location, click `Save Corrected Draft`, and confirm `Corrected 1×` appears.
   - Click `Delete` on a single draft, and verify `Delete All Saved Data` clears all local drafts.
   - Corrupt `localStorage['civic_help_setu_weighbridge_drafts_v1']` with invalid JSON, reload, and verify the `role="alert"` error state and `Retry` button appear.
