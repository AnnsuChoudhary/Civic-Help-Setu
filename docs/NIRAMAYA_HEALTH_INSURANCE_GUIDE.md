# National Trust Niramaya Health Insurance Enrolment & Claims Guide (#3702)

A source-grounded, jurisdiction-aware guide to **Niramaya Health Insurance** under **The National Trust Act, 1999** (Autism Spectrum Disorder, Cerebral Palsy, Intellectual Disability, and Multiple Disabilities).

- **Routes:** `/niramaya-guide` and `/services/niramaya-guide`
- **Page & Styles:** `src/pages/NiramayaHealthInsuranceGuide.jsx`, `src/pages/NiramayaHealthInsuranceGuide.css`
- **Structured Data:** `src/data/niramayaGuideData.js`
- **Domain Rules & Privacy Helpers:** `src/services/niramayaGuideService.js`
- **Browser-Local Progress & Notes Storage:** `src/services/niramayaGuideStorage.js`

---

## 1. Data Schema

All scheme rules, coverage sub-limits, claim checklist items, and TPA/State facilitation records live in `src/data/niramayaGuideData.js` rather than being hardcoded into UI components.

### Scheme Rule Fields (`NIRAMAYA_SCHEME_RULES`)

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique lowercase hyphenated slug. |
| `category` | `string` | Topic (`eligibility`, `enrolment`, `premium`, `coverage`, `exclusions`, `tpa_process`, `renewal`, `policy_year_changes`). |
| `title` | `string` | Plain-language rule heading. |
| `summary` | `string` | Official rule summary. |
| `plainLanguage` | `string` | Jargon-free citizen explanation. |
| `status` | `'active' \| 'expired' \| 'paused' \| 'unavailable' \| 'awaiting_verification'` | Transparent lifecycle state. |
| `issuingAuthority` | `string` | Issuing statutory body / TPA / department. |
| `officialSourceUrl` | `string` | Verified `https://` official URL (`safeHttpUrl` checked). |
| `publicationDate` | `string \| null` | `YYYY-MM-DD` date printed on the source, or `null` if unprinted. |
| `effectiveDate` | `string \| null` | `YYYY-MM-DD` effective date, or `null` if unknown. |
| `jurisdiction` | `{ level, states, districts, localBody }` | Uses Civic Help Setu's `jurisdictionService.js` structure. |
| `lastVerifiedAt` | `string` | `YYYY-MM-DD` date when a maintainer last checked the official source. |
| `policyYearFlag` | `{ isPolicyYearSensitive: boolean, policyYearNote: string }` | Flags rules that change across policy years (e.g. TPA partner, fee circulars, sub-limits, UDID consent). |
| `translations` | `object` (optional) | Reviewed translations keyed by locale (`hi`, `bn`, `ta`). |

---

## 2. Source-Verification & Policy-Year Staleness Process

1. **Official sources only:** Verify rules against `thenationaltrust.gov.in`, `swavlambancard.gov.in`, `depwd.gov.in`, or official TPA notices linked from `thenationaltrust.gov.in`.
2. **Never invent or guarantee:** Do not invent state co-contributions, deadlines, or local contacts, and never promise reimbursement. `evaluateNiramayaEligibility` always attaches `NON_GUARANTEE_DISCLAIMER`.
3. **180-day staleness threshold (`STALE_SOURCE_MAX_AGE_DAYS = 180`):**
   - `isSourceStale(lastVerifiedAt, referenceDate)` flags records older than 180 days.
   - `getEffectiveRuleState()` marks stale active records as `awaiting_reverification` with `canShowVerifiedDetails: false` and displays a re-verification warning.
4. **Annual policy-year refresh:** At each policy-year transition, check `thenationaltrust.gov.in` for:
   - Appointed insurance company and TPA partner (currently The Oriental Insurance Company Ltd. & Medi Assist Insurance TPA Pvt. Ltd.)
   - Annual BPL/APL premium contribution (currently ₹250 / ₹500)
   - Coverage sub-limit chart (including alternative medicine & transportation caps)
   - UDID data-sharing consent and renewal window notices

---

## 3. How Maintainers Add Another State or Union Territory

1. **Use canonical state names:** Pick the exact name from `INDIAN_STATES_AND_UTS` in `src/data/jurisdictions.js`.
2. **Verify an official source:** Confirm the State/UT Social Welfare / Differently Abled Department portal or National Trust Registered Organisation (RO) / Local Level Committee (LLC) directory.
3. **Add a record to `NIRAMAYA_SUPPORT_RECORDS` in `src/data/niramayaGuideData.js`:**
   - Set `jurisdiction: stateJurisdiction('<State Name>')`.
   - Set `status: 'active'` only if verified against a current dated official notice; otherwise set `status: 'awaiting_verification'`.
   - Provide `issuingAuthority`, `officialSourceUrl`, `portalUrl`, `publicationDate` (or `null`), `effectiveDate` (or `null`), and `lastVerifiedAt`.
4. **Run provenance tests:**
   ```bash
   npx vitest run src/services/niramayaGuideService.test.js
   ```
   `validateRuleProvenance()` automatically checks every entry in `NIRAMAYA_SCHEME_RULES` and `NIRAMAYA_SUPPORT_RECORDS`.

---

## 4. Privacy Boundaries & Local Notes

- **Minimum data collection:** No Aadhaar, UDID number, PAN, phone number, email, or bank/IFSC details are requested or stored.
- **Share URL & analytics isolation:** `buildSafeNiramayaShareUrl()` allowlists only `category`, `state`, `status`, and non-PII `q`. Optional `incomeTier`, `note`, checklist state, and PII-like search text are excluded.
- **Browser-local storage (`niramayaGuideStorage.js`):** Stored solely in `localStorage` under `civic_niramaya_guide_notes_v1`, with PII rejection before saving, JSON export, and delete-all controls.

---

## 5. Automated & Manual Verification

### Automated Tests

```bash
npx vitest run \
  src/services/niramayaGuideService.test.js \
  src/services/niramayaGuideStorage.test.js \
  src/pages/NiramayaHealthInsuranceGuide.test.jsx \
  src/utils/translationCoverage.test.js \
  src/pages/Services.test.jsx \
  src/components/Navbar.test.jsx
```

### Manual Test Steps

1. **Responsive & Touch Targets:** Open `/niramaya-guide` at 1280px and 375px; confirm zero horizontal overflow and ≥44px touch targets.
2. **Keyboard & Screen Reader:** Tab through skip links, eligibility form, rule filters, claim checklist checkboxes, and local notes; confirm visible `:focus-visible` outlines, `role="alert"` on invalid submits or PII entry, and `role="status"` announcements.
3. **Language Fallback:** Switch to `hi`, `bn`, or `ta` and confirm the fallback banner and English fallback notices render cleanly.
4. **Offline & Privacy:** Toggle offline mode to confirm the guide, checklist, and local notes remain usable; test JSON export, safe share URL generation, and deleting all local notes.
