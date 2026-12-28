# Urban Construction Dust Mitigation Inspection and Roadside Compliance Monitor (`#6481`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/urban-construction-dust-compliance-monitor`
  - Registry file: [`src/learn/routes/urban-construction-dust-compliance-monitor.js`](../src/learn/routes/urban-construction-dust-compliance-monitor.js) (loaded automatically by `src/learn/LearnRoutes.jsx`, leaving shared routing files like `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` untouched).
- **Cross-links (no edits to existing tools):** Links cleanly to `/learn/construction-dust-control-hub` and `/learn/construction-site-observations`.
- **Feature directory:** [`src/features/dustMitigationComplianceMonitor/`](../src/features/dustMitigationComplianceMonitor/)
  - `catalog.js` — Verified official government portal/rule references (`dataKind: 'official_reference'`), dust-control measures, public complaint channels with state/district/department variations, and clearly labeled fictional ward-level sample records (`dataKind: 'illustrative_demo'`).
  - `translations.js` — Plain-language UI strings (`en`, `hi`) and glossary terms (`C&D Waste Rules 2025`, `CAQM & GRAP`, `SPCB / PCC`, `ULB`, `Anti-Smog Gun`, `Official Finding vs. Citizen Report`, `Published Corrective Action`, `CPGRAMS`).
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`, plus construction-dust-specific masking for vehicle plates, GPS coordinates, OTPs, IFSC/UPI/bank numbers, and user-entered tracking references. Strips query parameters and fragments from user-entered reference URLs.
  - `schema.js` — Strict validators for ISO dates, official source references, ward records (blocking unverified citizen reports from carrying `verified` status or `isOfficialFinding: true`), and local complaint-preparation drafts.
  - `engine.js` — Pure logic for freshness/staleness detection (>180 days), strict separation of official records vs. unverified citizen reports, recurring ward/corridor grouping without promoting citizen reports into official findings, multi-filter search, jurisdiction-aware complaint channel routing with national fallback, and redacted printable draft summary generation.
  - `storage.js` — Offline-first `localStorage` draft storage with automatic pre-save redaction and safe in-memory fallback.
  - `NoticeAndDraftSection.jsx` — Applicable dust-control measures guide, authority finder & required documents, and non-submitting local complaint-preparation draft form.
  - `DustMitigationComplianceMonitor.jsx` — Accessible, responsive workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first responsive CSS, `:focus-visible`, `prefers-reduced-motion`, non-color-only status badges, dashed visual separation for unverified citizen reports, and `@media print`.

## Data Provenance & Official Sources (`lastVerifiedAt: 2026-12-27`)

| Source / Portal | Issuing Authority | Jurisdiction | Source URL |
| --- | --- | --- | --- |
| Environment (C&D) Waste Management Rules, 2025 — G.S.R. 219(E) (notified 2025-04-02; effective 2026-04-01) | MoEFCC | National | `https://www.moef.gov.in/uploads/pdf-uploads/pdf_68400a20010e08.34881498.pdf` |
| MoEFCC Official Portal | MoEFCC | National | `https://moef.gov.in/` |
| CPCB Portal | CPCB | National | `https://cpcb.gov.in/` |
| CPCB Air Quality / SAMEER Portal | CPCB | National | `https://airquality.cpcb.gov.in/` |
| C&D Waste Management Rules, 2016 (archived, superseded) | CPCB / MoEFCC | National | `https://cpcb.nic.in/displaypdf.php?id=d2FzdGUvQyZEX3J1bGVzXzIwMTYucGRm` |
| CAQM — NCR Directions & GRAP | CAQM | Regional (NCR) | `https://caqm.nic.in/` |
| DPCC Portal | DPCC | Delhi (NCT) | `https://dpcc.delhi.gov.in/` |
| DPCC Dust Pollution Control Portal | DPCC | Delhi (NCT) | `https://dustcontroldpcc.delhi.gov.in/` |
| MCD Online Services | MCD | Delhi (District/ULB) | `https://mcdonline.nic.in/` |
| MPCB Portal | MPCB | Maharashtra | `https://mpcb.gov.in/` |
| BMC / MCGM Citizen Portal | BMC | Mumbai | `https://portal.mcgm.gov.in/` |
| PMC Portal | PMC | Pune | `https://www.pmc.gov.in/` |
| KSPCB Portal | KSPCB | Karnataka | `https://kspcb.karnataka.gov.in/` |
| BBMP Portal | BBMP | Bengaluru | `https://bbmp.gov.in/` |
| UPPCB Portal | UPPCB | Uttar Pradesh | `https://www.uppcb.com/` |
| Noida Authority Portal | Noida Authority | Noida (UP-NCR) | `https://noidaauthorityonline.in/` |
| Ghaziabad Nagar Nigam Portal | GNN | Ghaziabad (UP-NCR) | `https://onlinegnn.com/` |
| CPGRAMS Public Grievance Portal | DARPG | National | `https://pgportal.gov.in/` |

## Strict Separation Policy: Citizen Reports vs. Official Findings
- **Official records** (`site_notice`, `inspection_record`, `corrective_action`) are displayed separately with verification status, version, issuing authority, and `lastVerifiedAt`.
- **Unverified citizen reports** (`citizen_report`) always resolve to `effectiveStatus: 'unverified'` and `isOfficialFinding: false`. Schema validation rejects any citizen report marked `verified` or `isOfficialFinding: true`.
- The **Recurring Ward & Corridor Tracker** groups linked records for context, but repeated citizen reports **never** promote an issue into a confirmed violation (`confirmedViolation: false`).

## Privacy-Safe Sample Data (`dataKind: 'illustrative_demo'`)
All ward records in `DEMO_WARD_RECORDS` are fictional sample records illustrating:
- `verified`, `stale` (>180 days), `unavailable`, `conflicting`, `incomplete`, `superseded` (`v1` -> `v2`), `revoked`, and `unverified` citizen report states.
- **No live government feed is connected.** No personal identities, real phone numbers, emails, vehicle plates, home addresses, or GPS coordinates are included.
- **No submission or verification claim:** Local complaint-preparation drafts stay in browser storage only, are automatically redacted, and explicitly state they have not been submitted.

## Verification Commands
```bash
npx vitest run src/features/dustMitigationComplianceMonitor src/learn/LearnRoutes.test.jsx
npx eslint src/features/dustMitigationComplianceMonitor src/learn/routes/urban-construction-dust-compliance-monitor.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/dustMitigationComplianceMonitor src/learn/routes/urban-construction-dust-compliance-monitor.js
```
