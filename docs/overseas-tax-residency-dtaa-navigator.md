# Overseas Indian Tax Residency and Double Taxation Resource Navigator (#3948)

An accessible, privacy-first country-pair resource navigator helping Indians working or living abroad locate authoritative Indian central, state, destination-country, and private-policy documentation on tax residency and double-taxation (DTAA / Foreign Tax Credit) questions—without calculating tax liability, declaring residency status, or claiming to file returns.

## Routes & Files

- **Routes**: `/overseas-tax-residency`, `/dtaa-navigator`, `/services/overseas-tax-residency` (registered in `src/App.jsx` and `src/utils/diagnostics.js`)
- **Models, Sources & Fixtures**: `src/data/overseasTaxResidencyData.js`
- **Routing, Freshness, Validation & Export Service**: `src/services/overseasTaxResidencyService.js`
- **Consent-Gated Local Storage**: `src/services/overseasTaxResidencyStorage.js` (allowlisted as `chs_overseas_tax_residency_v1` in `src/services/sensitiveStorageGuardService.js`)
- **Workspace Page & Print/Responsive CSS**: `src/pages/OverseasTaxResidencyPage.jsx`, `src/pages/OverseasTaxResidencyPage.css`
- **Tests**:
  - Unit tests: `src/services/overseasTaxResidencyService.test.js`
  - Integration tests: `src/services/overseasTaxResidencyStorage.test.js`
  - E2E / Accessibility / UI tests: `src/pages/OverseasTaxResidencyPage.test.jsx`

## Four-Layer Rule Separation

1. **`INDIAN_CENTRAL_RULES`**: CBDT / Income Tax Act statutory residency concepts (Section 6), DTAA & unilateral relief (Sections 90/90A/91), electronic Form 10F, Rule 128 Form 67 Foreign Tax Credit, and MEA CPV Apostille procedures.
2. **`INDIAN_STATE_PROCEDURES`**: Ancillary state registration and revenue procedures (`MH`, `KA`, `DL`, `TN`, plus `XX_STATE` fallback) for property deeds, stamp duty records, and state pre-authentication. Explicitly clarifies that Income Tax and DTAAs are strictly Union subjects.
3. **`DESTINATION_COUNTRY_LAW`**: Destination tax authority tests, Tax Residency Certificate (TRC / COR) workflows, and treaty context for curated corridors (`IN-US` IRS, `IN-GB` HMRC, `IN-AE` UAE FTA/MoF, `IN-SG` IRAS, plus `IN-DE` stale-source fixture, `IN-CA` conflicting-source fixture, and `IN-XX` unsupported jurisdiction fallback).
4. **`PRIVATE_PROVIDER_POLICIES`**: Commercial AD-I bank Form 15CA/15CB intake checklists, employer global-mobility/equalisation policies, and commercial filing intermediaries—explicitly labelled non-statutory so private policies never masquerade as sovereign law.

## Pathway Separation & Non-Determination Guardrails

- **Authentication Pathways** vs **Filing / Documentation Requirements** vs **Professional Advice Escalation** are separated on every rule card and summary block.
- **No Tax Liability or Residency Verdicts**: `routeTaxResidencyNavigator()` enforces `liabilityCalculation: null`, `residencyConclusion: null`, `eligibilityGuarantee: false`, and `claimsToFileReturns: false`. Residency-day prompts only surface which statutory questions and exceptions to verify.
- **Uncertain Rules Flagged, Never Inferred**: Edge day bands, transitional `FY 2026-27` checks, tie-breaker Article 4 questions, Section 6(1A) interactions (`IN-AE`), and unsupported countries (`IN-XX`) emit explicit uncertainty flags and escalation prompts.

## Source Governance, Freshness & Update Ownership

- Every source in `SOURCE_REGISTRY` records `issuingAuthority`, `effectiveDate`, `lastVerifiedAt`, `canonicalUrl`, `linkHealth`, `impactLevel`, `reviewerStatus`, `reviewerNotes[]`, and append-only `versionHistory[]`.
- `evaluateSourceFreshness()` enforces a `60`-day staleness window for `HIGH`-impact rules (`90` days default) and marks stale, broken-link, conflicting (`IN-CA`), or pending-review (`IN-DE`) records `suppressed: true`, withholding operational reliance and directing users to the canonical `https://` official portal.
- **Update Ownership**: Maintainers or designated `tax_reviewer` / `policy_moderator` reviewers append notes and re-verify records via `OverseasTaxReviewStore` after checking `incometax.gov.in`, `incometaxindia.gov.in`, and destination tax authority portals following each Union Budget / Finance Act or treaty protocol update.

## Privacy Behaviour & Limitations

- **Zero Credentials & No Identity Scans**: Local validators (`validateNoCredentialsOrSensitiveData`) reject passwords, OTPs/EVCs, PINs, PAN, Aadhaar, SSN/ITIN, passport/visa numbers, phone numbers, emails, bank IFSCs, JWTs, and base64 document scans across forms, timelines, notes, exports, and storage writes.
- **Secure Defaults & Retention**: Local saving defaults to `NOT_GRANTED`; sharing defaults to `shareOptIn: false`. Enabled storage enforces `7`/`30`/`90`-day bounded retention, auto-expiry on read, TTL-bounded revocable share grants, and immediate full purge via `purgeCitizenStorageOnConsentWithdrawal()`.
- **Public URLs & Analytics**: `sanitizePublicUrlParams()` and `buildSafeAuditMetadata()` allowlist non-PII UI routing parameters only (`pair`, `state`, `cat`, `fy`, `lowBw`, `plain`, `tab`).
- **Known Limitations**: Does not compute taxes, evaluate individual visa/state-level sub-national foreign tax laws (e.g., individual US states), or guarantee treaty acceptance.

## Verification Commands

```bash
npx vitest run src/services/overseasTaxResidencyService.test.js src/services/overseasTaxResidencyStorage.test.js src/pages/OverseasTaxResidencyPage.test.jsx
npx eslint src/data/overseasTaxResidencyData.js src/services/overseasTaxResidencyService.js src/services/overseasTaxResidencyStorage.js src/pages/OverseasTaxResidencyPage.jsx src/services/overseasTaxResidencyService.test.js src/services/overseasTaxResidencyStorage.test.js src/pages/OverseasTaxResidencyPage.test.jsx src/App.jsx src/utils/diagnostics.js src/services/sensitiveStorageGuardService.js
npm run lint:security
npm run contracts:check
npm run build
```
