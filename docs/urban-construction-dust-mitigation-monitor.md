# Urban Construction Dust Mitigation Inspection and Roadside Compliance Monitor (`#6481`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/urban-construction-dust-mitigation-monitor`
  - Registry file: [`src/learn/routes/urban-construction-dust-mitigation-monitor.js`](../src/learn/routes/urban-construction-dust-mitigation-monitor.js) (loaded automatically by `src/learn/LearnRoutes.jsx`; zero edits to shared routing/navigation files such as `src/App.jsx`, `src/components/Navbar.jsx`, `src/pages/Services.jsx`, or `firebase/firestore.rules`).
- **Feature directory:** [`src/features/urbanConstructionDustMonitor/`](../src/features/urbanConstructionDustMonitor/)
  - `schema.js` — Domain enums, strict calendar ISO date validation, HTTPS `.gov.in` / `.nic.in` allowlist, official-source validator, and local observation-note validator enforcing non-submission acknowledgement.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus domain-specific redaction for Indian vehicle registration plates, OTPs, IFSC codes, UPI IDs, bank accounts, embedded complaint references, and GPS coordinates. Raw complaint reference codes are stored masked only (`MCD-2026-4821` → `*********4821`).
  - `catalog.js` — Repository-verified official references (`dataKind: 'official_reference'`), state/department/issue authority channels with explicit national baseline fallback, jurisdiction-tiered dust-control measures, and clearly labeled fictional sample ward records (`dataKind: 'illustrative_demo'`).
  - `translations.js` — Plain-language English (`en`) and Hindi (`hi`) UI copy and civic glossary.
  - `engine.js` — Pure logic for freshness evaluation (`verified`, `effective_later`, `stale`, `revoked`, `superseded`, `conflicting`, `incomplete`, `unavailable`), filtering, health metrics, recurring corridor clustering (strictly separating `unverifiedCitizenReportCount` from official records), state/department authority routing with fallback, and redacted printable plain-text summary generation.
  - `storage.js` — Offline-first browser `localStorage` (`chs_urban_dust_monitor_notes_v1`) with pre-save redaction and safe in-memory fallback.
  - `AuthorityAndMeasuresPanel.jsx` — State/UT, department role, and dust issue finder showing applicable rules, responsible authorities, recommended steps, documents to keep ready, official URLs, and last-verified dates.
  - `IssueAndActionTracker.jsx` — Recurring corridor issues and published corrective-action tracker displaying official inspection/notice/action counts separately from unverified citizen report counts.
  - `UrbanConstructionDustMonitor.jsx` — Accessible, responsive 6-tab workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first styles supporting `:focus-visible`, non-color-only badges, `prefers-reduced-motion`, and `@media print`.

## Verified Official Sources (`dataKind: 'official_reference'`)
Every URL below matches an authoritative HTTPS `.gov.in` or `.nic.in` portal already indexed in Civic Help Setu.

| Reference | Authority | Jurisdiction | URL | Last Verified |
| --- | --- | --- | --- | --- |
| Environment (C&D) Waste Management Rules, 2025 | MoEFCC | All India (effective 2026-04-01) | `https://www.moef.gov.in/uploads/pdf-uploads/pdf_68400a20010e08.34881498.pdf` | 2026-12-25 |
| C&D Waste Management Rules, 2016 (superseded) | CPCB / MoEFCC | All India (historical) | `https://cpcb.nic.in/displaypdf.php?id=d2FzdGUvQyZEX3J1bGVzXzIwMTYucGRm` | 2026-12-25 |
| National Ambient Air Quality Standards (NAAQS) | CPCB | All India | `https://cpcb.nic.in/air-quality-standard/` | 2026-12-25 |
| CPCB Official Portal | CPCB | All India | `https://cpcb.nic.in/` | 2026-12-25 |
| CPGRAMS Public Grievance Portal | DARPG | All India (linked departments) | `https://pgportal.gov.in/` | 2026-12-25 |
| CAQM GRAP Orders Register | CAQM | Delhi NCR | `https://caqm.nic.in/landingpage/pages/grap/grap-orders` | 2026-11-17 |
| CAQM Direction No. 105 (effective 2027-02-01) | CAQM | Delhi NCR | `https://caqm.nic.in/FileUploadDomain/WebsiteDocument/Advisories%20and%20Direction/Directions/cd643599-ccb4-4d54-8a7a-c8dbaa7ccd68.pdf` | 2026-12-26 |
| DPCC Official Portal | DPCC | NCT of Delhi | `https://dpcc.delhigovt.nic.in` | 2026-12-25 |
| Clean Construction Toolkit (§5.1) | Clean Air Asia & DPCC | NCT of Delhi | `https://dustcontroldpcc.delhi.gov.in/Upload/GuidelinesPDF/43/FilePDF_43_935245.pdf#page=21` | 2026-12-26 |
| Delhi Ambient Air Quality Portal | Delhi Environment Dept. | NCT of Delhi | `https://environment.delhi.gov.in/environment/ambient-air-quality` | 2026-12-25 |
| MCD Citizen Grievance Portal | MCD | Delhi / MCD wards | `https://mcdonline.nic.in/citizen/citizen-grievance` | 2026-12-25 |
| MCD Building Department / OBPS | MCD | Delhi / MCD permits | `https://mcdonline.nic.in/obps` | 2026-12-25 |
| Delhi PGMS | Govt. of NCT of Delhi | NCT of Delhi | `https://pgms.delhi.gov.in/` | 2026-12-25 |
| BMC 28-Point Air Pollution Mitigation Guidelines | BMC | Greater Mumbai | `https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Environment/Docs/28%20Points%20Guidelines%20for%20Air%20Pollution%20Mitigation1.pdf` | 2026-12-26 |
| BMC Environment Status Report 2025–26 | BMC | Greater Mumbai | `https://www.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Environment/Docs/BMC%20ENGLISH%20ESR%202025-26.pdf#page=98` | 2026-12-26 |
| MyBMC Complaint Portal | BMC | Greater Mumbai | `https://portal.mcgm.gov.in/complaints` | 2026-12-25 |
| Maharashtra Pollution Control Board (MPCB) | MPCB | Maharashtra | `https://mpcb.gov.in/` | 2026-12-25 |
| BBMP Official Portal | BBMP | Bengaluru | `https://bbmp.gov.in/` | 2026-12-25 |
| Karnataka State Pollution Control Board (KSPCB) | KSPCB | Karnataka | `https://kspcb.karnataka.gov.in/` | 2026-12-25 |
| Greater Chennai Corporation (GCC) Grievance | GCC | Chennai | `https://chennaicorporation.gov.in/gcc/grievance/` | 2026-12-25 |
| TNPCB Helpdesk | TNPCB | Tamil Nadu | `https://www.tnpcb.gov.in/helpdesk.php` | 2026-12-25 |

## Privacy, Provenance & Non-Submission Boundaries
- **No live government integration:** Never claims to submit complaints, issue notices, verify site compliance, or determine violations.
- **Strict separation of reports and findings:** Unverified citizen reports are counted and displayed separately from published inspection records, site notices, and corrective actions — recurring citizen reports never become an official finding.
- **Privacy-safe sample data (`illustrative_demo`):** All ward records in `DEMO_WARD_RECORDS` are fictional samples demonstrating `verified`, `effective_later`, `stale`, `revoked`, `superseded`, `conflicting`, `incomplete`, and `unavailable` states without personal identities, private phone numbers, fines, or unverified SLAs.
- **Automatic redaction & masked references:** Local notes redact PII, secrets, vehicle plates, OTPs, bank/IFSC/UPI details, GPS coordinates, and complaint reference IDs before saving in `localStorage` or printing.

## Relationship to Existing Modules
Leaves existing construction dust modules untouched (`src/features/constructionDustHub/`, `src/pages/ConstructionDustEvidenceGuidePage.jsx`, `src/services/issue1098ConstructionDustAirLogService.js`, `src/services/civicService3590Module.js`) to prevent regressions and merge conflicts.

## Verification Commands
```bash
npx vitest run src/features/urbanConstructionDustMonitor src/learn/LearnRoutes.test.jsx
npx eslint src/features/urbanConstructionDustMonitor src/learn/routes/urban-construction-dust-mitigation-monitor.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/urbanConstructionDustMonitor src/learn/routes/urban-construction-dust-mitigation-monitor.js
```
