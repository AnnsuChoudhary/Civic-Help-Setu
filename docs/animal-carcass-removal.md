# Municipal Animal Carcass Removal Request and Completion Receipt (#3592)

Routes: `/animal-carcass-removal` and `/services/animal-carcass-removal`

## Overview
Provides a safe, **no-login** workflow for residents to report a deceased animal on a public road or public space using only an approximate public location, reach the verified municipal or authorised response contact, review non-contact hygiene and traffic-safety precautions, and track acknowledgement through removal confirmation and a formal Completion Receipt.

## Key Modules
- **Verified Municipal Contact & Safety Dataset**: `src/data/animalCarcassAuthorities.js`
- **Validation, Privacy Guard, State Machine & Receipt Builder**: `src/services/animalCarcassRemovalService.js`
- **Consent-Gated Browser Persistence**: `src/services/animalCarcassRemovalStorage.js` (allowlisted key `chs_animal_carcass_removal_v1` in `src/services/sensitiveStorageGuardService.js`)
- **Accessible & Responsive UI Workspace**: `src/pages/AnimalCarcassRemovalWorkspace.jsx` and `src/pages/AnimalCarcassRemovalWorkspace.css`
- **Routing & Diagnostics Registration**: `src/App.jsx`, `src/utils/diagnostics.js`, and `src/components/Navbar.jsx`
- **Unit & UI Tests**:
  - `src/services/animalCarcassRemovalService.test.js`
  - `src/services/animalCarcassRemovalStorage.test.js`
  - `src/pages/AnimalCarcassRemovalWorkspace.test.jsx`

## Data Sources & Anti-Hallucination Policy
- **National Sanitation Baseline**: Ministry of Housing and Urban Affairs (MoHUA) — Swachh Bharat Mission (Urban) (`https://swachhbharaturban.gov.in`, Helpline `1969`) and Solid Waste Management Rules, 2016 (`https://mohua.gov.in/`).
- **Verified Municipal Helplines**:
  - **Municipal Corporation of Delhi (MCD)**: `https://mcdonline.nic.in`, Citizen Helpline `155305` (verified `2026-11-05`).
  - **Brihanmumbai Municipal Corporation (BMC / MCGM)**: `https://portal.mcgm.gov.in`, Central Control Room `1916` (verified `2026-11-05`).
  - **Bruhat Bengaluru Mahanagara Palike (BBMP)**: `https://bbmp.gov.in`, Helpline `1533` / Control Room `080-22660000` (verified `2026-11-16`).
  - **Swachh Bharat Mission (Urban) National Helpline**: `https://swachhbharaturban.gov.in`, Helpline `1969` (verified `2026-11-16`).
- **Explicit Unverified / Unknown Disclosures**:
  - Municipalities outside the verified entries use `unverified-other`, clearly marked `Unverified / Unknown Municipality`.
  - Turnaround SLAs and carcass-removal fee schedules are never fabricated; every authority entry explicitly discloses that uniform SLAs/fees are unknown/unverified unless confirmed directly with the ULB control room.
  - Records older than 90 days are automatically flagged `Needs Re-verification` by `evaluateAuthorityVerification`.

## Privacy Boundaries
- **No Sign-In Required**: Residents can create, track, update, confirm, and export requests without authenticating (`noLogin: true`).
- **No Precise Reporter Location Shared Publicly**:
  - `publicPreciseLocationShared` is strictly `false` on all requests and completion receipts.
  - `detectProhibitedCarcassData` rejects residential house/flat/door/plot numbers (`Flat No 12B`, `House #4`, etc.), precise GPS coordinate pairs (`28.6139, 77.2090`), phone numbers, emails, 12-digit Aadhaar-like numbers, PAN numbers, JWT tokens, and secret keywords across all form, acknowledgement, dispatch, confirmation, reopen, and edit payloads.
  - Requests and Completion Receipts store and display only approximate ward/zone/locality and a public road or civic landmark.
- **Consent-Gated Local Storage**: Zero writes happen to `localStorage` until the resident clicks **Save Requests on This Device** (`grantCarcassStorageConsent`), routed through `safeStorageWrite`. Users can delete individual requests, export JSON, or click **Delete All & Withdraw Consent** at any time.
- **Non-Contact Safety Enforcement**: The interface displays a top-level warning telling residents **not to touch, lift, drag, or move the carcass**, surfaces non-contact hygiene precautions, and requires checking the non-contact safety pledge before logging a request.

## Failure States & Handling
1. **Incomplete or Invalid Form Input**: Submitting without the non-contact pledge, approximate ward, public landmark, or valid past/present timestamp displays an accessible `role="alert"` error list and blocks creation.
2. **PII or Precise Location Entered**: Entering phone numbers, emails, Aadhaar, PAN, residential unit numbers, or precise GPS coordinates in any field triggers an explicit privacy validation error and blocks both submission and storage writes.
3. **Invalid Lifecycle State Transitions**: `ALLOWED_CARCASS_TRANSITIONS` prevents issuing a Completion Receipt directly from `submitted` without recording authority acknowledgement or crew dispatch first, and rejects invalid stage jumps or empty reopen reasons with structured `{ ok: false, errors }`.
4. **Unverified Municipality Selected**: Displays an explicit `Unverified Municipal Authority` warning directing residents to verify official `.gov.in` / `.nic.in` portals or Swachhata Helpline `1969` without fabricating local contacts.
5. **Browser Storage Unavailable, Disabled, or Corrupted**: `loadCarcassStorageEnvelope` and `grantCarcassStorageConsent` gracefully fall back to in-memory session operation without crashing and return structured failure reasons (`CONSENT_REQUIRED`, `PROHIBITED_DATA_BLOCKED`, `WRITE_FAILED`).
6. **Print or Clipboard API Unavailable**: `handleCopyReceipt` and `handlePrintReceipt` catch unavailable/rejected browser APIs and render the full plain-text status & completion receipt inside `#acr-printable-receipt` so the resident can manually copy or save it.
