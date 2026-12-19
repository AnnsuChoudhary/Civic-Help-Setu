# Early Intervention Centre & Disability Support Referral Directory (`#3700`)

## Overview
- **Routes**: `/early-intervention-directory` and `/services/early-intervention-directory`
- **Navigation integration**: Linked from the Explore drawer in `src/components/Navbar.jsx` and the quick-action header in `src/pages/Services.jsx`
- **Data**: `src/data/earlyInterventionDirectory.js`
- **Translations**: `src/data/earlyInterventionMessages.js`
- **Service & Storage**:
  - `src/services/earlyInterventionDirectoryService.js`
  - `src/services/earlyInterventionNotesStorage.js`
- **Page & Styles**:
  - `src/pages/EarlyInterventionDirectoryPage.jsx`
  - `src/pages/EarlyInterventionDirectoryPage.css`
- **Tests**:
  - `src/services/earlyInterventionDirectoryService.test.js`
  - `src/pages/EarlyInterventionDirectoryPage.test.jsx`

---

## 1. Data Schema (`src/data/earlyInterventionDirectory.js`)

Every facility and scheme rule lives in `EARLY_INTERVENTION_RECORDS` with the following structured schema:

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` (`^[a-z0-9-]{1,100}$`) | Yes | Stable slug (e.g., `tn-niepmd-chennai`). |
| `recordType` | `'facility' \| 'facility_network' \| 'scheme_rule'` | Yes | Distinguishes physical centres, national centre networks, and scheme rules. |
| `stream` | `'medical_care' \| 'scheme_navigation'` | Yes | Separates clinical early-intervention care from government scheme navigation. |
| `name` / `shortTitle` | `string` | Yes | Official name and concise selector label. |
| `jurisdiction` | `{ level, states, districts, localBody }` | Yes | Must conform to `INDIAN_STATES_AND_UTS` in `src/data/jurisdictions.js`. |
| `issuingAuthority` | `string` | Yes | Ministry, statutory body, or state department responsible for the rule. |
| `officialSourceUrl` | `string` (HTTPS) | Yes | Direct official `.gov.in` / `.nic.in` / statutory portal URL. |
| `publicationOrEffectiveDate` | `string (YYYY-MM-DD) \| null` | Yes | Publication or effective date of the circular/scheme; `null` if unpublished. |
| `lastVerifiedDate` | `string (YYYY-MM-DD) \| null` | Yes | Date a maintainer last checked the official source; `null` when awaiting verification. |
| `expiresAt` | `string (YYYY-MM-DD) \| null` | Yes | Optional end date for time-bound camps/windows. |
| `status` | `'active' \| 'expired' \| 'paused' \| 'unavailable' \| 'awaiting_verification'` | Yes | Explicit verification/availability status. |
| `ageRange` | `{ minMonths, maxMonths, label } \| null` | Yes | Published age band in months; `null` if unavailable. |
| `serviceCategories` | `string[]` | Yes | Keys from `SERVICE_CATEGORIES`. |
| `referralRoute` | `{ type, summary, plainLanguageSummary }` | Yes | Key from `REFERRAL_ROUTE_TYPES` and plain-language explanation (`null` if unavailable). |
| `appointmentRequirement` | `{ policy, detail }` | Yes | Key from `APPOINTMENT_POLICIES` and details (`null` if unavailable). |
| `eligibilitySummary` | `string \| null` | Yes | Published eligibility summary; `null` if unverified/unavailable. |
| `plainLanguageExplanation` | `string` | Yes | Everyday-language explanation without diagnostic claims. |
| `contactInfo` | `{ helpline: string \| null, officialAddressNote: string }` | Yes | Unpublished phone helplines stay `null` — never invented. |
| `exclusionsOrCaveats` | `string` | Yes | Scope caveats and re-check guidance. |

---

## 2. Source-Verification Process

1. **Official sources only**: Use primary Government of India or State/UT portals (`.gov.in`, `.nic.in`, statutory National Trust / National Institute portals). Never use third-party blogs or unverified aggregators.
2. **Never infer missing facts**: If an OPD phone number, appointment rule, effective date, or district centre roster is not stated in a dated official document, set that field to `null` and set `status` to `awaiting_verification` or `unavailable`.
3. **180-day freshness window (`DEFAULT_SOURCE_MAX_AGE_DAYS = 180`)**:
   - `evaluateRecordVerificationStatus()` automatically flags `active` records whose `lastVerifiedDate` is older than 180 days as stale and hides operational eligibility/appointment rules (`canShowOperationalRules = false`) until a maintainer re-verifies and updates `lastVerifiedDate`.
   - Any record past `expiresAt` automatically resolves to `expired`.
4. **Medical vs. Scheme boundary**: Keep clinical services (`medical_care`) distinct from benefits/certification (`scheme_navigation`). Never add diagnostic questionnaires, screening scores, or guaranteed eligibility/outcome claims.

---

## 3. Child Privacy & Data Minimization

- **Zero child PII collection**: `checkPrivacyAndDiagnosticBoundary()` rejects Aadhaar/PAN numbers, phone numbers, emails, UDID card numbers, dates of birth, child/parent name patterns, and diagnostic/prescription text in private notes, search share links, and correction drafts.
- **Device-local notes**: `earlyInterventionNotesStorage.js` stores caregiver checklist state and non-identifying notes solely in browser `localStorage` (`civic_early_intervention_notes_v1`), with explicit **Export JSON**, **Delete note for this entry**, and **Delete all saved notes** buttons.
- **Shareable URL hygiene**: `buildShareableEarlyInterventionUrl()` only encodes allowlisted non-sensitive filters (`stream`, `state`, `district`, `cat`, `status`, non-sensitive `q`). Child age (`ageYears`) and private notes are never placed in URLs or analytics.

---

## 4. How Maintainers Add Another State or Union Territory

1. **Verify official State/UT sources**: Locate the State Health Society (NHM / RBSK DEIC roster), State Commissioner for Persons with Disabilities, or DEPwD Composite Regional Centre (CRC) / DDRC official circular.
2. **Confirm jurisdiction spelling**: Match the exact State/UT name in `src/data/jurisdictions.js` (`INDIAN_STATES_AND_UTS`).
3. **Add a record to `EARLY_INTERVENTION_RECORDS`** in `src/data/earlyInterventionDirectory.js`:
   - Choose a unique lowercase slug `id` (e.g., `rj-jaipur-deic` or `kl-state-deic-network`).
   - Populate `issuingAuthority`, `officialSourceUrl` (HTTPS), `publicationOrEffectiveDate` (or `null`), `lastVerifiedDate` (or `null` if `awaiting_verification`), and `status`.
   - Keep unpublished fields as `null`.
4. **Add or review translations** (optional) in `src/data/earlyInterventionMessages.js` for `hi`, `bn`, `ta` (never machine-copy English text into non-English keys; leave missing keys omitted so the verified English fallback triggers transparently).
5. **Run automated checks**:
   ```bash
   npx vitest run src/services/earlyInterventionDirectoryService.test.js src/pages/EarlyInterventionDirectoryPage.test.jsx
   npm run lint
   npm run build
   ```

---

## 5. Manual Test Steps

1. **Navigation & Responsive Layout**:
   - Open `/services` and click **Early intervention & disability support**, or open the Navbar drawer and select **Early Intervention & Support**.
   - Verify no horizontal overflow and ≥ 44px touch targets at `375px` mobile width and `1280px` desktop width.
2. **Keyboard & Screen Reader Flow**:
   - Tab through Language selector, Stream tabs (`aria-pressed`), State/District/Category/Referral/Appointment/Status selects, Age input, Search, Reset, Share link, Caregiver Notes controls, and Correction Draft form.
   - Confirm visible `:focus-visible` outlines, live result counts (`role="status"`), and inline error announcements (`role="alert"`).
3. **High Contrast & Scalable Text**:
   - Open the Accessibility Toolbar (`AccessibilityToolbar`), enable **High Contrast** (`html[data-high-contrast="true"]`) and **Large / X-Large text** (`html[data-font-scale]`). Verify readable borders, contrast, and non-overlapping text.
4. **Transparent Status & Non-Inference**:
   - Filter by status `Awaiting Verification`, `Expired`, `Paused`, `Unavailable`, and check the stale Lucknow CRC entry (`>180 days`) to confirm operational rules are withheld rather than invented.
5. **Privacy, Export, Delete & Offline**:
   - Try saving a note containing `1234 5678 9012` or `Child name is ...`; verify the validation alert blocks saving.
   - Save a clean preparation note, click **Export notes (JSON)**, then **Delete note for this entry** / **Delete all saved notes**.
   - Enter a child age (`4`) and click **Copy shareable filter link**; verify `ageYears` is excluded from the URL.
   - Toggle browser offline mode (DevTools → Network → Offline) and verify the offline banner appears while cached entries and local notes remain accessible.
