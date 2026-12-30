# Emergency Help Desk Multilingual Interpretation Access Directory (`#8045`)

## Route & Isolated Architecture
- **Auto-discovered route:** `/learn/emergency-help-desk-multilingual-directory`
  - Route registry file: [`src/learn/routes/emergency-help-desk-multilingual-directory.js`](../src/learn/routes/emergency-help-desk-multilingual-directory.js) (auto-discovered by `src/learn/LearnRoutes.jsx` so shared files like `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` remain untouched).
- **Feature directory:** [`src/features/emergencyHelpDeskMultilingualDirectory/`](../src/features/emergencyHelpDeskMultilingualDirectory/)
  - `catalog.js` — Official government reference portals (`dataKind: 'official_reference'`), multilingual language registry (English, Hindi, Bengali, Odia, Malayalam, Assamese, Tamil, Telugu, Marathi, Kannada, Indian Sign Language / ISL with native scripts & transliteration aliases), jurisdiction profiles, privacy-safe directory records (`verified`, `conflicting`, `unconfirmed`, `stale`, `unavailable`, `incomplete`), citizen steps, and plain-language glossary.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` and masks phone/landline/toll-free numbers, emails/UPI handles, Aadhaar/PAN/UDID IDs, OTPs, and control-room memo references (`ERSS-`, `DEOC-`, `SEOC-`, `SDMA-`, `DDMA-`, `CORR-`, etc.) before local save or export.
  - `schema.js` — Strict calendar ISO date validation, official source validator, help-desk record validator (including channel, language overlap, text-alternative URL, and conflict completeness checks), and accessible inline correction-draft validator.
  - `engine.js` — Pure transliteration-aware search (`normalizeSearchText`, `foldTransliteration`, `matchLanguageCodes`), language-first filtering, text-alternative checks for voice channels, freshness & stale-linked-source propagation (`>14d` aging / `>30d` stale for records; `>90d` aging / `>180d` stale for statutory sources), authority routing, dataset audit, printable plain-text brief, and FNV-1a checksum-tagged local correction packet (`submissionState: 'NOT_SUBMITTED_LOCAL_ONLY'`).
  - `storage.js` — Offline-first `localStorage` persistence with mandatory pre-save PII redaction and safe in-memory fallback (SSR/private mode/quota errors).
  - `CorrectionWorkflow.jsx` — Accessible local-only correction draft builder with live PII redaction previews, masked reference codes, inline `aria-invalid`/`aria-describedby` errors, and official portal hand-off links.
  - `EmergencyHelpDeskMultilingualDirectory.jsx` — Responsive, low-bandwidth, keyboard-accessible tabbed directory reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`), plus explicit stale-data and unavailable-source states.
  - `workspace.css` — Scoped `.ehmd-*` styling with light/dark CSS variable support, `:focus-visible` outlines, `@media (prefers-reduced-motion: reduce)`, mobile layout, and `@media print`.

## Official Government Sources (`dataKind: 'official_reference'`)
| Source | Owner | Jurisdiction | URL | Last Verified |
| --- | --- | --- | --- | --- |
| Emergency Response Support System (ERSS — 112) | Ministry of Home Affairs (MHA) | National | `https://112.gov.in/` | 2026-12-27 |
| National Disaster Management Authority (NDMA) | NDMA, Government of India | National | `https://ndma.gov.in/` | 2026-12-27 |
| MHA Disaster Management Division (NDM India) | Ministry of Home Affairs | National | `https://ndmindia.mha.gov.in/` | 2026-12-27 |
| SACHET — Common Alerting Protocol (CAP) Portal | NDMA / DoT | National | `https://sachet.ndma.gov.in/` | 2026-12-27 |
| National Disaster Response Force (NDRF) | NDRF, MHA | National | `https://ndrf.gov.in/` | 2026-12-27 |
| DEPwD — Harmonised Accessibility Guidelines (2021) | DEPwD, GoI | National | `https://depwd.gov.in/en/document/harmonised-guidelines-standards-for-universal-accessibility-in-india-2021/` | 2026-12-27 |
| Odisha SDMA (OSDMA) — Emergency Contacts | OSDMA | State — Odisha | `https://www.osdma.org/emergency-contacts/` | 2026-12-27 |
| Kerala SDMA (KSDMA) | KSDMA | State — Kerala | `https://sdma.kerala.gov.in/` | 2026-12-27 |
| Assam SDMA (ASDMA) | ASDMA | State — Assam | `https://asdma.assam.gov.in/` | 2026-12-27 |
| CPGRAMS Public Grievance Portal | DARPG, GoI | National | `https://pgportal.gov.in/` | 2026-12-27 |
| National Portal of India — States & UTs | NIC, GoI | National | `https://www.india.gov.in/official-website-states-and-union-territories` | 2026-12-27 |

## Source Ownership & Update Process
1. **Official ownership:** Primary factual authority stays with MHA/ERSS, NDMA/SACHET, DEPwD, DARPG, and the respective State Disaster Management Authority (SDMA) / District Emergency Operations Centre (DEOC).
2. **Update cadence:**
   - Operational control-room language and channel notes should be reviewed every **14 days** (flagged stale after **30 days**).
   - National statutory/framework source entries should be reviewed every **90 days** (flagged stale after **180 days**).
3. **Handling conflicts & unconfirmed interpretation:**
   - When two official sources disagree (hours, language shifts, SMS/web routing), keep `status: 'conflicting'` and list both source values with dates and a safe verification note — never silently overwrite one source with the other.
   - When interpreter staffing, dialect coverage, or ISL video relay is not confirmed by a cited official source, mark `interpretationStatus: 'unconfirmed'` and place those languages in `unconfirmedLanguages`.
4. **Submitting corrections:** Citizens and officials can draft redacted correction packets in the Correction Workflow tab and verify/submit official updates via the linked authority portal or CPGRAMS (`https://pgportal.gov.in/`) for non-emergency directory errors. Repository maintainers review PRs touching `catalog.js` against live official URLs before updating `lastVerifiedAt`.

## Privacy Safeguards & Limitations
- **Data minimisation:** All illustrative records omit personal names, private phone numbers, emails, IDs, and case notes. User-entered correction drafts undergo live regex redaction and are saved strictly locally (`submissionState: 'NOT_SUBMITTED_LOCAL_ONLY'`).
- **Known limitations:**
  - Does not dispatch emergency calls, SMS, or rescue requests.
  - Does not query live government control-room APIs or confirm real-time interpreter shift availability.
  - Illustrative district records (`dataKind: 'illustrative_demo'`) demonstrate UI states (`conflicting`, `unconfirmed`, `stale`, `unavailable`) without inventing local phone numbers or response timelines.
  - Transliteration folding covers common Romanized spellings and native scripts for the 11 listed languages; less common dialect names may still need manual English/ISO selection.

## Verification Commands
```bash
npx vitest run src/features/emergencyHelpDeskMultilingualDirectory src/learn/LearnRoutes.test.jsx
npx eslint src/features/emergencyHelpDeskMultilingualDirectory src/learn/routes/emergency-help-desk-multilingual-directory.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/emergencyHelpDeskMultilingualDirectory src/learn/routes/emergency-help-desk-multilingual-directory.js
npm run build
```
