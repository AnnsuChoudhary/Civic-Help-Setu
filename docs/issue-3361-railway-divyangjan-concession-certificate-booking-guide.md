# Railway Divyangjan Concession Certificate and Booking Preparation Guide (`#3361`)

## Overview
- **Issue**: `#3361` — `[NSOC26][level2][feature] Railway Divyangjan Concession Certificate and Booking Preparation Guide`
- **Service Module**: `src/services/issue3361RailwayDivyangjanConcessionService.js`
- **Test Suite**: `src/services/issue3361RailwayDivyangjanConcessionService.test.js`

## Acceptance Criteria Coverage

1. **Current Indian Railways Eligibility Categories & Official Application Portal (`INDIAN_RAILWAYS_CONCESSION_CATEGORIES`, `OFFICIAL_DIVYANGJAN_RAIL_PORTALS`, `getRailwayCategoryGuidance()`)**:
   - Links to verified official portals:
     - **Indian Railways Divyangjan Photo Identity Card Portal**: `https://divyangjanid.indianrail.gov.in`
     - **Ministry of Railways / Indian Railways Official Portal**: `https://indianrailways.gov.in`
     - **Swavlamban UDID Portal (DEPwD)**: `https://www.swavlambancard.gov.in`
     - **Department of Empowerment of Persons with Disabilities (DEPwD)**: `https://disabilityaffairs.gov.in`
     - **IRCTC Next Generation e-Ticketing Portal**: `https://www.irctc.co.in`
     - **RailMadad (Helpline 139)**: `https://railmadad.indianrailways.gov.in`
     - **CPGRAMS**: `https://pgportal.gov.in`
   - Documents the 4 published Indian Railways Divyangjan fare concession categories (Orthopaedically Handicapped / Paraplegic with escort, Persons with Intellectual Disability / Mental Illness with escort, Visual Impairment with total absence of sight, and Both Hearing and Speech Impairment together), class concession bands, escort parity rules, Divyangjan lower-berth quota, and earmarked SLRD/LSLRD coaches, while noting that Railway concession categories are narrower than the 21 RPwD Act, 2016 disabilities.

2. **Certificate & Booking Steps Without Making Medical Eligibility Decisions (`CERTIFICATE_AND_ID_CARD_STEPS`, `BOOKING_PREPARATION_STEPS`, `evaluateMedicalDecisionBoundary()`, `prepareDivyangjanBookingPlan()`)**:
   - Explains the 4-step certificate & Divyangjan Photo ID Card workflow (Swavlamban UDID / Disability Certificate -> Government Doctor signed Railway Concession Certificate proforma -> `divyangjanid.indianrail.gov.in` upload & DRM division selection -> DRM verification & card validity rules).
   - Explains the 5-step booking workflow for IRCTC online booking (Master List "Person with Disability / Escort" entry + "Person with Disability Concession" flag) vs. PRS reservation counters, escort declaration, lower-berth quota, and mandatory onboard original ID verification.
   - Enforces `makesMedicalEligibilityDecisions: false`, `certifiesDisabilityPercentage: false`, and `guaranteesConcessionApproval: false` across metadata, category guidance, medical boundary evaluation, and booking plans.

3. **Published Station Assistance & Accessibility Contacts (`STATION_ASSISTANCE_SERVICES`, `PUBLISHED_ACCESSIBILITY_CONTACTS`, `getStationAssistanceAndContacts()`)**:
   - Covers **Integrated Railway Helpline `139` / RailMadad** (24x7, 12-language IVRS, press `*` for executive), **Helpline `138`**, **Southern Railway Differently-Abled Helpline (`044-25354457`)**, **IRCTC e-Wheelchair / Yatri Mitra Sewa**, **Station Master / "May I Help You" booth** complimentary attendant-operated wheelchairs, **Battery-Operated Vehicles (BOVs)**, **Sugamya Bharat Abhiyan** barrier-free station amenities, **DRM Commercial & Zonal contact directories** (`indianrailways.gov.in`), and **CPGRAMS** (`pgportal.gov.in`).
   - Avoids fabricating unverified local station phone numbers (`unverifiedLocalNumbersFabricated: false`).

4. **Document Protection & Zero Default Storage (`DOCUMENT_PROTECTION_POLICY`, `detectSensitiveDocumentOrPii()`, `redactSensitiveDocumentInfo()`, `sanitizeTransientPreparationPayload()`, `preventDefaultDocumentStorage()`, `buildOfflineDivyangjanPrepSheetHtml()`)**:
   - Enforces `storesDocumentsByDefault: false`, `persistsDisabilityDocuments: false`, `persistsIdentityDocuments: false`, and `usesBrowserStorage: false`.
   - Strips prohibited disability/identity document fields (`udidNumber`, `disabilityCertificateNumber`, `divyangjanIdNumber`, `aadhaar`, `pan`, `documentBase64`, `diagnosis`, `passengerName`, `escortName`, `pnr`, etc.) and redacts sensitive tokens in free text.
   - Generates an XSS-safe offline printable preparation sheet where personal and document identifiers render strictly as `[FILL OFFLINE ON PAPER OR OFFICIAL PORTAL ONLY — DO NOT STORE]`.

## Verification
```bash
npx vitest run src/services/issue3361RailwayDivyangjanConcessionService.test.js
npx eslint src/services/issue3361RailwayDivyangjanConcessionService.js src/services/issue3361RailwayDivyangjanConcessionService.test.js
npm run lint:security
npm run build
```
