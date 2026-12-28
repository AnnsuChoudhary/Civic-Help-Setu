# State Plastic Waste EPR Certificate Verification Guide (`#6479`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/plastic-waste-epr-certificate-verification-guide`
  - Registry file: [`src/learn/routes/plastic-waste-epr-certificate-verification-guide.js`](../src/learn/routes/plastic-waste-epr-certificate-verification-guide.js) (loaded automatically by `src/learn/LearnRoutes.jsx`, leaving shared routing files such as `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` untouched).
- **Feature directory:** [`src/features/plasticWasteEprGuide/`](../src/features/plasticWasteEprGuide/)
  - `catalog.js` — Official government source references (`dataKind: 'official_reference'`), statutory rule milestones separated by jurisdiction tier (`national`, `state`, `district`, `department`), role-specific verification pathways (`citizen`, `pibo`, `pwp`, `ulb`), and fictional sample records (`dataKind: 'illustrative_demo'`).
  - `translations.js` — Plain-language English and Hindi UI strings plus EPR glossary (`EPR`, `PIBO`, `PWP`, `CPCB`, `SPCB / PCC`, `ULB`, `PWM Rules`, `SUP`, `Rule 11 QR / Barcode`, `EC`).
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`, adding redaction for EPR/CTO/CTE references, GSTIN, CIN, OTP, IFSC, UPI, bank/card numbers, vehicle plates, and exact coordinates.
  - `schema.js` — Strict validators for ISO dates, safe http(s) URLs, catalog provenance, and local verification-note drafts.
  - `engine.js` — Pure logic for staleness detection (`>180 days`), missing/unavailable URL handling, multi-facet filtering, health metrics, state/footprint authority routing (CPCB vs SPCB/PCC vs ULB), and redacted local note generation.
  - `storage.js` — Local-only `localStorage` persistence with automatic pre-save redaction and safe in-memory fallback.
  - `RolePathwaysAndDraft.jsx` — Role-specific checklists, document lists, authority router, and local non-submitting verification note builder with copy, save, print, and clear controls.
  - `PlasticWasteEprGuide.jsx` — Accessible, responsive workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first responsive CSS with `:focus-visible`, `prefers-reduced-motion`, non-color-only status badges, and `@media print`.

## Data Provenance & Official Sources
All `official_reference` entries include issuing authority, jurisdiction, and visible `lastVerifiedAt` dates (reviewed `2026-12-28`, except superseded legacy URL dated `2025-06-15`):

| Reference | Issuing Authority | Source URL |
| --- | --- | --- |
| CPCB Common EPR Portal (Unified Plastic EPR Gateway) | CPCB, MoEFCC | `https://epr.cpcb.gov.in/` |
| CPCB Plastic Waste Management (PWM) Dashboard | CPCB | `https://pwm.cpcb.gov.in/` |
| Legacy Plastic EPR Portal URL (Superseded / Redirected) | CPCB | `https://eprplastic.cpcb.gov.in/` |
| CPCB Official Website | CPCB | `https://cpcb.nic.in/` |
| MoEFCC Official Portal | MoEFCC | `https://moef.gov.in/` |
| India Code (Environment (Protection) Act, 1986) | Ministry of Law & Justice | `https://www.indiacode.nic.in/` |
| CPGRAMS Public Grievance Redressal Portal | DARPG | `https://pgportal.gov.in/` |
| Maharashtra Pollution Control Board (MPCB) | MPCB | `https://www.mpcb.gov.in/` |
| Tamil Nadu Pollution Control Board (TNPCB) | TNPCB | `https://tnpcb.gov.in/` |
| Karnataka State Pollution Control Board (KSPCB) | KSPCB (Karnataka) | `https://kspcb.gov.in/` |
| Kerala State Pollution Control Board (KSPCB) | KSPCB (Kerala) | `https://kspcb.kerala.gov.in/` |
| Gujarat Pollution Control Board (GPCB) | GPCB | `https://gpcb.gujarat.gov.in/` |
| Delhi Pollution Control Committee (DPCC) | DPCC | `https://dpcc.delhi.gov.in/` |
| Uttar Pradesh Pollution Control Board (UPPCB) | UPPCB | `https://www.uppcb.com/` |

## Privacy-Safe Sample Data & Scope Notice
- All records in `DEMO_EPR_RECORDS` are fictional sample records tagged `dataKind: 'illustrative_demo'` covering `verified`, `stale`, `unavailable`, `conflicting`, `incomplete`, and `superseded` states.
- **No live government feed is connected.** No real entity IDs, phone numbers, emails, street addresses, fees, or credentials are stored.
- **No compliance certification or submission:** This tool does not verify eligibility, authenticate live EPR certificates, declare violations, calculate Environmental Compensation, or submit applications to CPCB/SPCB/PCC.

## Verification Commands
```bash
npx vitest run src/features/plasticWasteEprGuide src/learn/LearnRoutes.test.jsx
npx eslint src/features/plasticWasteEprGuide src/learn/routes/plastic-waste-epr-certificate-verification-guide.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/plasticWasteEprGuide src/learn/routes/plastic-waste-epr-certificate-verification-guide.js
```
