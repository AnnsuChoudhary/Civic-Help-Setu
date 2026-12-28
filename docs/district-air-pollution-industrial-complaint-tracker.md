# District Air Pollution Industrial Complaint and Action-Taken Disclosure Tracker (`#6480`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/district-air-pollution-industrial-complaint-tracker`
  - Registry file: [`src/learn/routes/district-air-pollution-industrial-complaint-tracker.js`](../src/learn/routes/district-air-pollution-industrial-complaint-tracker.js) (loaded automatically by `src/learn/LearnRoutes.jsx`, so shared files like `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` remain untouched).
- **Feature directory:** [`src/features/districtAirPollutionTracker/`](../src/features/districtAirPollutionTracker/)
  - `catalog.js` — Official national/regional/state regulator references (`dataKind: 'official_reference'`), jurisdiction tiers, pollution categories, complaint lifecycle stages, evidence safety guidance, required document checklist, and clearly labeled fictional sample records (`dataKind: 'illustrative_demo'`).
  - `translations.js` — Plain-language UI strings (`en`, `hi`) and regulatory glossary (`CPCB`, `SPCB / PCC`, `CAQM`, `CTE / CTO`, `OCEMS`, `GRAP`, `NCAP / PRANA`, `NGT`).
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus pollution-specific redaction for complaint/consent/RTI reference IDs, home/vantage GPS coordinates, OTPs, bank/IFSC/UPI values, house/flat numbers, and vehicle registration numbers.
  - `schema.js` — Strict validators for ISO dates, official source URLs, disclosure records, and local complaint note drafts (including evidence-safety confirmation).
  - `engine.js` — Pure logic for freshness/staleness detection (`>180 days`), filtering, data-health summary counts, state/district/NCR/CAQM/category authority routing, lifecycle timeline progress, and redacted printable draft summary generation.
  - `storage.js` — Offline-first `localStorage` persistence with automatic pre-save redaction and safe in-memory fallback.
  - `EvidenceSafetyAndRoutingPanel.jsx` — Interactive state/district/category authority router (with emergency `112` safety alert for acute chemical/gas incidents), evidence safety guidance cards, and required document checklist.
  - `ComplaintDraftBuilder.jsx` — Local-only, non-submitting complaint note builder with complainant anonymity toggle, area-only location masking, validation, privacy shield preview, print view, and one-click clear.
  - `DistrictAirPollutionTracker.jsx` — Responsive, accessible workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first responsive CSS supporting `:focus-visible`, `prefers-reduced-motion`, non-color-only status badges, and `@media print`.

## Data Provenance & Official Sources
All `official_reference` entries link to official government/statutory portals with visible `lastVerifiedAt` dates (reviewed `2026-12-27`):

| Reference | Issuing Authority | Source URL |
| --- | --- | --- |
| Air (Prevention and Control of Pollution) Act, 1981 | Legislative Dept., Ministry of Law & Justice | `https://www.indiacode.nic.in/` |
| CPCB & SAMEER Guidance | CPCB, MoEFCC | `https://cpcb.gov.in/` |
| PRANA (NCAP Portal) | CPCB & MoEFCC | `https://prana.cpcb.gov.in/` |
| CAQM (NCR & Adjoining Areas) | CAQM | `https://caqm.nic.in/` |
| PARIVESH (Environmental Clearances) | MoEFCC | `https://parivesh.nic.in/` |
| CPGRAMS Public Grievance Portal | DARPG | `https://pgportal.gov.in/` |
| National Green Tribunal (NGT) | NGT | `https://greentribunal.gov.in/` |
| Maharashtra Pollution Control Board (MPCB) | MPCB | `https://www.mpcb.gov.in/` |
| Gujarat Pollution Control Board (GPCB) | GPCB | `https://gpcb.gujarat.gov.in/` |
| Delhi Pollution Control Committee (DPCC) | DPCC | `https://dpcc.delhi.gov.in/` |
| Tamil Nadu Pollution Control Board (TNPCB) | TNPCB | `https://www.tnpcb.gov.in/` |
| Uttar Pradesh Pollution Control Board (UPPCB / OCMMS) | UPPCB | `https://www.uppcb.com/` / `https://upocmms.nic.in/` |
| Haryana State Pollution Control Board (HSPCB) | HSPCB | `https://hspcb.gov.in/` |
| Karnataka State Pollution Control Board (KSPCB) | KSPCB | `https://kspcb.gov.in/` |
| West Bengal Pollution Control Board (WBPCB) | WBPCB | `https://wbpcb.gov.in/` |
| Rajasthan State Pollution Control Board (RSPCB) | RSPCB | `https://rpcb.rajasthan.gov.in/` |
| Odisha State Pollution Control Board (OSPCB) | OSPCB | `https://ospcboard.org/` |

### Privacy-Safe Sample Data (`dataKind: 'illustrative_demo'`)
All records in `DEMO_DISCLOSURE_RECORDS` are fictional sample records demonstrating:
- `verified`, `pending_disclosure`, `stale` (`>180` days), `unavailable` (missing/unreachable link), `conflicting`, `incomplete` (missing date/metadata), and `superseded` (`v1` → `v2`) states.
- **No live government feed is connected.** No personal names, phone numbers, emails, fees, SLA timelines, or street addresses are fabricated.
- **No submission or verification claim:** Complaint drafts remain strictly local (`local_draft_unverified`), redacted, and clearly marked as not submitted.

## Evidence Safety & Privacy Highlights
1. **No trespassing or confrontation:** Observe emissions only from safe public roads/spaces.
2. **Acute emergency priority:** Chemical odour/gas leaks trigger a prominent emergency notice advising immediate evacuation upwind and dialing `112`.
3. **Complainant privacy controls:** Defaults to anonymous local labels and area-only landmark prefixes; automatically redacts PII, credentials, GPS coordinates, vehicle plates, house numbers, and complaint/RTI reference IDs.

## Verification Commands
```bash
npx vitest run src/features/districtAirPollutionTracker src/learn/LearnRoutes.test.jsx
npx eslint src/features/districtAirPollutionTracker src/learn/routes/district-air-pollution-industrial-complaint-tracker.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/districtAirPollutionTracker src/learn/routes/district-air-pollution-industrial-complaint-tracker.js
npm run build
```
