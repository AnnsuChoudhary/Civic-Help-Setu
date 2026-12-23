# National Trust Gharaunda Group-Home Availability and Admission Guide (#3706)

## Overview
The Gharaunda Guide helps adults aged 18+ with disabilities covered under the National Trust Act, 1999 (Autism, Cerebral Palsy, Intellectual Disability, Multiple Disabilities), their families, and legal guardians understand verified Gharaunda group-home rules, admission assessment steps, required documentation, published funding norms vs Above-LIG fees, live vacancy confirmation, and official Registered Centres vs unverified organisations.

- **Data:** `src/data/gharaundaGuideData.js`
- **Service & Provenance Engine:** `src/services/gharaundaGuideService.js`
- **Consent-Gated Local Storage:** `src/services/gharaundaGuideStorage.js`
- **UI & Styles:** `src/pages/GharaundaGuidePage.jsx`, `src/pages/GharaundaGuidePage.css`
- **Routes:** `/gharaunda-guide`, `/services/gharaunda-guide`
- **Tests:**
  - `npx vitest run src/services/gharaundaGuideService.test.js`
  - `npx vitest run src/services/gharaundaGuideStorage.test.js`
  - `npx vitest run src/pages/GharaundaGuidePage.test.jsx`

---

## 1. Data Schema

### `GHARAUNDA_SCHEME_RULES`
Each structured rule entry in `src/data/gharaundaGuideData.js` records:
- `id`: Unique slug (e.g., `gharaunda-target-beneficiaries`, `gharaunda-published-costs`)
- `category`: One of `target_beneficiaries`, `support_model`, `eligibility`, `admission_assessment`, `documentation`, `published_costs`, `vacancy_confirmation`, `grievance_and_reporting`
- `status`: One of `active`, `expired`, `paused`, `unavailable`, `awaiting_verification`
- `jurisdictionCode` & `jurisdictionName`: Statutory scope (`IN-CENTRAL` or State/UT ISO 3166-2:IN code)
- `issuingAuthority`: Official issuing body (e.g., The National Trust, District LLC under Section 13(1))
- `officialSourceUrl`: Verified `https://` URL on `.gov.in` or `.nic.in`
- `publicationDate` & `effectiveDate` & `publicationBasis`: Exact circular date or `null` paired with `publicationBasis` when the official overview page omits a consolidated date
- `lastVerifiedDate`: `YYYY-MM-DD` date last checked against official portals
- `plainLanguageSummary`, `summary`, `details`, `verificationNote`, and optional `translations`

### `GHARAUNDA_DIRECTORY_RECORDS`
`buildFullGharaundaJurisdictionDataset()` combines verified central directory references in `RESEARCHED_GHARAUNDA_DIRECTORY_RECORDS` with all 36 States and Union Territories (`INDIA_STATES_AND_UTS`):
- Every directory entry includes `registrationTier`:
  - `official_registered_centre` (`IN-CENTRAL` National Trust RO lookup, Samarth-cum-Gharaunda merged reference, District LLC guardianship channel)
  - `unverified_organisation` (explicit warning notice for unverified private homes plus all State/UT rosters until verified locally)
- Unverified State/UT entries are materialized with `status: 'awaiting_verification'`, `capacityDisclosure: null`, `feesDisclosure: null`, and `facilities: []` so bed counts, phone numbers, and Above-LIG fees are never guessed.

### `GHARAUNDA_COST_SCHEDULE`, `GHARAUNDA_DOCUMENT_CHECKLIST`, `GHARAUNDA_ADMISSION_STEPS`, `GHARAUNDA_REPORT_REASONS`
Structured tables and checklists covering National Trust RO grant norms (setup ₹2,90,000, monthly recurring ₹5,000–₹10,000 norm range, Crisis Fund up to ₹10,00,000, Work-Centre ₹25,000–₹1,00,000) vs mutually agreed Above-LIG fees, adult 18+ & LLC documentation, the 6-step admission/assessment journey, and listing-report categories.

---

## 2. Source-Verification & Staleness Process

1. **Official Domains Only:** `evaluateGharaundaRule()` and `evaluateGharaundaListing()` validate `officialSourceUrl` via `checkSourceUrl()` (`https://` on `.gov.in` or `.nic.in` including `myscheme.gov.in`, `depwd.gov.in`, `swavlambancard.gov.in`, `ngodarpan.gov.in`).
2. **Freshness Window (`MAX_VERIFICATION_AGE_DAYS = 90`):** Active or unavailable entries verified more than 90 days before the evaluation date are automatically demoted to `awaiting_verification` with `isStale: true`, `detailsVisible: false`, and `isOfficialRegisteredCentre: false`.
3. **Strict Official vs Unverified Separation:** `evaluateGharaundaListing()` ensures only records with `registrationTier: 'official_registered_centre'`, `displayStatus: 'active'`, and `provenanceValid: true` appear in `officialCentres`. Everything else is routed to `unverifiedOrganisations`.
4. **Transparent Listing Reporting:** Citizens can report outdated RO entries, closed centres, broken government links, misleading fee/vacancy claims, or inaccessible premises. Reports require either an official `.gov.in`/`.nic.in` URL or explicit confirmation that no public circular URL exists yet, block personal identifiers, and enter the review queue marked `awaiting_verification`.

---

## 3. Privacy Boundaries & Local Storage

- **Allowlisted Storage Key:** `chs_gharaunda_guide_v1`, registered in `src/services/sensitiveStorageGuardService.js` (`consentRequired: true`) and written exclusively via `safeStorageWrite()`.
- **PII Blocking:** `hasForbiddenPersonalData()` blocks Aadhaar-like 12-digit numbers, PANs, UDID-like IDs, Indian mobile numbers, emails, OTP/passwords, and bank/ID numbers in search inputs, private notes, shareable URLs, analytics events, and listing reports.
- **Strict Separation:** Private family/guardian enquiry notes (`privateNotes`) are stored separately from listing reports (`listingReports`) and are excluded by `buildShareableGharaundaPath()` and `buildSafeGharaundaAnalyticsEvent()`.
- **User Controls:** Users must explicitly opt in before browser storage is written and can export JSON, delete individual state notes or reports, delete all saved data, or withdraw consent (which purges `chs_gharaunda_guide_v1`).

---

## 4. How Maintainers Add Another State/UT Roster

1. Confirm the State/UT's active Registered Organisations (ROs) sanctioned for **Gharaunda** or **Samarth-cum-Gharaunda** on `https://thenationaltrust.gov.in/`, NGO-Darpan (`https://ngodarpan.gov.in/`), and the State Disability Commissioner / District LLC portal (`.gov.in` / `.nic.in`).
2. Add or replace the entry for that State/UT's `jurisdictionCode` (matching `INDIA_STATES_AND_UTS`) inside `RESEARCHED_GHARAUNDA_DIRECTORY_RECORDS` in `src/data/gharaundaGuideData.js` (and update `buildFullGharaundaJurisdictionDataset()` to look up researched State/UT entries by `jurisdictionCode` so verified states override the `awaiting_verification` fallback):
   - Set `registrationTier: GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE`
   - Set `status: GHARAUNDA_STATUSES.ACTIVE`
   - Provide `issuingAuthority`, `officialSourceUrl`, `publicationDate` (or `null` + `publicationBasis`), `lastVerifiedDate` (`YYYY-MM-DD`), `accessibilitySummary`, `capacityDisclosure`, `feesDisclosure`, `grievanceChannel`, and verified `facilities`.
3. Never hard-code unverified live bed vacancy counts or unconfirmed Above-LIG fee numbers.
4. Run all Gharaunda verification checks:
   ```bash
   npx vitest run src/services/gharaundaGuideService.test.js src/services/gharaundaGuideStorage.test.js src/pages/GharaundaGuidePage.test.jsx
   ```

---

## 5. Manual Test Steps

1. **Navigation & Mobile/Desktop Layout:** Open `/gharaunda-guide` from the Navbar (`Explore` -> `Gharaunda Adult Group-Home Guide`) or `/services`. Verify `360px` mobile and desktop views show no horizontal overflow and readable `rem` text.
2. **Keyboard & Assistive Technology:** Use `Tab` / `Shift+Tab` / `Enter` / `Space` across skip links, toolbar controls (Plain Language, High Contrast, Text Size, Read Summary), rule category tabs (`role="tab"`), directory filters, Reset Filters, Copy Shareable Filter Link, admission checklist, readiness inputs, listing report form, and private notes. Confirm visible focus outlines and `aria-live="polite"` / `role="alert"` announcements.
3. **Official vs Unverified Separation:** Inspect Section 3 and confirm Official Registered Centre References appear separately from Unverified Organisations & Unconfirmed State Rosters.
4. **Loading, Error, Empty & Offline Recovery:** Toggle browser Network to Offline (verify offline banner while rules and consent-gated local data work), filter for a non-existent search term (verify EmptyState + Reset Filters), and test failed live sync recovery (`Retry Sync`).
5. **Multilingual & Fallback Check:** Switch language to Hindi (`hi`) to verify translated headings/summaries and `UntranslatedBadge`; switch to Tamil (`ta`) or Bengali (`bn`) to verify graceful English fallback notices.
6. **Privacy, Reporting & Export/Delete:** Test entering a mobile number or Aadhaar in Search, Report Listing, and Private Notes (all must be blocked). Submit a valid non-PII listing report (verify `Awaiting Verification` badge and deletion). Opt into consent, save a non-PII private note, copy the shareable URL (notes omitted), export JSON, delete state note, and withdraw consent / delete all data.
