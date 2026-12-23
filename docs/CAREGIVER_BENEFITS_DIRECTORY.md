# State-Wise Caregiver and Personal Assistance Benefit Directory (#3693, #3713)

## Overview
This feature helps persons with high support needs, family caregivers, and social workers inspect and compare whether Indian States and Union Territories provide a dedicated caregiver allowance, attendant support, personal assistance, or related financial help—strictly grounded in official government orders without assuming a universal national cash allowance.

- **Data:** `src/data/caregiverBenefitsDirectoryData.js`
- **Engine & Local Privacy Storage:** `src/services/caregiverBenefitsDirectoryService.js`
- **Storage Guard Integration:** `src/services/sensitiveStorageGuardService.js` (`civicbridge_caregiver_benefit_notes_v1`)
- **UI & Styles:** `src/pages/CaregiverBenefitsDirectory.jsx`, `src/pages/CaregiverBenefitsDirectory.css`
- **Routes:** `/caregiver-benefits`, `/services/caregiver-benefits`, `/caregiver-allowance-directory` (registered in `src/utils/diagnostics.js`)
- **Tests:**
  - `npx vitest run src/services/caregiverBenefitsDirectoryService.test.js`
  - `npx vitest run src/pages/CaregiverBenefitsDirectory.test.jsx`

---

## 1. Data Schema & Per-Rule Provenance

Each record in `CAREGIVER_BENEFITS_RECORDS` follows a jurisdiction-aware schema supporting multiple verified schemes per State/UT (e.g. Tamil Nadu's Personal Assistance Allowance and Maintenance Allowance):

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Unique slug, e.g. `kl-aswasakiranam`, `tn-personal-assistance-high-support`, or `up-unverified`. |
| `jurisdictionCode` | `string` | ISO 3166-2:IN 2-letter State/UT code (e.g. `DL`, `KL`, `GA`, `MN`, `TN`, `KA`, `HR`, `MH`) or `IN-CENTRAL`. |
| `jurisdictionName` | `string` | Official State/UT or central reference name. |
| `jurisdictionType` | `'state' \| 'ut' \| 'central_reference'` | Jurisdiction category. |
| `schemeName` | `string` | Official scheme/order title or transparent placeholder for unverified jurisdictions. |
| `supportCategory` | `string` | One of `caregiver_allowance`, `high_support_grant`, `maintenance_allowance`, `statutory_respite`, `none_dedicated_verified`, `unverified`. |
| `status` | `string` | One of `active`, `expired`, `paused`, `unavailable`, `awaiting_verification`. |
| `issuingAuthority` | `string` | Notified State/UT/Central department or mission. |
| `officialSourceUrl` | `string` | `https://` URL on an official domain (`.gov.in`, `.nic.in`, or `myscheme.gov.in`). |
| `portalUrl` | `string` | Application or department portal URL (if separate). |
| `publicationDate` | `string \| null` | `YYYY-MM-DD` order/circular date, or `null` when not printed on the checked page. |
| `publicationBasis` | `string` | Explicit explanation when `publicationDate` is `null`. |
| `effectiveDate` | `string \| null` | `YYYY-MM-DD` effective date when printed. |
| `lastVerifiedDate` | `string \| null` | `YYYY-MM-DD` date the official source was last checked. |
| `rules` | `object` | Structured per-rule map (`targetGroup`, `assessmentRequirement`, `incomeRules`, `benefitForm`, `applicationAuthority`, `renewalRoute`, `appealRoute`), where each rule stores `summary`, `plainLanguage`, `issuingAuthority`, `officialSourceUrl`, `publicationDate`, `publicationBasis`, `effectiveDate`, `jurisdictionCode`, `jurisdictionName`, `lastVerifiedDate`, and `status`. |
| `plainLanguageSummary` | `string` | Plain-language explanation without eligibility guarantees. |

Any State/UT out of the 28 States + 8 UTs that is not in `RESEARCHED_STATE_BENEFIT_RECORDS` is automatically materialized by `buildFullJurisdictionDataset()` with `status: 'awaiting_verification'` and `null` rule fields so missing coverage is never hidden or guessed. `getDirectoryCoverageSummary()` deduplicates across the 36 States/UTs even when a State has multiple verified schemes.

---

## 2. Source-Verification & Staleness Process

1. **Official Hosts Only:** `evaluateBenefitRecord()` validates `officialSourceUrl` on both the scheme record and every rule in `record.rules` via `checkSourceUrl()` (`https://` on `.gov.in`, `.nic.in`, or documented `myscheme.gov.in`; shorteners, HTTP, and IP links are rejected).
2. **Freshness Window (`MAX_VERIFICATION_AGE_DAYS = 90`) & Future-Date Guard:** Active or unavailable records (and individual rules) verified more than 90 days before the current IST date are flagged `isStale: true`, demoted to `awaiting_verification`, and have unverified rule fields withheld (`rulesVisible: false`). Future `lastVerifiedDate` or `publicationDate` values are likewise downgraded to `awaiting_verification`.
3. **No Invented Facts:** When a field (such as a Gazette publication date, renewal interval, or dedicated Government Order like Karnataka's Carer's Allowance GO text) is absent from the directly checked `.gov.in`/`.nic.in` page, store `null` and keep `status: 'awaiting_verification'` or explain in `publicationBasis` / `evidenceNote`. Never infer eligibility, amounts, deadlines, or guaranteed approval.

---

## 3. Privacy Boundaries & Existing Integrations

- **Minimum Data:** Filters and the indicative preparedness check accept only coarse selections (`jurisdictionCode`, yes/no/unsure flags, income band).
- **PII Blocking & Central Storage Guard:** `hasForbiddenPersonalData()` rejects Aadhaar-like 12-digit numbers, PANs, Indian phone numbers, email addresses, OTP/password tokens, and 9–18 digit bank numbers in directory search, share links, preparedness checks, and private notes. All local storage writes pass through `inspectStorageWrite()` with `civicbridge_caregiver_benefit_notes_v1` registered in `STORAGE_INVENTORY_ALLOWLIST`.
- **Separation of Private Notes:** Caregiver checklist notes are stored solely in browser `localStorage` (`civicbridge_caregiver_benefit_notes_v1`). `buildShareableDirectoryPath()` and `buildSafeAnalyticsEvent()` strictly omit private notes and free-text PII. Users can export (`exportPrivateNotes`) or delete (`deletePrivateNote`, `deleteAllPrivateNotes`) their data at any time.
- **Reused Civic Help Setu Workflows:** Links directly to `/caregiver-checklist`, `/samarth-navigator`, `/niramaya-guide`, `/women-disability-support`, `/disability-grievance-navigator`, and `/disability-tax-deduction` instead of creating parallel workflows.

---

## 4. How Maintainers Add or Update a State/UT

1. Open the State/UT Social Welfare / Empowerment of Persons with Disabilities department portal (`.gov.in` / `.nic.in`) or `myscheme.gov.in` and verify the current official order.
2. Add or update the State/UT object in `RESEARCHED_STATE_BENEFIT_RECORDS` inside `src/data/caregiverBenefitsDirectoryData.js` using `buildSchemeRecord({...})`, populating:
   - `jurisdictionCode` (matching `INDIA_STATES_AND_UTS`), `jurisdictionName`, `jurisdictionType`
   - `status` (`active`, `expired`, `paused`, `unavailable`, or `awaiting_verification`)
   - `issuingAuthority`, `officialSourceUrl`, `publicationDate` (or `null` + `publicationBasis`), `effectiveDate`, and `lastVerifiedDate` (`YYYY-MM-DD`)
   - Exact rule fields (`targetGroup`, `assessmentRequirement`, `incomeRules`, `benefitForm`, `applicationAuthority`, `renewalRoute`, `appealRoute`) or `null` for any item not stated, plus `ruleOverrides` if a specific rule has a separate circular/date/authority.
3. Run model and test verification:
   ```bash
   npx vitest run src/services/caregiverBenefitsDirectoryService.test.js src/pages/CaregiverBenefitsDirectory.test.jsx
   ```

---

## 5. Manual Test Steps

1. **Navigation & Layout (Desktop + Mobile):** Open `/caregiver-benefits` from the Navbar drawer or `/services` quick actions. Resize to `360px` mobile width and confirm zero horizontal page overflow and readable `>= 1rem` text.
2. **Scalable Text & High Contrast:** Toggle Font Size (`large` / `xlarge` = 135%) and High Contrast (`html[data-high-contrast="true"]`) in the accessibility toolbar; confirm no clipped labels, readable borders/badges, and clear yellow-on-black contrast.
3. **Keyboard & Screen Reader Flow:** Use the skip links (`Skip to filters`, `Skip to state comparison`, etc.), Tab through filter inputs, Plain Language toggle, Reset Filters, Copy Shareable Filter Link, comparison table (`tabIndex={0}`), card `Add to Compare` and `Read Aloud` buttons (`aria-pressed`), preparedness selects, and private notes form controls; verify visible focus rings and `role="status"` / `role="alert"` announcements.
4. **Comparison & Unverified States:** Toggle `UP` or `KA` alongside `DL`, `KL`, and `TN`; confirm the comparison table shows `Not Found / Awaiting Verification` and `Unavailable / Awaiting verification` rather than guessed rules.
5. **Offline & Error Recovery:** Toggle browser DevTools Network -> Offline and verify the offline banner displays while local directory browsing and local private notes continue working.
6. **Multilingual Fallback:** Switch language to Hindi (`hi`) to view translated UI headers alongside the English service-content notice, then switch to Tamil (`ta`) or Bengali (`bn`) to verify graceful English fallback with the `UntranslatedBadge` notice.
7. **Privacy & Export/Delete:** Enter a phone or Aadhaar-like number into Search or Private Notes and verify the rejection alert. Save a non-PII note, click `Copy Shareable Filter Link` (verify the note is absent), click `Export Private Notes (JSON)`, then click `Delete State Note` / `Delete All Notes` and verify `localStorage` is cleared.
