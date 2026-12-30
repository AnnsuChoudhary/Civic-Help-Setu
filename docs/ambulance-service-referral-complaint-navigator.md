# Ambulance Service Access, Referral Transfer & Complaint Navigator (`#6933`)

## Overview & Non-Affiliation Scope
- **Auto-discovered route:** `/learn/ambulance-service-referral-complaint-navigator`
  - Registry file: [`src/learn/routes/ambulance-service-referral-complaint-navigator.js`](../src/learn/routes/ambulance-service-referral-complaint-navigator.js) (auto-discovered by `src/learn/LearnRoutes.jsx`, leaving `src/App.jsx` and all other existing files untouched).
- **Independent informational platform:** Civic Help Setu is an informational and navigation aid only. It does **not** dispatch ambulances, confirm vehicle or bed availability, submit or resolve official complaints, provide legal determinations, or guarantee outcomes.
- **Emergency safety notice:** Active life-threatening emergencies must call `112` (ERSS) or `108` / `102` (where active in the state) immediately or go straight to the nearest emergency department without waiting on this guide.

## Architecture & Data Flow
All feature modules live under [`src/features/ambulanceServiceAccessNavigator/`](../src/features/ambulanceServiceAccessNavigator/):

```text
User Input (browser only)
  -> schema.js (strict validation, real ISO calendar dates, allowed enums)
  -> engine.js (pure deterministic routing, freshness evaluation, status/draft/export helpers)
  -> privacy.js (reuses dataMinimization.js + safeContent.js + ambulance/health/vehicle redaction)
  -> storage.js (localStorage key: chs_ambulance_access_navigator_v1, in-memory fallback)
  -> AmbulanceServiceAccessNavigator.jsx & NavigatorPanels.jsx (React escaped text only)
  -> NO outbound network calls, NO backend submission, NO analytics containing PII
```

### Module Inventory
| File | Purpose |
|------|---------|
| `schema.js` | Constants (`RULE_VERSION = 2026.12.1`, `AGING_THRESHOLD_DAYS = 90`, `STALE_THRESHOLD_DAYS = 180`), strict calendar ISO date validation, and validators for sources, route input, follow-up entries, and correction reports. |
| `privacy.js` | Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`; adds redaction for OTPs, 14-digit ABHA IDs, dispatch/trip/call/referral/MLC/UHID/MRN/claim/grievance IDs, vehicle registration numbers, IFSC, UPI, bank accounts, door/bed numbers, and labeled patient/caller/diagnosis/address fields. Enforces HTTPS-only URLs, strips query/fragment on share/display, and escapes CSV formula injection. |
| `catalog.js` | Official HTTPS references (`dataKind: 'official_reference'`), 12 state/UT profiles + generic India fallback covering central/state/district/local-body variations, service tiers, issue types, local contexts, status explanations, document checklist, escalation ladder, glossary, and clearly labeled `illustrative_edge_case` records. |
| `engine.js` | Pure logic for source freshness (`fresh`, `aging`, `stale`, `future_dated`, `unverified`, `conflicting`, `unavailable`, `superseded`), multi-level routing, checklist progress, privacy-safe draft builder, filterable source directory, JSON/CSV exports, and correction-report Markdown generator. |
| `storage.js` | Offline-first `localStorage` persistence with automatic pre-save redaction, 50-record cap, and safe in-memory fallback when browser storage is blocked. |
| `translations.js` | Bilingual UI copy (`en`, `hi`). |
| `NavigatorPanels.jsx` | Accessible panels for source provenance cards, status stages, document checklist & draft builder, local follow-up log, escalation ladder, filterable sources directory, correction reporter, and glossary. |
| `AmbulanceServiceAccessNavigator.jsx` | Responsive main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`), keyboard-navigable ARIA tablist (`ArrowLeft`/`ArrowRight`/`Home`/`End`), offline detection banner, and one-click local data clearing. |
| `workspace.css` | Mobile-first stylesheet with `:focus-visible`, 44px minimum touch targets, non-color-only badges, `prefers-reduced-motion`, and `@media print`. |

## Privacy & Data Minimization Model
- **Zero backend collection:** Inputs stay strictly in the user's browser.
- **Automatic redaction before save/export:** `redactAmbulanceNote` scrubs HTML/scripts, secrets, emails, Indian mobile numbers, Aadhaar, PAN, EPIC/Passport IDs, GPS coordinates, OTPs, 14-digit ABHA numbers, dispatch/trip/referral/MLC/UHID/MRN/grievance IDs, vehicle registration numbers, IFSC/UPI/bank account references, house/bed numbers, and labeled caller/patient/diagnosis/address fields.
- **Transparent user warning:** `detectSensitivePatterns` alerts users via `role="alert"` whenever sensitive text is redacted, without echoing back raw values.
- **Safe links & exports:** External links require `https://` with no embedded credentials, use `rel="noopener noreferrer"`, and strip query/fragment parameters. CSV cells neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).

## Source Maintenance & Freshness Policy
- **Review cadence:** Re-verify official HTTPS URLs, operator numbers, and state referral circulars every **90–180 days** (`AGING_THRESHOLD_DAYS = 90`, `STALE_THRESHOLD_DAYS = 180`).
- **Versioning:** Update `RULE_VERSION` in `schema.js`, `lastReviewed` in `catalog.js`, and individual `lastVerifiedDate` / `ruleVersion` values in `OFFICIAL_SOURCES` after each review.
- **Transparent failure handling:**
  - *Stale (>180 days)*: Flagged `stale` with exact day count (`src-state-up-stale` carries `2026-04-12` to visibly demonstrate stale warnings).
  - *Aging (91–180 days)*: Flagged `aging` (`src-state-andhra` carries `2026-09-10`).
  - *Conflicting*: Flagged `conflicting` (`src-edge-conflicting-dual`, `dataKind: 'illustrative_edge_case'`).
  - *Unavailable / non-HTTPS*: Flagged `unavailable` with no clickable link rendered (`src-edge-legacy-http`, `dataKind: 'illustrative_edge_case'`).
  - *Superseded*: Flagged `superseded` (`src-edge-superseded-tariff`, `dataKind: 'illustrative_edge_case'`).
  - *Incomplete state coverage*: Falls back explicitly to `other_india` with a visible jurisdiction-gap warning.

## Correction Reporting Workflow
Residents and contributors can use **Tab 7 (Report Gap)** to generate a privacy-sanitized Markdown draft for filing a repository issue. Personal identifiers, medical details, and vehicle/trip IDs are redacted automatically, and suggested URLs must use `https://`.

## Official Sources Reviewed (`2026-12-30`)
- ERSS 112 (MHA): `https://112.gov.in/`
- National Health Mission — NAS 108/102 & JSSK (MoHFW): `https://nhm.gov.in/`
- Clinical Establishments Act Portal (MoHFW): `https://clinicalestablishments.mohfw.gov.in/`
- MoRTH Good Samaritan & Road Safety Guidelines: `https://morth.gov.in/`
- CPGRAMS Public Grievance Portal: `https://pgportal.gov.in/`
- e-Jagriti Consumer Commission Filing Portal: `https://e-jagriti.gov.in/`
- UMANG Portal: `https://web.umang.gov.in/`
- State/UT Portals: Maharashtra (`www.maharashtra.gov.in`), Delhi CATS (`cats.delhi.gov.in`), Delhi Health (`health.delhi.gov.in`), Karnataka (`www.karnataka.gov.in`), Tamil Nadu (`tnhealth.tn.gov.in`), Kerala (`kerala.gov.in`), Uttar Pradesh (`up.gov.in`, flagged stale), Telangana (`telangana.gov.in`), Andhra Pradesh (`ap.gov.in`, flagged aging), Odisha (`odisha.gov.in`), West Bengal (`wb.gov.in`), Assam (`assam.gov.in`), Gujarat (`gujarat.gov.in`).

## Verification Commands
```bash
npx vitest run src/features/ambulanceServiceAccessNavigator src/learn/LearnRoutes.test.jsx
npx eslint src/features/ambulanceServiceAccessNavigator src/learn/routes/ambulance-service-referral-complaint-navigator.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/ambulanceServiceAccessNavigator src/learn/routes/ambulance-service-referral-complaint-navigator.js
npm run build
```
