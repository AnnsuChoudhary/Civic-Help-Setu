# Public E-Waste Producer Take-Back Obligation and Authorized Collection Route Navigator (`#6478`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/ewaste-producer-takeback-navigator`
  - Registry file: [`src/learn/routes/ewaste-producer-takeback-navigator.js`](../src/learn/routes/ewaste-producer-takeback-navigator.js) (loaded automatically by `src/learn/LearnRoutes.jsx`, leaving shared routing files like `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` untouched).
- **Feature directory:** [`src/features/ewasteTakebackNavigator/`](../src/features/ewasteTakebackNavigator/)
  - `catalog.js` — Official government source references (`dataKind: 'official_reference'`), audience profiles (`household`, `institution`, `bulk_consumer`), producer take-back rules by jurisdiction tier (`national`, `state`, `district`, `municipal`, `department`), official registration reference explanations, handover receipt checklist, misleading-claim categories, and clearly labeled fictional sample route entries (`dataKind: 'illustrative_demo'`).
  - `translations.js` — Plain-language UI strings (`en`, `hi`) and glossary (`EPR`, `EEE`, `Bulk Consumer`, `CPCB & SPCB/PCC`, `CTO`, `Recycler vs. Refurbisher`, `Handover Receipt`, `Environmental Compensation`).
  - `privacy.js` — Reuses `src/services/ewasteCollectionService.js` (`containsSensitiveIdentifier`), `src/utils/dataMinimization.js`, and `src/utils/safeContent.js` plus redaction for OTPs, passwords, unlock codes, bank/IFSC/UPI/card details, Aadhaar/PAN, phone/email, serial/IMEI, and reference tokens; blocks disallowed file uploads.
  - `schema.js` — Strict validators for ISO dates, official HTTPS government/statutory URLs, source/route records, and local misleading-claim report drafts.
  - `engine.js` — Pure logic for freshness/staleness detection (`>180` days), route filtering, data-health summary, state/district/department authority routing, receipt readiness tracking, and redacted local report summary generation.
  - `storage.js` — Offline-first `localStorage` draft storage with automatic pre-save redaction and safe in-memory fallback.
  - `TakebackGuidancePanels.jsx` — Interactive authority/take-back finder, official registration references & receipt checklist, and local misleading-claim report draft builder.
  - `EwasteProducerTakebackNavigator.jsx` — Accessible, responsive workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first responsive CSS supporting `:focus-visible`, `prefers-reduced-motion`, non-color-only status badges, and `@media print`.

## Data Provenance & Official Sources
All `official_reference` entries link to verified government/statutory portals with visible `lastVerifiedAt` dates (reviewed `2026-12-28`):

| Reference | Issuing Authority | Source URL |
| --- | --- | --- |
| CPCB E-Waste Management Portal | CPCB, MoEFCC | `https://cpcb.nic.in/e-waste/` |
| CPCB Centralized E-Waste EPR Portal | CPCB | `https://eprewastecpcb.in/` |
| CPCB E-Waste EPR Portal FAQs (PDF) | CPCB | `https://eprewastecpcb.in/assets/PDF/faqewaste.pdf` |
| Ministry of Electronics & IT (MeitY) | MeitY, GoI | `https://www.meity.gov.in/` |
| India Code — Environment (Protection) Act, 1986 | Legislative Dept. | `https://www.indiacode.nic.in/` |
| Maharashtra Pollution Control Board (MPCB) | MPCB | `https://mpcb.gov.in/` |
| Delhi Pollution Control Committee (DPCC) | DPCC | `https://www.dpcc.delhigovt.nic.in/` |
| Karnataka State Pollution Control Board (KSPCB) | KSPCB | `https://kspcb.karnataka.gov.in/` |
| Tamil Nadu Pollution Control Board (TNPCB) | TNPCB | `https://tnpcb.gov.in/` |
| West Bengal OCMMS / WBPCB | WBPCB | `https://wbocmms.nic.in/` |
| CPGRAMS Public Grievance Portal | DARPG, GoI | `https://pgportal.gov.in/` |

## Privacy-Safe Sample Data & Scope Limits
- All route cards in `DEMO_COLLECTION_ROUTES` carry `dataKind: 'illustrative_demo'` and demonstrate `verified`, `stale` (>180 days), `superseded`, `unavailable`, and `conflicting` states without fabricating personal contacts, fees, street addresses, or certificate IDs.
- **No live government integration:** This tool does not query live CPCB/SPCB registries, verify eligibility or active CTOs, or submit complaints on your behalf.

## Verification Commands
```bash
npx vitest run src/features/ewasteTakebackNavigator src/learn/LearnRoutes.test.jsx
npx eslint src/features/ewasteTakebackNavigator src/learn/routes/ewaste-producer-takeback-navigator.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/ewasteTakebackNavigator src/learn/routes/ewaste-producer-takeback-navigator.js
npm run build
```
