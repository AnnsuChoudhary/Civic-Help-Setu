# State Competitive Examination Centre Change, Accessibility & Travel Reimbursement Guide (`#6494`)

## Route & Architecture
- **Auto-discovered route:** `/learn/state-exam-centre-accessibility-travel-guide`
  - Registry file: [`src/learn/routes/state-exam-centre-accessibility-travel-guide.js`](../src/learn/routes/state-exam-centre-accessibility-travel-guide.js) (loaded automatically by `src/learn/LearnRoutes.jsx`, avoiding edits to `src/App.jsx`, `Navbar.jsx`, or `Services.jsx`).
  - Related photo/signature upload defects are cross-linked (not duplicated) to `/learn/government-exam-photo-signature-defect-correction`.
- **Feature directory:** [`src/features/stateExamSupportGuide/`](../src/features/stateExamSupportGuide/)
  - `catalog.js` — Verified official government portal references (`official_reference`), state/national exam-body profiles (`MPSC`, `UPPSC`, `BPSC`, `KPSC`, `TNPSC`, `RPSC`, `National Reference`), district & department variations, four workflow guides, versioned notices (`v1` -> `v2` superseded chains, stale >180d demo, unavailable PDF demo), glossary, and privacy-safe fictional sample cases.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus exam-specific redaction (IFSC, UPI, OTP/PIN, long numeric IDs/account/roll numbers, labelled DOB/hall-ticket/UDID references) and masked reference labels (`••••-XX`).
  - `schema.js` — Strict provenance, ISO date, URL protocol, `officialIntegration: false`, notice-version, and candidate-draft validators.
  - `engine.js` — Pure freshness evaluation (>180 days threshold), indicative deadline urgency calculation (`expired`, `urgent`, `upcoming`, `open`, `unknown`), authority & variation resolution, notice filtering/chain linking, draft normalization, and redacted printable summary builder.
  - `storage.js` — Offline-first `localStorage` draft persistence with in-memory fallback and automatic pre-save privacy redaction.
  - `StateExamSupportGuide.jsx` — Accessible, responsive 4-tab workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first responsive CSS with `:focus-visible`, 44px minimum touch targets, non-color-only badges, `prefers-reduced-motion`, and `@media print`.

## Data Provenance & Official Sources (`dataKind: 'official_reference'`)
| Source | Issuing Authority | Jurisdiction | URL | Last Verified |
| --- | --- | --- | --- | --- |
| DEPwD Portal | DEPwD, MSJE, GoI | National (India) | `https://disabilityaffairs.gov.in` | 2026-12-27 |
| India Code (RPwD Act, 2016) | Legislative Dept., MoLJ, GoI | National (India) | `https://www.indiacode.nic.in` | 2026-12-27 |
| DoPT Portal | DoPT, GoI | National (India) | `https://dopt.gov.in` | 2026-12-27 |
| SSC Portal | Staff Selection Commission | National (India) | `https://ssc.gov.in` | 2026-12-27 |
| UPSC Portal | Union Public Service Commission | National (India) | `https://www.upsc.gov.in` | 2026-12-27 |
| CPGRAMS | DARPG, GoI | National (India) | `https://www.pgportal.gov.in` | 2026-12-27 |
| MPSC / MPSC Online | MPSC, Maharashtra | Maharashtra | `https://mpsc.gov.in`, `https://mpsconline.gov.in` | 2026-12-27 |
| UPPSC | UPPSC, Uttar Pradesh | Uttar Pradesh | `https://uppsc.up.nic.in` | 2026-12-27 |
| BPSC / BPSC Online | BPSC, Bihar | Bihar | `https://bpsc.bihar.gov.in`, `https://onlinebpsc.bihar.gov.in` | 2026-12-27 |
| KPSC / Thulasi OTR | KPSC, Kerala | Kerala | `https://www.keralapsc.gov.in`, `https://thulasi.psc.kerala.gov.in/thulasi/` | 2026-12-27 |
| TNPSC / TNPSC Exams | TNPSC, Tamil Nadu | Tamil Nadu | `https://tnpsc.gov.in`, `https://tnpscexams.in` | 2026-12-27 |
| RPSC | RPSC, Rajasthan | Rajasthan | `https://rpsc.rajasthan.gov.in` | 2026-12-27 |

## Privacy-Safe Sample Data & Limitations
- All records marked `dataKind: 'illustrative_demo'` (and labelled **DEMO RECORD** in the UI) are fictional examples exercising superseded (`v1` -> `v2`), stale (>180 days), and unavailable-source edge cases.
- Sample drafts use fictional names (`Aarav Deshmukh (fictional)`, `Meera Nair (fictional)`, `Rohan Verma (fictional)`) and `DEMO-*` labels with zero real personal IDs, phone numbers, emails, or bank details.
- **No official submission or eligibility verification:** This guide does **not** submit applications, modify exam centres, approve scribes, track live status, or certify eligibility. No live government API is connected (`officialIntegration: false`).
- Routine written/CBT examinations generally do **not** reimburse Travel Allowance (TA) unless an active official notification explicitly contains a TA clause and annexure.

## Maintenance & Verification Rules
1. **Freshness review (every 180 days):** Re-verify each official portal URL before updating `lastVerifiedAt`. Do not bulk-bump verification dates without checking live sources.
2. **Versioning notices:** Keep archived versions (`status: 'superseded'`) linked via `supersededById` and point replacement notices back via `supersedesId`.
3. **Privacy check:** Confirm `privacyAndSchema.test.js` passes whenever adding sample cases or new exam-body fields.

## Verification Commands
```bash
npx vitest run src/features/stateExamSupportGuide src/learn/LearnRoutes.test.jsx
npx eslint src/features/stateExamSupportGuide src/learn/routes/state-exam-centre-accessibility-travel-guide.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/stateExamSupportGuide src/learn/routes/state-exam-centre-accessibility-travel-guide.js
```
