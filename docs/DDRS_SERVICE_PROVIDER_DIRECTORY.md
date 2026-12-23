# Deendayal Disabled Rehabilitation Scheme (DDRS) Service Provider Directory (#3709)

A source-grounded, jurisdiction-aware directory for the **Deendayal Divyangjan Rehabilitation Scheme (DDRS)** (formerly Deendayal Disabled Rehabilitation Scheme), administered by the **Department of Empowerment of Persons with Disabilities (DEPwD)**, Ministry of Social Justice & Empowerment, Government of India.

- **Routes:** `/ddrs-directory` and `/services/ddrs-directory`
- **Page & Styles:** `src/pages/DdrsDirectoryPage.jsx`, `src/pages/DdrsDirectoryPage.css`
- **Structured Data:** `src/data/ddrsDirectoryData.js`
- **Multilingual UI Messages:** `src/data/ddrsDirectoryMessages.js` (plus `nav.ddrsDirectory` in `src/locales/en.json` and `src/locales/hi.json`)
- **Domain Rules & Privacy Guard:** `src/services/ddrsDirectoryService.js`
- **Consent-Gated Local Storage:** `src/services/ddrsDirectoryStorage.js` (allowlisted as `chs_ddrs_directory_notes_v1` in `src/services/sensitiveStorageGuardService.js`)

---

## 1. Core Editorial & Distinction Rules

1. **Funded NGO vs. Government Office:** Organisations funded under DDRS are independent non-governmental Implementing Agencies (`entityType: 'ddrs_funded_ngo'`, `isGovernmentOffice: false`), **not** government offices, District Hospitals, or District Disability Rehabilitation Centres (DDRCs). Government verification portals and statutory bodies are tagged separately (`government_office_or_ddrc`, `statutory_grievance_body`, `scheme_rule`).
2. **No Quality or Vacancy Guarantees:** Every directory record sets `qualityGuaranteed: false` and `beneficiaryAccess.vacancies: null` unless backed by an authoritative live feed. Receiving Grant-in-Aid in a past or current financial year never guarantees specialist staffing, service quality, free seats, or current admissions.
3. **Never Invent Unpublished Facts:** Missing contact phone numbers, timings, addresses, publication dates, or effective dates remain `null` and render transparently (`Not printed in linked source` / `Unavailable — never inferred or guaranteed`).

---

## 2. Data Schema

All factual rules (`DDRS_SCHEME_RULES`) and provider/authority records (`DDRS_DIRECTORY_RECORDS`) live in `src/data/ddrsDirectoryData.js`.

### Factual Scheme Rule (`DDRS_SCHEME_RULES[]`)

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique slug (`rule-ddrs-*`). |
| `topic` | `string` | `scheme_purpose \| organisation_eligibility \| govt_vs_ngo_distinction \| beneficiary_access \| referral_routes \| complaint_routes`. |
| `title` | `string` | Plain rule heading. |
| `summary` | `string` | Factual rule text. |
| `plainLanguage` | `string` | Jargon-free summary shown in plain-language mode. |
| `issuingAuthority` | `string` | Official issuing ministry, department, or statutory office. |
| `officialSourceUrl` | `string` | Verified `https://` official government source URL. |
| `publicationDate` | `string \| null` | `YYYY-MM-DD` publication date when printed, else `null`. |
| `effectiveDate` | `string \| null` | `YYYY-MM-DD` effective date when specified, else `null`. |
| `jurisdiction` | `{ level, states, districts, localBody }` | Civic Help Setu jurisdiction contract (`src/services/jurisdictionService.js`). |
| `lastVerifiedDate` | `string` | `YYYY-MM-DD` date a maintainer last verified the source. |
| `status` | `'active' \| 'expired' \| 'paused' \| 'unavailable' \| 'awaiting_verification'` | Explicit verification lifecycle label. |

### Directory Record (`DDRS_DIRECTORY_RECORDS[]`)

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Lowercase hyphenated identifier (`^[a-z0-9-]{1,100}$`). |
| `recordKind` | `string` | `provider_project \| verification_portal \| grievance_authority \| state_verification_note \| scheme_archive_notice`. |
| `entityType` | `string` | `ddrs_funded_ngo \| government_office_or_ddrc \| statutory_grievance_body \| scheme_rule`. |
| `isGovernmentOffice` | `boolean` | Must be `false` for all `ddrs_funded_ngo` entries. |
| `organisationName` | `string` | Official organisation or authority name. |
| `projectTitle` | `string` | Project / school / desk title. |
| `serviceCategories` | `string[]` | One or more IDs from `DDRS_SERVICE_CATEGORIES` (8 official DDRS model categories). |
| `fundingPeriod` | `string \| null` | Financial year or cycle cited in the official source. |
| `registerReference` | `{ documentTitle, row, page } \| null` | Printed register citation when extracted from a DEPwD PDF. |
| `jurisdiction` | `{ level, states, districts, localBody }` | National, state, or district scope validated by `validateJurisdiction`. |
| `issuingAuthority` | `string` | Authoritative body publishing the record. |
| `officialSourceUrl` | `string` | Validated `https://` official URL (may include `#page=<n>` for PDF citations). |
| `publicationDate` | `string \| null` | Printed source publication date (`YYYY-MM-DD`) or `null`. |
| `effectiveDate` | `string \| null` | Guideline / financial year effective date (`YYYY-MM-DD`) or `null`. |
| `lastVerifiedDate` | `string` | `YYYY-MM-DD` maintainer verification date. |
| `status` | `string` | `active \| expired \| paused \| unavailable \| awaiting_verification`. |
| `beneficiaryAccess` | `object` | `udidRequired`, `referralSummary`, `contactPhone` (`null` if unpublished), `address`, `timings`, `vacancies: null`, `feesOrStipendNote`. |
| `complaintRouteIds` | `string[]` | Matching IDs in `DDRS_SCHEME_RULES` (CPGRAMS, DEPwD desk, CCPD). |
| `qualityGuaranteed` | `false` | Always `false`; enforced by `validateDdrsRecordProvenance()`. |
| `translations` | `object` | Optional reviewed translations keyed by locale (`hi`, `bn`, `ta`). |

---

## 3. Source-Verification & Staleness Process

1. **Authoritative Domains Only:** Verify scheme rules and provider lists exclusively against `.gov.in` / `.nic.in` / `s3waas.gov.in` portals (`depwd.gov.in/en/ddrs/`, `grants.depwd.gov.in`, `ngodarpan.gov.in`, `swavlambancard.gov.in`, `pgportal.gov.in`, `ccdisabilities.nic.in`, `pib.gov.in`).
2. **Instalment Deduplication:** Multiple grant instalments in a single financial year for the same NGO and project category represent one project entry—never list separate instalments as separate service centres.
3. **180-Day Staleness Check (`STALE_SOURCE_MAX_AGE_DAYS = 180`):**
   - `evaluateDdrsRecordStatus(record, referenceDate)` marks any record whose `lastVerifiedDate` is older than 180 days (or invalid/future) as stale (`isStale: true`, `canShowVerifiedOperationalDetails: false`) and displays **"Needs re-verification (> 180 days old)"**.
   - Re-verify against DEPwD / e-Anudaan before updating `lastVerifiedDate`.
4. **Historical Grant Lists vs. Live Status:** Grant release PDFs (such as FY 2023–24 published `2024-06-26`) verify historical funding only; unless live current-year sanction is confirmed on e-Anudaan/State records, keep `status: 'awaiting_verification'`.
5. **User Correction Requests:** Submitted drafts (`buildDdrsCorrectionRequest`) require an `https://` official source URL, valid `YYYY-MM-DD` source date, factual note free of PII, and stay `pending_maintainer_review` without mutating bundled records directly.

---

## 4. How Maintainers Add Another State or Union Territory

1. **Use Canonical State/UT Names:** Choose the exact string from `INDIAN_STATES_AND_UTS` in `src/data/jurisdictions.js` (for example `'Karnataka'`, `'Kerala'`, `'Delhi'`).
2. **Locate Official Evidence:** Obtain the DEPwD e-Anudaan / Grant Release Register PDF row and page number, or an official State Differently Abled Welfare / Commissionerate order (`https://...gov.in`).
3. **Add Structured Records in `src/data/ddrsDirectoryData.js`:**
   - For an NGO listed in a DEPwD Grant Release Register, use `makeGrantRegisterNgo({ id, registerRow, registerPage, state, district, organisationName, projectTitle, serviceCategory, status })`.
   - For a state verification/oversight note, add an entry with `jurisdiction: stateJ('<State Name>')`, `entityType: 'government_office_or_ddrc'`, `isGovernmentOffice: true`, `qualityGuaranteed: false`, and `beneficiaryAccess.vacancies: null`.
   - Preserve exact official NGO names, keep unpublished contacts as `null`, and set `status` honestly (`'awaiting_verification'` for historical grant rows until current-year active status is verified).
4. **Validate Automatically:**
   ```bash
   npx vitest run src/services/ddrsDirectoryService.test.js src/services/ddrsDirectoryStorage.test.js src/pages/DdrsDirectoryPage.test.jsx
   ```
   `auditAllDdrsBundledRecords()` runs automatically and fails if any record violates jurisdiction, provenance, entity-separation, or non-guarantee invariants.

---

## 5. Privacy Boundaries & Local Storage

- **Minimum Data Collection:** Never asks for or accepts Aadhaar, UDID numbers, PAN, phone numbers, email addresses, bank/IFSC details, beneficiary names, or clinical diagnoses.
- **URL, Map & Analytics Isolation:** `buildSafeDdrsShareUrl()` and `buildSafeDdrsAnalyticsEvent()` allowlist only coarse filter parameters (`entity`, `state`, `district`, `cat`, `status`, `hideStale`, non-PII `q`). Private notes and readiness selections are excluded.
- **Consent-Gated Local Notes (`chs_ddrs_directory_notes_v1`):** Stored only in `localStorage` via `safeStorageWrite` after explicit consent, screened by `checkDdrsPrivacyBoundary`, and paired with per-entry delete, delete-all, JSON export, and consent-withdrawal purge controls.

---

## 6. Testing

### Automated Tests

```bash
npx vitest run \
  src/services/ddrsDirectoryService.test.js \
  src/services/ddrsDirectoryStorage.test.js \
  src/pages/DdrsDirectoryPage.test.jsx \
  src/services/sensitiveStorageGuardService.test.js \
  src/utils/translationCoverage.test.js \
  src/components/Navbar.test.jsx
```

### Manual Verification Steps

1. **Mobile & Desktop Responsiveness:** Open `/ddrs-directory` at `360px`, `768px`, and `1280px` viewports; confirm filters stack cleanly, touch targets are ≥ 44px, and there is no horizontal overflow.
2. **Keyboard Navigation & Screen Reader Support:** Tab through skip links, language/plain-language controls, entity-type tabs (`aria-pressed`), state/district selects, directory cards, private notes, and correction form; verify `:focus-visible` rings, `aria-live="polite"` counts, and `role="alert"` validation messages.
3. **High Contrast & Scalable Text:** Toggle High Contrast and 200% font size in Civic Help Setu's Accessibility Toolbar; confirm badges, definition lists, and official URLs wrap cleanly without clipping.
4. **NGO vs. Govt Distinction & Non-Guarantee Checks:** Filter by `DDRS-Funded NGOs (Not Govt Offices)`, select `Odisha` → `Subarnapur`, and confirm NRDC's two distinct projects show `Not a Govt Office`, `No seat or quality guarantee`, `Vacancies: Unavailable — never inferred or guaranteed`, and exact register row/page citations.
5. **Privacy, Delete & Export:** Enter a phone number in search (confirm blocked alert); enable storage consent, attempt saving Aadhaar (blocked), save a non-PII note, export JSON, copy a safe filter link (verifying notes/readiness are omitted), and delete all saved notes.
6. **Language Fallback & Offline State:** Switch to Hindi (`hi`), Bengali (`bn`), and Tamil (`ta`) to confirm the English fallback banner and untranslated-record fallback label; test browser offline mode to confirm bundled records and local notes remain accessible.
