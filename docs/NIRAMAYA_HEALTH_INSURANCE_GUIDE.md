# National Trust Niramaya Health Insurance Enrolment & Claims Guide (#3702, #3722)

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
| `translations` | `object` (optional) | Translations keyed by locale (`hi`, `bn`, `ta`). |

---

## 2. Source checks and policy years

The guide uses a bundled snapshot checked on 2026-12-23. Active means a usable reference. It cannot establish coverage on a specific card. Leave unknown publication and effective dates null. Never derive them from a PDF filename.

- Check [scheme categories](https://thenationaltrust.in/content/innerpage/schemes.php) and [beneficiary terms](https://cdnbbsr.s3waas.gov.in/s3300891a62162b960cf02ce3827bb363c/uploads/2025/12/202512191727137408.pdf). Review page 2 for the under-seven exception, pages 3–4 for claim timing and exclusions, and pages 6–9 for evidence and limits.
- Compare the [enrolment](https://thenationaltrust.in/auth/beneficiary_ind.php) and [renewal](https://thenationaltrust.in/auth/renew_gen.php) notices with the [Trust contact directory](https://thenationaltrust.in/content/innerpage/office-address-and-location-map.php). Both notices reference older cycles. Current nationwide fees, renewal dates and a live empanelled list remain unverified.
- Keep [Kerala assistance](https://sjd.kerala.gov.in/scheme-info.php?scheme_id=NjY%3D) scoped to Kerala. Other states show national routes only. Previous unverified state placeholders and mailing addresses were removed.
- Guide maintainers should check every source before changing the shared verification date, at each new policy year and within 180 days. Use individual dates for partial updates. Missing, future or older checks suppress time-sensitive details. Keep expired notices separate from active references.

## 3. Adding jurisdictions

Use an exact state name from `INDIAN_STATES_AND_UTS`. Add an entry to `NIRAMAYA_SUPPORT_RECORDS` with a unique ID, `stateJurisdiction(name)`, issuing department and dated source metadata. Review the host before extending the allowlist in `validateRuleProvenance`. Verify inclusion for that state and exclusion elsewhere. Category, chart and checklist rows use `sourceId` to identify their parent rule or support record. Preserve checklist IDs across edits only when the same evidence is needed.

## 4. Privacy

Eligibility answers stay in component memory. Sharing permits only known topics, states and statuses. Searches, income and disability details are excluded. Checklist changes save separately from unsaved text. Notes and stages save on explicit request in unencrypted browser storage under `civic_niramaya_guide_notes_v1`. Anyone with browser profile access may see them until deleted. Pattern checks cannot catch all personal data. Export contains saved progress only. Browser deletion cannot remove downloaded copies.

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
