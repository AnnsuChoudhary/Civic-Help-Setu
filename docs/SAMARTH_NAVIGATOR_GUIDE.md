# National Trust Samarth Residential and Respite-Care Facility Navigator (#3705, #3725)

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
- `officialSourceUrl`: Verified `https://` URL on `.gov.in`, `.nic.in`, or `thenationaltrust.in`
- `publicationDate` / `effectiveDate` / `publicationBasis`: Order date or explicit explanation when the official overview page omits a consolidated date
- `lastVerifiedDate`: `YYYY-MM-DD` date last verified against official sources
- `plainLanguageSummary` & `details`: Plain-language summary and verified rule points

### `SAMARTH_FACILITY_RECORDS`
`buildFullSamarthJurisdictionDataset()` materializes `IN-CENTRAL` plus all 28 States and 8 Union Territories. The ten entries in the [National Trust roster](https://thenationaltrust.in/upload/uploadfiles/files/SAMARTH%20vacant.pdf) are search leads only. Each tuple contains a jurisdiction code, district and public organisation name. No contact details or occupancy figures are imported. All local statuses remain awaiting verification.

## 2. Source verification

Reviewed 2026-12-23. Compare the [scheme overview](https://thenationaltrust.in/content/innerpage/schemes.php), [registry](https://thenationaltrust.in/content/centre-sanctioned-list.php), roster and [grievance channel](https://thenationaltrust.in/content/innerpage/grievance-redressal.php) every 90 days. Recheck sooner on changes. Stale records hide details. A review date does not establish a publication date.

The undated roster and the linked 2021 evaluation (section 2.4.3) differ on capacity. Keep the historical label and both citations until the Trust confirms current limits. Admission documents, care arrangements and contributions are enquiry prompts. Do not infer eligibility, fees or vacancies.

## 3. Privacy Boundaries

- **PII Blocking:** `hasForbiddenPersonalData()` blocks Aadhaar-like 12-digit numbers, PANs, Indian mobile numbers, emails, OTP/passwords, and 9–18 digit bank/ID numbers in search, shareable URLs, analytics events, and local care notes.
- **Browser-Only Notes:** Private family/care enquiry notes are stored solely in `localStorage` (`civicbridge_samarth_care_notes_v1`), registered in `src/services/sensitiveStorageGuardService.js`.
- **Export & Delete Controls:** Users can export their notes as JSON or delete individual state notes / all notes at any time. `buildShareableSamarthPath()` and `buildSafeSamarthAnalyticsEvent()` strip private notes and PII.

---

## 4. How Maintainers Add Another State/UT Roster

1. Compare every row against the official roster before advancing the shared check date. Keep separate dates for separately reviewed sources.
2. Add new rows to `entries` using codes from `INDIA_STATES_AND_UTS`. Keep IDs unique if multiple centres share a district. Update the count and fixtures. Verify that a district search matches only the correct jurisdiction and stale results hide facility names.
3. Allow only predefined filter values in sharing and analytics. Local notes are unencrypted, shared by the browser profile and retained until deleted. Identifier detection cannot catch all personal information. Export previews are private JSON for manual copying.
4. Run the unit and integration tests:
   ```bash
   npx vitest run src/services/samarthNavigatorService.test.js src/pages/SamarthNavigatorPage.test.jsx
   ```

---

## 5. Manual Test Steps

1. **Navigation & Responsive Layout:** Open `/samarth-navigator` from the Navbar or `/services`. Verify mobile (`360px`) and desktop layouts have no horizontal overflow and readable text.
2. **Keyboard & Screen Reader Navigation:** Tab through scheme category buttons, directory filters, Reset Filters, Copy Shareable Filter Link, enquiry checklist checkboxes, preparedness selects, and private notes controls; confirm visible focus outlines and `aria-live="polite"` / `role="alert"` announcements.
3. **Offline & Sync Recovery:** Toggle browser Network to Offline and verify the offline banner appears while scheme rules, checklist, and local notes continue working.
4. **Multilingual Fallback:** Switch language to Hindi (`hi`) to verify translated headings, and switch to Tamil (`ta`) or Bengali (`bn`) to verify graceful English fallback with `UntranslatedBadge`.
5. **Privacy & Export/Delete:** Test entering a phone number in Search and Private Notes (must be blocked), save a non-PII note, copy the shareable URL (note must be excluded), export JSON, and delete notes.
