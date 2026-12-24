# Early Intervention Centre & Disability Support Referral Directory (#3700, #3720)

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
| `publicationOrEffectiveDate` | `string (YYYY or YYYY-MM-DD) \| null` | Yes | Publication or effective date of the circular/scheme; `null` if unpublished. |
| `lastVerifiedDate` | `string (YYYY-MM-DD) \| null` | Yes | Date a maintainer last checked the official source; `null` when awaiting verification. |
| `expiresAt` | `string (YYYY-MM-DD) \| null` | Yes | Optional end date for time-bound camps/windows. |
| `status` | `'active' \| 'expired' \| 'paused' \| 'unavailable' \| 'awaiting_verification'` | Yes | Explicit verification/availability status. |
| `ageRange` | `{ minMonths, maxMonths, label } \| null` | Yes | Published age band in months; `null` if unavailable. |
| `serviceCategories` | `string[]` | Yes | Keys from `SERVICE_CATEGORIES`. |
| `referralRoute` | `{ type, summary, plainLanguageSummary }` | Yes | Key from `REFERRAL_ROUTE_TYPES` and plain-language explanation (`null` if unavailable). |
| `appointmentRequirement` | `{ policy, detail }` | Yes | Key from `APPOINTMENT_POLICIES` and details (`null` if unavailable). |
| `eligibilitySummary` | `string \| null` | Yes | Published eligibility summary; `null` if unverified/unavailable. |
| `plainLanguageExplanation` | `string` | Optional | Everyday-language explanation without diagnostic claims. |
| `contactInfo` | `{ helpline: string \| null, officialAddressNote: string }` | Optional | Unpublished phone helplines stay `null` — never invented. |
| `exclusionsOrCaveats` | `string` | Yes | Scope caveats and re-check guidance. |

---

## 2. Source-Verification Process

The directory maintainer checked these sources on 2026-12-23.

- [NHM RBSK 2.0, section 4.2](https://nhm.gov.in/images/pdf/programmes/RBSK/RBSK%202.0_Operational_Guidelines_2026_English.pdf#page=44) describes national referral routes and care from birth to 18. Record only the known publication year.
- [Kerala NHM district roster](https://arogyakeralam.gov.in/wp-content/uploads/2020/03/DEIC.pdf) lists 14 locations. The roster is undated. The upload path cannot establish a publication date. Each district row uses `frameworkId` for the separate national age citation. Missing or stale framework data suppresses the age comparison. Local booking and service availability require confirmation.
- [DEPwD cross-disability centres](https://depwd.gov.in/en/cross-disability-early-intervention-centres/) lists participating institutes. Early childhood is contextual guidance. Keep the age limit null without an explicit intake rule.
- Check the linked UDID, ADIP, National Trust and Samagra Shiksha references separately from clinical referrals. Delhi district data remains pending. A missing listing says nothing about availability.

Review every source before advancing the shared check date. Override individual check dates on partial reviews. Recheck on change or within 180 days. Hide operational details for stale, paused, expired, unavailable and unverified records. Keep synthetic status examples in tests. Only whole ages 0–18 are accepted. Missing age rules stay visible for follow-up.

## 3. Child privacy

Free text, age, private notes and checklist answers stay outside shared URLs. Only known stream, state, district, category and status values may be shared. Pattern checks cannot catch every identifier. Use non-identifying reminders only. Browser storage is unencrypted and persists until deleted. Anyone using the profile may see notes. Export opens a private JSON preview. Deleting notes cannot remove copies made elsewhere.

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
   - Verify no horizontal overflow and ≥ 44px touch targets at 360, 768 and 1280 pixels. Repeat on mobile with 200% text. Select Kerala and Kollam, then confirm the Victoria Hospital entry cites both the roster and the national framework.
2. **Keyboard & Screen Reader Flow**:
   - Tab through Language selector, Stream tabs (`aria-pressed`), State/District/Category/Referral/Appointment/Status selects, Age input, Search, Reset, Share link, Caregiver Notes controls, and Correction Draft form.
   - Confirm visible `:focus-visible` outlines, live result counts (`role="status"`), and inline error announcements (`role="alert"`).
3. **High Contrast & Scalable Text**:
   - Open the Accessibility Toolbar (`AccessibilityToolbar`), enable **High Contrast** (`html[data-high-contrast="true"]`) and **Large / X-Large text** (`html[data-font-scale]`). Verify readable borders, contrast, and non-overlapping text.
4. **Transparent Status & Non-Inference**:
   - Filter by status `Awaiting Verification`, `Expired`, `Paused`, `Unavailable`, and use an injected test date more than 180 days after verification to confirm operational rules are withheld rather than invented.
5. **Privacy, Export, Delete & Offline**:
   - Try saving a note containing `1234 5678 9012` or `Child name is ...`; verify the validation alert blocks saving.
   - Save a clean preparation note, click **Export notes (JSON)**, then **Delete note for this entry** / **Delete all saved notes**.
   - Enter a child age (`4`) and click **Copy shareable filter link**; verify `ageYears` is excluded from the URL.
   - Toggle browser offline mode (DevTools → Network → Offline) and verify the offline banner appears while cached entries and local notes remain accessible.
