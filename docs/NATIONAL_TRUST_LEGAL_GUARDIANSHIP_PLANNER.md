# National Trust Legal Guardianship: Local Level Committee Application Planner (#3708)

A source-grounded, privacy-first, plain-language procedural guide and step-by-step planner for legal guardianship under **The National Trust for the Welfare of Persons with Autism, Cerebral Palsy, Mental Retardation and Multiple Disabilities Act, 1999** (Sections 13–17), **National Trust Rules, 2000** (Rules 16, 27), and **Board of the Trust Regulations, 2001** (Regulations 11–14).

- **Routes:** `/legal-guardianship-planner` and `/services/legal-guardianship-planner`
- **Page & Styles:** `src/pages/LegalGuardianshipPlannerPage.jsx`, `src/pages/LegalGuardianshipPlannerPage.css`
- **Structured Data:** `src/data/legalGuardianshipData.js`
- **Domain Engine & Privacy Boundaries:** `src/services/legalGuardianshipService.js`
- **Consent-Gated Local Storage:** `src/services/legalGuardianshipStorage.js` (`chs_legal_guardianship_prep_v1` in `src/services/sensitiveStorageGuardService.js`)

---

## 1. Data Schema

All statutory rules, supporting documents, grievance/role routes, and jurisdiction directory records live in `src/data/legalGuardianshipData.js` rather than inside UI components.

### `LEGAL_GUARDIANSHIP_RULES` Entry Fields

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique lowercase hyphenated rule identifier. |
| `category` | `string` | One of `eligibility`, `llc_jurisdiction`, `application_prep`, `documents`, `role_boundaries`, `review_renewal`, `grievance_routes`. |
| `title` | `string` | Plain-language rule heading. |
| `plainLanguageSummary` | `string` | Accessible summary avoiding legal jargon. |
| `details` | `string[]` | Specific verified statutory and procedural points. |
| `status` | `'active' \| 'expired' \| 'paused' \| 'unavailable' \| 'awaiting_verification'` | Transparent lifecycle state. |
| `issuingAuthority` | `string` | Statutory body or department (e.g., Parliament of India, The National Trust). |
| `officialSourceUrl` | `string` | Official HTTPS URL (`.gov.in` or `.nic.in`), checked by `checkSourceUrl()` and `safeHttpUrl()`. |
| `publicationDate` | `string \| null` | `YYYY-MM-DD` enactment/publication date when printed, or `null` with `publicationBasis`. |
| `effectiveDate` | `string \| null` | `YYYY-MM-DD` effective date when printed, or `null` with `publicationBasis`. |
| `publicationBasis` | `string` | Explicit explanation of the Act section, Rule, Regulation, or portal page when a single circular date is not printed. |
| `jurisdiction` | `{ level, states, districts, localBody }` | Compatible with `src/services/jurisdictionService.js`. |
| `lastVerifiedAt` | `string` | `YYYY-MM-DD` date last verified against official sources. |
| `translations` | `object` (optional) | Reviewed translations keyed by language code (e.g., `hi`). |

### `LLC_JURISDICTION_RECORDS`
`buildLlcJurisdictionDirectory()` emits `IN-CENTRAL` (`status: 'active'`) plus all 36 States and Union Territories from `INDIAN_STATES_AND_UTS` (`src/data/jurisdictions.js`). Any State/UT without an audited entry in `RESEARCHED_STATE_LLC_RECORDS` is materialized with `status: 'awaiting_verification'`, `llcContactSummary: null`, `meetingSchedule: null`, and `localFilingFee: null` so district LLC contacts, fees, and schedules are never inferred or invented.

---

## 2. Source-Verification & Staleness Process

1. **Official Sources Only:** Every rule and directory record must cite an `https://` URL on `.gov.in` or `.nic.in` (`indiacode.nic.in`, `thenationaltrust.gov.in`, `nationaltrust.nic.in`, `depwd.gov.in`, `swavlambancard.gov.in`, `pgportal.gov.in`).
2. **90-Day Staleness Window (`STALE_SOURCE_MAX_AGE_DAYS = 90`):**
   - `evaluateRecordProvenance()` checks `issuingAuthority`, `officialSourceUrl`, `jurisdiction`, `publicationDate`/`effectiveDate`, and `lastVerifiedAt`.
   - Any active or unavailable record verified more than 90 days before the evaluation date is demoted to `awaiting_verification` (`effectiveLabel: 'awaiting_reverification'`) with `detailsVisible: false`.
3. **No Legal Advice & No Guarantees:** `NON_LEGAL_ADVICE_DISCLAIMER` is attached to both the planner UI and every `generateGuardianshipApplicationPlan()` result, clearly separating procedural guidance from legal representation and distinguishing National Trust Act Section 14 from RPwD Act 2016 Section 14 limited guardianship.
4. **Periodic Review Checklist for Maintainers:**
   - Re-verify Sections 13–17 of the National Trust Act, 1999 on India Code (`indiacode.nic.in`).
   - Re-verify Form A/B/C/D filing instructions and FAQs on `thenationaltrust.gov.in` / `nationaltrust.nic.in`.
   - Update `lastVerifiedAt` only after inspecting live official pages.

---

## 3. Privacy Boundaries & Local Storage

- **Minimum Data Collection:** The planner accepts only coarse non-identifying selections (`condition`, `ageStage`, `applicantRole`, `scope`, `wardFemaleWithMarriedMaleApplicant`, `residenceStatus`, `state`). It never requests names, dates of birth, Aadhaar, UDID numbers, PAN, addresses, phone numbers, emails, or document uploads.
- **PII Blocking:** `hasSensitivePersonalData()` blocks Aadhaar, UDID numbers, PAN, Indian phone numbers, emails, IFSC/bank accounts, OTPs/passwords, and application reference numbers in search inputs, shareable URLs, analytics events, and local notes.
- **Consent-Gated Browser Storage:** `src/services/legalGuardianshipStorage.js` stores preparation notes solely under `chs_legal_guardianship_prep_v1` in `localStorage` (registered in `STORAGE_INVENTORY_ALLOWLIST` with `consentRequired: true` and written via `safeStorageWrite`).
- **Share URL & Analytics Isolation:** `buildSafeGuardianshipShareUrl()` allowlists only `tab`, `category`, `status`, `state`, and non-PII `q`. `buildSafeGuardianshipAnalyticsEvent()` strips all personal notes, checklist items, and applicant/condition answers.
- **Export & Delete Controls:** Users can export their local preparation state as JSON, delete all local notes immediately, or withdraw storage consent (which purges `chs_legal_guardianship_prep_v1`).

---

## 4. How Maintainers Add Another State or Union Territory LLC Directory Entry

1. Choose the exact canonical State/UT name from `INDIAN_STATES_AND_UTS` in `src/data/jurisdictions.js`.
2. Verify official Local Level Committee (LLC) nodal portal details, State Disability Commissioner portal, or official notification on a `.gov.in` or `.nic.in` domain (never copy unverified personal mobile numbers or unofficial blog directories).
3. Add an entry keyed by that exact State/UT name to `RESEARCHED_STATE_LLC_RECORDS` in `src/data/legalGuardianshipData.js`, including:
   - `status: 'active'` (only if verified against a current official portal/order; otherwise `'awaiting_verification'`, `'paused'`, or `'unavailable'`),
   - `issuingAuthority`, `officialSourceUrl`, `publicationDate` / `effectiveDate` (or `null` + `publicationBasis`), `lastVerifiedAt`,
   - `llcContactSummary`, `grievanceRoute`, and `plainLanguageSummary`.
4. Run automated provenance, storage, and integration tests:
   ```bash
   npx vitest run \
     src/services/legalGuardianshipService.test.js \
     src/services/legalGuardianshipStorage.test.js \
     src/pages/LegalGuardianshipPlannerPage.test.jsx
   ```

---

## 5. Automated & Manual Test Steps

### Automated Tests

```bash
npx vitest run \
  src/services/legalGuardianshipService.test.js \
  src/services/legalGuardianshipStorage.test.js \
  src/pages/LegalGuardianshipPlannerPage.test.jsx \
  src/services/sensitiveStorageGuardService.test.js \
  src/utils/translationCoverage.test.js \
  src/components/Navbar.test.jsx
```

### Manual Test Steps

1. **Navigation & Mobile/Desktop Layout:** Open `/legal-guardianship-planner` from the Navbar drawer or `/services`. Check at `360px`/`375px` mobile and `1280px` desktop widths to confirm zero horizontal overflow, readable `>= 1rem` text, and `>= 44px` interactive controls.
2. **Keyboard & Assistive Technology:** Use `Tab`, `Shift+Tab`, `Enter`, and `Space` across skip links, planner selects, category `role="tab"` buttons, directory filters, document checklist checkboxes, and local note controls; confirm visible `:focus-visible` outlines, forced-colors contrast, `role="alert"` errors, and `aria-live="polite"` status updates.
3. **Planner Pathways & Validation:** Submit with blank fields to verify validation; select an adult National Trust disability to inspect the 6-step Form A/B/C/D plan; select `Other Disability` to confirm RPwD Act Section 14 routing; select `Reviewing existing Form B` to confirm Section 17 & Form C/D guidance.
4. **Offline & Language Fallback:** Toggle browser Offline mode to confirm the guide, planner, and checklist continue working; switch language to Hindi (`hi`) for translated UI/rule summaries and Tamil (`ta`) or Bengali (`bn`) to verify explicit English fallback notices.
5. **Privacy & Export/Delete:** Confirm entering a phone number or Aadhaar in Search or Notes is blocked, enable local storage consent, save a non-identifying note, verify the copied share URL excludes private notes and planner choices, export JSON, and delete all local notes.
