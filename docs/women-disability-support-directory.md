# Financial Support Directory for Girls and Women with Disabilities (#3696)

A source-grounded, jurisdiction-aware directory of government financial benefits, education continuation schemes, safety support, livelihood programs, and residential facilities supporting girls and women with disabilities.

- **Routes:** `/women-disability-support` and `/services/women-disability-support`
- **Page & Styles:** `src/pages/WomenDisabilitySupportDirectory.jsx`, `src/pages/WomenDisabilitySupportDirectory.css`
- **Structured Data:** `src/data/womenDisabilitySupportDirectory.js`
- **Domain Rules & Privacy Helpers:** `src/services/womenDisabilitySupportService.js`
- **Browser-Local Notes Storage:** `src/services/womenDisabilitySupportStorage.js`

---

## 1. Data Schema

All scheme and facility records live in `WOMEN_DISABILITY_SUPPORT_RECORDS` (`src/data/womenDisabilitySupportDirectory.js`). UI components never hardcode scheme rules.

### Record Fields

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique lowercase hyphenated slug (`^[a-z0-9-]{1,100}$`). |
| `title` | `string` | Official scheme or facility title. |
| `classification` | `'disability_specific' \| 'general_women_inclusive'` | Strictly separates disability-specific benefits from general women/girl schemes that may include disabled applicants. |
| `recordKind` | `'scheme' \| 'facility'` | Distinguishes financial/aid schemes from residential/crisis facilities and helplines. |
| `supportDomain` | `'education_continuation' \| 'safety' \| 'livelihood' \| 'residential_support' \| 'state_cash_assistance'` | Primary support area. |
| `status` | `'active' \| 'expired' \| 'paused' \| 'unavailable' \| 'awaiting_verification'` | Transparent lifecycle state. |
| `jurisdiction` | `{ level, states, districts, localBody }` | Uses Civic Help Setu's `jurisdictionService.js` structure (`national`, `state`, `district`, or `local`). |
| `issuingAuthority` | `string` | Issuing ministry, department, or statutory board. |
| `officialSourceUrl` | `string` | Verified `https://` official government URL (`safeHttpUrl` checked). |
| `applicationPortalUrl` | `string` | Official portal URL where applications/referrals start. |
| `publicationDate` | `string \| null` | `YYYY-MM-DD` date printed on the source, or `null` if unprinted. |
| `effectiveDate` | `string \| null` | `YYYY-MM-DD` effective date, or `null` if unknown. |
| `lastVerifiedAt` | `string` | `YYYY-MM-DD` date when a maintainer last checked the official source. |
| `ageRange` | `{ min: number \| null, max: number \| null, label: string }` | Documented age bounds (`null` when unstated/awaiting verification). |
| `ageBandIds` | `string[]` | Coarse filter bands (`child_0_17`, `youth_18_29`, `adult_30_59`, `senior_60_plus`). |
| `plainLanguageOverview` | `string` | Plain-language summary without bureaucratic jargon. |
| `translations` | `object` (optional) | Reviewed translations keyed by locale code (`hi`, `bn`, `ta`), e.g. `{ hi: { title, plainLanguageOverview } }`. |
| `rules` | `{ eligibility, ageBand, benefitAmount, applicationChannel }` | Factual rule entries (see below). |
| `duplicateBenefitSafeguard` | `{ stackingStatus, cannotCombineWith, summary, plainLanguage, issuingAuthority, officialSourceUrl, lastVerifiedAt }` | Non-stacking rules and mutually exclusive scheme IDs. |

### Factual Rule Provenance Shape (`rules.*`)

Every factual rule (`eligibility`, `ageBand`, `benefitAmount`, `applicationChannel`) stores:

- `summary`: Official rule summary, or `null` when unavailable/awaiting verification.
- `plainLanguage`: Plain-language explanation.
- `issuingAuthority`: Responsible authority.
- `officialSourceUrl`: Official URL supporting that rule.
- `publicationDate`: `YYYY-MM-DD` or `null`.
- `effectiveDate`: `YYYY-MM-DD` or `null`.
- `jurisdiction`: `{ level, states, districts, localBody }`.
- `lastVerifiedAt`: `YYYY-MM-DD`.
- `status`: `'active' | 'expired' | 'paused' | 'unavailable' | 'awaiting_verification'`.

---

## 2. Source-Verification & Staleness Process

1. **Official sources only:** Verify rules against `.gov.in`, `.nic.in`, `s3waas.gov.in`, or statutory portals (e.g., `depwd.gov.in`, `scholarships.gov.in`, `adip.depwd.gov.in`, `missionshakti.wcd.gov.in`, `nsap.nic.in`, `thenationaltrust.gov.in`, or official State Government portals).
2. **Never invent missing facts:** If a circular prints no publication date or effective date, keep `publicationDate: null` / `effectiveDate: null`. If rupee amounts, deadlines, or local contacts have not been checked against a dated official notice, leave `summary: null` and set `status` to `'unavailable'` or `'awaiting_verification'`.
3. **Never guarantee outcomes:** `evaluateRecordEligibility` always attaches `NON_GUARANTEE_DISCLAIMER` and never claims sanction or approval.
4. **180-day staleness threshold (`STALE_SOURCE_MAX_AGE_DAYS = 180`):**
   - `isSourceStale(lastVerifiedAt, referenceDate)` flags any record verified more than 180 days ago.
   - `getEffectiveRecordState()` marks stale active records with `canShowVerifiedDetails: false` and displays a **"Needs re-verification"** banner while concealing/cautioning un-rechecked benefit figures.
   - To refresh a stale record, inspect the live official portal/circular, update the affected `rules.*` fields, and update `lastVerifiedAt` to today's ISO date (`YYYY-MM-DD`).

---

## 3. How Maintainers Add Another State or Union Territory

1. **Check the canonical state name:** Pick the exact string from `INDIAN_STATES_AND_UTS` in `src/data/jurisdictions.js` (e.g., `'Odisha'`, `'Kerala'`, `'Delhi'`).
2. **Verify an official state source:** Locate the State Differently Abled / Social Welfare / WCD portal or Government Order (GO/GR) URL (`https://...gov.in`).
3. **Add a structured record in `src/data/womenDisabilitySupportDirectory.js`:**
   - Use `jurisdiction: stateJurisdiction('<State Name>')`.
   - Choose `classification: 'disability_specific'` or `'general_women_inclusive'`.
   - Set `status` accurately (`'active'` only if every stated eligibility/amount/channel rule is verified against a current source; otherwise `'awaiting_verification'`, `'paused'`, `'unavailable'`, or `'expired'`).
   - Populate `duplicateBenefitSafeguard.cannotCombineWith` (for example, `'nsap-igndps-disability-pension'` if the state pension integrates or bars central NSAP IGNDPS).
4. **Run provenance and filter validation tests:**
   ```bash
   npx vitest run src/services/womenDisabilitySupportService.test.js src/pages/WomenDisabilitySupportDirectory.test.jsx
   ```
   `validateRecordProvenance(record)` runs automatically across every entry in `WOMEN_DISABILITY_SUPPORT_RECORDS` and fails if any rule is missing an authority, valid URL, valid jurisdiction, status, or `lastVerifiedAt` date.

---

## 4. Privacy Boundaries & Local Notes

- **Minimum data collection:** No Aadhaar, UDID number, PAN, phone number, email address, name, or bank/IFSC details are requested or stored.
- **URL & analytics isolation:** `buildSafeSupportShareUrl` allowlists only coarse non-PII filters (`track`, `domain`, `kind`, `state`, `ageBand`, `status`, and non-PII `q`). Exact optional age checks, private notes, and any PII-like search text are excluded and never placed in URLs or analytics.
- **Browser-local notes (`womenDisabilitySupportStorage.js`):** Stored solely in `localStorage` under `civic_women_disability_support_notes_v1`, with PII validation before saving, per-entry delete, delete-all, and JSON export controls.

---

## 5. Manual & Automated Testing

### Automated Tests

```bash
npx vitest run \
  src/services/womenDisabilitySupportService.test.js \
  src/services/womenDisabilitySupportStorage.test.js \
  src/pages/WomenDisabilitySupportDirectory.test.jsx \
  src/utils/translationCoverage.test.js \
  src/pages/Services.test.jsx \
  src/components/Navbar.test.jsx
```

### Manual Verification Steps

1. **Desktop & mobile responsive layout:** Visit `/women-disability-support` at 1280px and 375px viewports; verify filters stack cleanly and buttons meet 44px minimum touch height with zero horizontal overflow.
2. **Keyboard-only navigation & screen reader checks:**
   - Tab through skip links (`Jump to filters`, `Disability-specific benefits`, `General women schemes`, `Duplicate-benefit checker`), track buttons, filter controls, cards, and private notes toggles.
   - Confirm visible focus rings (`:focus-visible`), `aria-pressed` states, `role="alert"` on invalid age (`150`) or PII input (`9876543210`), and `role="status"` / `aria-live="polite"` announcements.
3. **High contrast & scalable text:** Toggle high contrast and 200% / extra-large text size from Civic Help Setu's Accessibility Toolbar and confirm badges, provenance tables, and URLs wrap cleanly without clipping.
4. **Track separation & duplicate-benefit safeguard:** Select `AICTE Saksham` and `AICTE Pragati` using *"Compare for duplicate-benefit check"* and confirm the Duplicate-Benefit Safeguard panel warns about non-stacking.
5. **Language fallback:** Switch to Hindi (`hi`), Bengali (`bn`), or Tamil (`ta`) in the language switcher and confirm the language fallback banner and untranslated-scheme English fallback label appear cleanly.
6. **Offline & privacy checks:** Toggle browser offline mode to confirm the cached directory and local notes remain available; save a note, export JSON, copy a safe share link (confirming notes/exact age are excluded), and delete all saved notes.
