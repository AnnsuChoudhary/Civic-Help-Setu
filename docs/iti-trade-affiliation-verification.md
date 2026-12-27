# District ITI Trade Affiliation, Workshop Equipment & Apprenticeship Seat Verification (`#6492`)

## Route & Architecture
- **Auto-discovered route:** `/learn/iti-trade-affiliation-verification`
  - Registry file: [`src/learn/routes/iti-trade-affiliation-verification.js`](../src/learn/routes/iti-trade-affiliation-verification.js) (loaded automatically by `src/learn/LearnRoutes.jsx`, avoiding edits to `src/App.jsx`, `Navbar.jsx`, or `firebase/firestore.rules`).
- **Feature directory:** [`src/features/itiTradeAffiliationVerification/`](../src/features/itiTradeAffiliationVerification/)
  - `catalog.js` — Verified official government source references (`official_reference`), national and state authorities (Maharashtra, Karnataka, Tamil Nadu, Gujarat, Uttar Pradesh), 5-step verification workflow, required documents checklist, and privacy-safe illustrative demo records (`illustrative_demo`).
  - `privacy.js` — Data-minimization and automatic redaction reusing `src/utils/dataMinimization.js` and `src/utils/safeContent.js` (OTPs, passwords/PINs, bank accounts, IFSC, UPI, cards, Aadhaar, PAN, phones, emails, trainee roll/PRN IDs, tokens) plus public MIS/DGT institute code format validation.
  - `schema.js` — Strict provenance, ISO date, URL, equipment count, live-feed prohibition, and discrepancy report draft validators.
  - `engine.js` — Pure freshness/staleness (>180 days), effective status, sanctioned seats & equipment ratio math, state/district/department/affiliation filtering, side-by-side comparison matrix (up to 3 records), duplicate detection, and printable redacted summary builder.
  - `storage.js` — Offline-first `localStorage` draft recovery with pre-save redaction and safe in-memory fallback.
  - `translations.js` — English (`en`) and Hindi (`hi`) UI copy and plain-language glossary.
  - `ReportDiscrepancyFlow.jsx` — Privacy-safe local-only discrepancy reporting flow for outdated or misleading institute claims, with duplicate warnings, printable redacted summary, and official external escalation links.
  - `ItiTradeAffiliationVerification.jsx` — Main responsive, accessible workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first responsive CSS supporting `:focus-visible`, `prefers-reduced-motion`, horizontal table scroll, and `@media print`.

## Official Source References (`dataKind: 'official_reference'`)
| Source | Authority | URL | Last Verified |
| --- | --- | --- | --- |
| DGT ITI Trade Affiliation Portal | DGT, MSDE | `https://affiliation-dgt.skillindiadigital.gov.in` | 2026-12-27 |
| Skill India Digital Hub — DGT ITI Portal | MSDE | `https://dgt.skillindiadigital.gov.in` | 2026-12-27 |
| Directorate General of Training (DGT) | DGT, MSDE | `https://dgt.gov.in` | 2026-12-27 |
| Bharat Skills Learning Portal | DGT, MSDE | `https://bharatskills.gov.in` | 2026-12-27 |
| Apprenticeship India Portal (NAPS) | MSDE / DGT | `https://www.apprenticeshipindia.gov.in` | 2026-12-27 |
| National Council for Vocational Education and Training (NCVET) | NCVET, MSDE | `https://www.ncvet.gov.in` | 2026-12-27 |
| CPGRAMS Public Grievance Portal | DARPG | `https://pgportal.gov.in` | 2026-12-27 |
| Maharashtra DVET | DVET, Maharashtra | `https://www.dvet.gov.in` | 2026-12-27 |
| Karnataka DITE | DITE, Karnataka | `https://itiemp.karnataka.gov.in` | 2026-12-27 |
| Tamil Nadu DET | DET, Tamil Nadu | `https://skilltraining.tn.gov.in` | 2026-12-27 |
| Gujarat ITI Admission Portal | DET, Gujarat | `https://itiadmission.gujarat.gov.in` | 2026-12-27 |
| UP SCVT Official Portal | SCVT, Uttar Pradesh | `https://scvtup.in` | 2026-12-27 |

## Illustrative Demo Disclaimer & Safety Rules
- All institute names, codes (`*-DEMO`), unit counts, workshop equipment ratios, and apprenticeship seat counts are **synthetic illustrative demo records** exercising `verified`, `stale` (>180 days), `incomplete`, `conflicting`, `unavailable`, and `superseded` states.
- **No live government feed is connected.** This tool does not submit applications, register apprenticeships, or verify individual eligibility.
- **User-entered drafts stay local** in browser storage with automatic redaction and are never displayed as official government status.

## Maintenance
1. Re-verify every official portal URL before bumping `lastVerifiedAt` (recommended every 180 days).
2. Keep legacy/replaced affiliation notices marked `verificationStatus: 'superseded'` with `supersededById` rather than deleting historical records.
3. Ensure test fixtures contain zero real personal identifiers or live-claim flags.

## Verification Commands
```bash
npx vitest run src/features/itiTradeAffiliationVerification src/learn/LearnRoutes.test.jsx
npx eslint src/features/itiTradeAffiliationVerification src/learn/routes/iti-trade-affiliation-verification.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/itiTradeAffiliationVerification src/learn/routes/iti-trade-affiliation-verification.js
```
