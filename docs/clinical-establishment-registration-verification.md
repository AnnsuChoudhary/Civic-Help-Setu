# Clinical Establishment Registration Verification & Complaint Evidence (`#6931`)

## Overview & Non-Affiliation Scope
- **Auto-discovered route:** `/learn/clinical-establishment-registration-verification`
  - Registry file: [`src/learn/routes/clinical-establishment-registration-verification.js`](../src/learn/routes/clinical-establishment-registration-verification.js) (auto-discovered by `src/learn/LearnRoutes.jsx`, keeping `src/App.jsx` and all other shared files untouched).
- **Independent informational platform:** Civic Help Setu is an information and navigation aid only. It does **not** register or approve establishments, verify live government registers, submit or track official complaints, make legal determinations of negligence/violation, dispatch emergency care, or guarantee outcomes.
- **Emergency & evidence safety boundary:** Life-threatening emergencies must call `112` (or `108` ambulance) or go straight to the nearest emergency department. Evidence preparation covers resident-held documents only — never covert recording, trespass, or interference with care.

## Architecture & Data Flow
All feature modules live under [`src/features/clinicalEstablishmentRegistrationVerification/`](../src/features/clinicalEstablishmentRegistrationVerification/):

```text
User Input (browser only)
  -> schema.js (strict real-calendar ISO dates, allowed enums, scope boundaries)
  -> engine.js (pure deterministic authority routing, freshness checks, checklist/draft/export helpers)
  -> privacy.js (reuses dataMinimization.js + safeContent.js + clinical/bill/ABHA/licence redaction + scope guard)
  -> storage.js (localStorage key: chs.clinical_establishment_registration_verification.v1, memory fallback)
  -> ClinicalEstablishmentRegistrationVerification.jsx & VerificationPanels.jsx (React escaped text only)
  -> NO outbound network calls, NO backend submission, NO analytics containing PII
```

### Module Inventory
| File | Purpose |
|------|---------|
| `schema.js` | Constants (`RULE_VERSION = 2026.12.1`, `AGING_THRESHOLD_DAYS = 90`, `STALE_THRESHOLD_DAYS = 180`), `SCOPE_BOUNDARIES`, strict calendar ISO date validation (`isValidIsoDate`, `diffIsoDays`), and validators for sources, decision inputs, local evidence entries, and correction reports. |
| `privacy.js` | Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`; adds redaction for OTPs, 14-digit ABHA IDs, registration/licence/bill/receipt/UHID/MRN/OPD/IPD/PM-JAY/NMC/HFR/claim IDs, IFSC, UPI, bank accounts, bed/room/house numbers, and labeled patient/doctor/diagnosis/address fields. Also flags legal-determination, clinical/emergency, and covert-recording queries, enforces HTTPS-only URLs with query/fragment stripping, and neutralizes CSV formula injection. |
| `catalog.js` | Official HTTPS references (`dataKind: 'official_reference'`), 10 State/UT profiles covering CEA 2010 adopted states (`UP`, `RJ`) and independent State Acts (`MH`, `WB`, `TN`, `KA`, `KL`, `DL`, `GJ`, `OD`) plus explicit `other_india` fallback, verification distinctions, process stages, status explanations, evidence checklist, escalation ladder, glossary, and clearly tagged `illustrative_edge_case` records. |
| `engine.js` | Pure deterministic logic for source freshness evaluation (`fresh`, `aging`, `stale`, `future_dated`, `unverified`, `conflicting`, `unavailable`, `superseded`), 4-tier authority routing, checklist progress, privacy-safe draft & correction-report builders, directory filters, and formula-safe CSV/JSON exports. |
| `storage.js` | Offline-first `localStorage` persistence with automatic pre-save redaction, corrupt-payload recovery, 50-record cap, SSR/private-mode memory fallback, and one-click local reset. |
| `translations.js` | Bilingual UI copy (`en`, `hi`). |
| `VerificationPanels.jsx` | Accessible panels for source metadata cards, process stages & status explanations, evidence checklist & sanitized draft builder, local evidence log, escalation ladder, filterable official source directory, correction reporter, and glossary. |
| `ClinicalEstablishmentRegistrationVerification.jsx` | Responsive main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `ErrorState`, `EmptyState`), keyboard-navigable ARIA tablist (`ArrowLeft`/`ArrowRight`/`Home`/`End`), offline banner, live-registry-unavailable notice, and Clear All Local Data. |
| `workspace.css` | Mobile-first stylesheet with `:focus-visible`, 44px minimum touch targets, non-color-only freshness badges, `prefers-reduced-motion`, and `@media print`. |

## Key Domain Safeguards
- **Central / State / District / Local-Body Accuracy:** Distinguishes Union frameworks (MoHFW CEA 2010, NMC, CPGRAMS, RTI Online, NCH/e-Jagriti), State Acts (Maharashtra BNHRA 1949, West Bengal 2017/WBCERC, Tamil Nadu 1997/2018 Rules, Karnataka KPME 2007, Kerala 2018, Delhi 1953, Gujarat 2021, Odisha 1990), District Registering Authorities (DM/DC Chair & CMO/CMHO/DHO/JDHS/Civil Surgeon), and Local Bodies (trade licences/sanitation vs statutory clinical registration, plus Maharashtra corporation BNHRA exception).
- **Verification Distinctions:** Clearly separates Provisional vs Permanent registration, Municipal Trade Licence/GST vs Clinical Registration, Facility vs Individual Practitioner (NMC/SMC) registration, and statutory registration vs voluntary accreditation (e.g., NABH).
- **Privacy & Data Minimization:** Zero backend storage; automatic redaction before saving or previewing; raw sensitive values are never echoed back in warnings.

## Source Maintenance & Freshness Policy
- **Review cadence:** Re-verify official HTTPS `.gov.in` / `.nic.in` / `.org.in` links and state rules every **90–180 days** (`AGING_THRESHOLD_DAYS = 90`, `STALE_THRESHOLD_DAYS = 180`).
- **Versioning:** Update `RULE_VERSION` in `schema.js`, `lastReviewed` in `catalog.js`, and individual `lastVerifiedDate` / `ruleVersion` values in `OFFICIAL_SOURCES` after each review.
- **Transparent failure states:**
  - *Stale (> 180 days):* `src-od-health` (`2026-04-10`).
  - *Aging (91–180 days):* `src-gj-health` (`2026-09-10`).
  - *Conflicting:* `src-dl-dghs` (Delhi 1953 Act vs outpatient clinic ambiguity) and `src-edge-conflicting-tariff` (`illustrative_edge_case`).
  - *Unavailable / non-HTTPS:* `src-edge-legacy-http` (`illustrative_edge_case`, no clickable link rendered).
  - *Superseded:* `src-edge-superseded-circular` (`illustrative_edge_case`).
  - *Unverified:* `src-edge-unverified-notice` (`illustrative_edge_case`).
  - *Incomplete state coverage:* `other_india` fallback renders an explicit Jurisdiction Gap Notice.

## Correction Reporting Workflow
Residents and contributors can use the **Report Gap** tab to generate a privacy-sanitized Markdown issue draft for reporting broken links, rule updates, missing state profiles, conflicting notices, or accessibility/translation gaps. Suggested URLs must use `https://`, and sensitive inputs are automatically redacted before preview.

## Verification Commands
```bash
npx vitest run src/features/clinicalEstablishmentRegistrationVerification src/learn/LearnRoutes.test.jsx
npx eslint src/features/clinicalEstablishmentRegistrationVerification src/learn/routes/clinical-establishment-registration-verification.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/clinicalEstablishmentRegistrationVerification src/learn/routes/clinical-establishment-registration-verification.js
npm run build
```
