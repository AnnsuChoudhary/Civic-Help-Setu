# National Trust Samarth Residential and Respite-Care Facility Navigator (#3705)

## Overview
The Samarth Navigator helps persons with disabilities covered under the National Trust Act, 1999 (Autism, Cerebral Palsy, Intellectual Disability, Multiple Disabilities), their families, and social workers inspect verified scheme rules, capacity/safety disclosures, jurisdiction-aware directory status, an enquiry checklist, and privacy-safe local notes.

- **Data:** `src/data/samarthNavigatorData.js`
- **Service & Privacy Engine:** `src/services/samarthNavigatorService.js`
- **UI & Styles:** `src/pages/SamarthNavigatorPage.jsx`, `src/pages/SamarthNavigatorPage.css`
- **Routes:** `/samarth-navigator`, `/services/samarth-navigator`
- **Tests:**
  - `npx vitest run src/services/samarthNavigatorService.test.js`
  - `npx vitest run src/pages/SamarthNavigatorPage.test.jsx`

---

## 1. Data Schema

### `SAMARTH_SCHEME_RULES`
Each rule object stores:
- `id`: Unique rule slug (e.g., `samarth-eligibility`, `samarth-capacity`, `samarth-grievance`)
- `category`: One of `eligibility`, `admission`, `services`, `fees`, `safety`, `capacity`, `grievance`
- `status`: One of `active`, `expired`, `paused`, `unavailable`, `awaiting_verification`
- `jurisdictionCode` & `jurisdictionName`: Statutory scope (`IN-CENTRAL` or State/UT ISO 3166-2:IN code)
- `issuingAuthority`: Official issuing body (e.g., The National Trust, DEPwD, MSJE)
- `officialSourceUrl`: Verified `https://` URL on `.gov.in`, `.nic.in`, `myscheme.gov.in`, or `depwd.gov.in`
- `publicationDate` / `effectiveDate` / `publicationBasis`: Order date or explicit explanation when the official overview page omits a consolidated date
- `lastVerifiedDate`: `YYYY-MM-DD` date last verified against official sources
- `plainLanguageSummary` & `details`: Plain-language summary and verified rule points

### `SAMARTH_FACILITY_RECORDS`
`buildFullSamarthJurisdictionDataset()` materializes `IN-CENTRAL` plus all 28 States and 8 Union Territories. Any State/UT without a verified local centre roster in `RESEARCHED_SAMARTH_FACILITY_RECORDS` is automatically materialized with `status: 'awaiting_verification'`, `capacityDisclosure: null`, `feesDisclosure: null`, and `facilities: []` so vacancies, contacts, and fee schedules are never guessed.

---

## 2. Source-Verification & Staleness Process

1. **Official Domains Only:** `evaluateSamarthRecord()` and `evaluateSamarthRule()` validate `officialSourceUrl` using `checkSourceUrl()` (`https://` on `.gov.in`, `.nic.in`, `myscheme.gov.in`, or `depwd.gov.in`).
2. **Freshness Window (`MAX_VERIFICATION_AGE_DAYS = 90`):** Active or unavailable entries older than 90 days are automatically demoted to `awaiting_verification` with `isStale: true` and `detailsVisible: false`.
3. **No Vacancy Guarantees:** Both the data layer and UI enforce `NO_VACANCY_GUARANTEE_DISCLAIMER`, disclosing the 30-resident standard batch / 39-resident maximum cap and 1:1 BPL/LIG to Above-LIG ratio without implying open seats.

---

## 3. Privacy Boundaries

- **PII Blocking:** `hasForbiddenPersonalData()` blocks Aadhaar-like 12-digit numbers, PANs, Indian mobile numbers, emails, OTP/passwords, and 9–18 digit bank/ID numbers in search, shareable URLs, analytics events, and local care notes.
- **Browser-Only Notes:** Private family/care enquiry notes are stored solely in `localStorage` (`civicbridge_samarth_care_notes_v1`), registered in `src/services/sensitiveStorageGuardService.js`.
- **Export & Delete Controls:** Users can export their notes as JSON or delete individual state notes / all notes at any time. `buildShareableSamarthPath()` and `buildSafeSamarthAnalyticsEvent()` strip private notes and PII.

---

## 4. How Maintainers Add Another State/UT Roster

1. Verify current Registered Organisations (ROs) and sanctioned Samarth / Samarth-cum-Gharaunda centres for the State/UT on `https://thenationaltrust.gov.in/` or the State Disability Commissioner / District LLC portal (`.gov.in` / `.nic.in`).
2. Add an entry for that State/UT's `jurisdictionCode` (matching `INDIA_STATES_AND_UTS`) to `RESEARCHED_SAMARTH_FACILITY_RECORDS` in `src/data/samarthNavigatorData.js`, including `issuingAuthority`, `officialSourceUrl`, `publicationBasis` (or `publicationDate`), `lastVerifiedDate`, `status`, `capacityDisclosure`, `feesDisclosure`, `grievanceChannel`, and `facilities`.
3. Run the unit and integration tests:
   ```bash
   npx vitest run src/services/samarthNavigatorService.test.js src/pages/SamarthNavigatorPage.test.jsx
   ```

---

## 5. Manual Test Steps

1. **Navigation & Responsive Layout:** Open `/samarth-navigator` from the Navbar or `/services`. Verify mobile (`360px`) and desktop layouts have no horizontal overflow and readable text.
2. **Keyboard & Screen Reader Navigation:** Tab through scheme category tabs, directory filters, Reset Filters, Copy Shareable Filter Link, enquiry checklist checkboxes, preparedness selects, and private notes controls; confirm visible focus outlines and `aria-live="polite"` / `role="alert"` announcements.
3. **Offline & Sync Recovery:** Toggle browser Network to Offline and verify the offline banner appears while scheme rules, checklist, and local notes continue working.
4. **Multilingual Fallback:** Switch language to Hindi (`hi`) to verify translated headings, and switch to Tamil (`ta`) or Bengali (`bn`) to verify graceful English fallback with `UntranslatedBadge`.
5. **Privacy & Export/Delete:** Test entering a phone number in Search and Private Notes (must be blocked), save a non-PII note, copy the shareable URL (note must be excluded), export JSON, and delete notes.
