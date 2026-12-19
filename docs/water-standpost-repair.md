# Public Drinking-Water Standpost Repair Request and Service Status (#3604)

## Overview
This feature provides a **no-login**, privacy-conscious workflow for residents to report broken public taps, leaking standposts, and inaccessible community water points, link verified water-authority channels, and track each report through acknowledgement, repair visit, and resident confirmation.

## Setup & Routes
- **Frontend Page**: `src/pages/WaterStandpostRepairWorkspace.jsx` (`src/pages/WaterStandpostRepairWorkspace.css`)
- **Routes**: `/water-standpost-repair` and `/standpost-repair` (registered in `src/App.jsx` and `src/utils/diagnostics.js` `ROUTE_PATTERNS`, linked in `src/components/Navbar.jsx`)
- **Verified Authority Dataset**: `src/data/waterStandpostAuthorities.js`
- **Domain Service**: `src/services/waterStandpostRepairService.js`
- **Consent-Gated Storage**: `src/services/waterStandpostRepairStorage.js` (allowlisted key `chs_water_standpost_repairs_v1` in `src/services/sensitiveStorageGuardService.js`)

Run locally:
```bash
npm install
npm run dev
```
Open `/water-standpost-repair` in a browser (no authentication required).

## Data Model

### 1. `WaterAuthorityChannel` (`src/data/waterStandpostAuthorities.js`)
| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Unique authority key or `unverified-other` |
| `name` | `string` | Water utility / municipal board name |
| `managingAuthority` | `string` | Governing municipal or state entity |
| `jurisdiction` | `string` | Geographic/administrative service area |
| `verificationStatus` | `'verified' \| 'unverified'` | Explicit verification state |
| `officialSource` | `{ name, url, lastVerified, verifiedBy }` | Official citation URL and ISO verification date |
| `channels` | `Array<{ type, name, phone, url, notes }>` | Verified helplines and grievance portals |
| `repairDeadlineDisclosure` | `string` | Explicit unknown/unverified SLA notice (never fabricated) |
| `feeDisclosure` | `string` | Explicit unverified/no-fee notice |
| `legalRequirementDisclosure` | `string` | Explicit unknown/unverified statutory disclosure |

### 2. `StandpostReport` (`src/services/waterStandpostRepairService.js`)
| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Local unique report identifier |
| `trackingCode` | `string` | Resident-facing reference (`WSP-YYYY-XXXXXX`) |
| `noLogin` | `boolean` | Always `true` |
| `collectsHouseholdConsumption` | `boolean` | Always `false` |
| `jurisdictionId` / `jurisdictionName` | `string` | Linked verified authority or `unverified-other` |
| `wardOrLocality` | `string` | Public ward number or locality |
| `publicLandmark` | `string` | Public asset landmark/intersection (no residential house numbers) |
| `assetCode` | `string` | Optional public standpost tag/ID |
| `assetType` | `'public_standpost' \| 'public_tap' \| 'community_handpump' \| 'water_kiosk' \| 'other_public_point'` | Type of public water point |
| `issueType` | `'broken_tap' \| 'leaking_standpost' \| 'inaccessible_point'` | Reported fault category |
| `accessibilityBarrier` | `'none' \| 'blocked_approach' \| 'missing_ramp_step' \| 'unreachable_height' \| 'waterlogged_drainage' \| 'locked_or_restricted'` | Physical access barrier (required for `inaccessible_point`) |
| `observedAt` | `string` | ISO timestamp of observation |
| `observationNotes` | `string` | Sanitized public condition notes |
| `authoritySnapshot` | `object` | Captured official source URL, jurisdiction, verification status, and verification date |
| `stage` | `'submitted' \| 'acknowledged' \| 'repair_visit' \| 'resident_confirmed' \| 'reopened'` | Current lifecycle status |
| `milestones` | `{ submittedAt, acknowledged, repairVisit, residentConfirmation }` | Structured tracking records for each lifecycle step |
| `history` | `Array<{ id, at, action, summary }>` | Chronological audit trail including corrections |

## Privacy & Anti-Hallucination Safeguards
- **No Login**: Residents can log, track, correct, and delete reports without signing in.
- **No Household Consumption Data**: Both `validateStandpostReportInput` and `detectProhibitedData` reject household consumption keys (`householdConsumption`, `litresConsumed`, `meterReading`, `consumerNumber`, `kNo`, `householdMembers`) and free-text references to K-No/RR/CAN consumer IDs, meter readings, or household water bills.
- **Personal Data Minimisation**: Free-text fields block phone numbers, email addresses, Aadhaar-like 12-digit numbers, PAN, auth tokens, and residential flat/house/door numbers.
- **Consent-Gated Storage, Correction & Deletion**: Nothing is written to `localStorage` unless the user explicitly enables device storage (`grantStandpostStorageConsent`). Users can correct any report (`Correct / Edit`), delete individual reports (`Delete`), export JSON, or wipe all data and withdraw consent.
- **Provenance & Unknowns**: Official source URLs, jurisdictions, and verification dates are shown on every verified authority card and report. Unverified municipalities and unpublished deadlines/fees/legal requirements are clearly labelled as unknown/unverified.

## Manual Verification Steps
1. **No-login intake & validation**:
   - Visit `/water-standpost-repair` while signed out.
   - Submit an empty form and verify inline `role="alert"` validation errors appear for ward, landmark, and required barrier when `Inaccessible community water point` is chosen.
   - Attempt to enter a phone number (`9876543210`), residential flat (`Flat No 12B`), or household consumption text (`K-No 123456` / `meter reading 45`) and confirm the form blocks submission with a clear privacy/consumption warning.
2. **Verified authority provenance & unverified labelling**:
   - Switch between verified authorities (e.g., Delhi DJB, Bengaluru BWSSB) and confirm official source link, jurisdiction, verification date, helpline, and explicit unknown repair deadline/fee disclosures are visible.
   - Select **Other / Unverified Municipality** and verify the **Unverified / Unknown Jurisdiction** warning appears without fabricated contacts or SLAs.
3. **Lifecycle tracking (acknowledgement -> repair visit -> resident confirmation)**:
   - Submit a valid report and confirm it switches to **Track & Manage Reports** with a `WSP-YYYY-...` code.
   - Click **Record Acknowledgement**, enter a docket ref and channel, and verify milestone 2 updates.
   - Click **Log Repair Visit**, choose an outcome, and verify milestone 3 updates.
   - Click **Resident Confirmation**, test both `Confirmed working & accessible` (moves to `Resident Confirmed`) and `Still broken` (moves to `Reopened`).
4. **Correction, deletion & consent controls**:
   - Click **Correct / Edit** on a report, update the landmark or notes, and confirm changes persist.
   - Enable **Save Reports on This Device**, reload the page, confirm reports remain, then test deleting a single report and **Delete All & Withdraw Consent**.
5. **Responsive & keyboard/screen-reader checks**:
   - Navigate tabs using `ArrowLeft`, `ArrowRight`, `Home`, and `End` keys.
   - Inspect mobile (`375px`) and desktop (`1280px`) viewports for zero horizontal overflow and `>= 44px` interactive controls.
   - Run automated checks:
     ```bash
     npx vitest run src/services/waterStandpostRepairService.test.js src/services/waterStandpostRepairStorage.test.js src/pages/WaterStandpostRepairWorkspace.test.jsx
     ```
