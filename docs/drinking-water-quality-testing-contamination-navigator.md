# Drinking Water Quality Testing and Contamination Response Navigator (`#7281`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/drinking-water-quality-testing-contamination-navigator`
  - Registry file: [`src/learn/routes/drinking-water-quality-testing-contamination-navigator.js`](../src/learn/routes/drinking-water-quality-testing-contamination-navigator.js) (auto-discovered by `src/learn/LearnRoutes.jsx`, leaving `src/App.jsx`, navigation, and all existing water features untouched).
  - Companion existing tools cross-linked from Tab 8:
    - `/learn/drinking-water-quality-navigator`
    - `/learn/drinking-water-lab-report-provenance`
- **Feature directory:** [`src/features/drinkingWaterTestingNavigator/`](../src/features/drinkingWaterTestingNavigator/)
  - `schema.js` — Schema constants, `DEFAULT_REFERENCE_DATE`, strict ISO calendar-date checks, and validators for sources, local report entries, and correction drafts.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`, adds water-utility/sample/complaint/consumer ID redaction (plus OTP, IFSC, UPI, vehicle plates, flat/door numbers, and account numbers), `detectSensitivePatterns`, HTTPS-only URL enforcement, share-safe URL stripping, and CSV formula-injection neutralization.
  - `catalog.js` — Official national/international/state source references (`dataKind: 'official_reference'`), 12 state/UT authority profiles + generic fallback, 4 lab pathways, 5 parameter-specific sample-handling protocols, IS 10500:2012 reference table with Amendment No. 1 conflict notes, evidence checklist, escalation ladder, and 3 explicit `illustrative_edge_case` entries (`unavailable`, `conflicting`, `expired`).
  - `engine.js` — Pure workflow logic for source freshness (`>180 days` stale, `121–180 days` review soon, missing/future/unavailable/conflicting/expired), jurisdiction routing (urban vs rural JJM vs tanker vs school/anganwadi vs private society), health-emergency `112`/`108`/`104` signposting, lab ranking, sample-handling cautions (sodium thiosulfate, 6h/24h at 4 °C, first-draw lead, on-site DPD chlorine), conservative advisory guidance (blocking boiling advice for chemical risks), redacted complaint/correction drafts, and sanitized JSON/CSV exports.
  - `storage.js` — Offline-first `localStorage` persistence (`chs_drinking_water_testing_nav_v1`) with automatic pre-save redaction and in-memory fallback when browser storage is blocked.
  - `translations.js` — Bilingual (`en`, `hi`) UI copy and plain-language water-quality glossary.
  - `NavigatorPanels.jsx` — Accessible panels for labs & fees, sample handling, IS 10500 & advisories, draft & escalation, local report/response log, source provenance directory, and gap reporting + glossary.
  - `DrinkingWaterTestingNavigator.jsx` — Responsive, keyboard-accessible main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first `dwt-*` styles with `:focus-visible`, 44px minimum touch targets, non-color-only badges, `prefers-reduced-motion`, table overflow handling, and `@media print`.

## Assumptions & Limitations
1. **Independent informational guide:** Civic Help Setu is not affiliated with BIS, Ministry of Jal Shakti/DDWS, JJM, NABL, MoHUA/CPHEEO, CPCB, MoHFW/IDSP, any State Water Board, or municipality. Nothing entered here is submitted externally, and no reading certifies water safe or diagnoses illness.
2. **No invented fees, helplines, or SLAs:** Only helpline `1916` for DJB (Delhi) and BMC (Mumbai) is listed as verified from existing repo references. Other state helplines, lab testing fees, report turnaround times, and tribunal/legal filing fees are explicitly flagged *"Not verified here — confirm directly with the official authority/lab"*.
3. **IS 10500:2012 Amendment No. 1 conflict transparency:** Third-party summaries and older copies (including legacy tables) list **Arsenic** permissible limit as `0.05 mg/L` and **Iron** acceptable limit as `0.3 mg/L`, whereas **BIS Amendment No. 1 (June 2015)** revised Arsenic to *"No relaxation"* (`0.01 mg/L` max) and Iron acceptable limit to `1.0 mg/L`. Both entries display explicit conflict/amendment warnings directing users to verify the latest consolidated standard at `standards.bis.gov.in`.
4. **No live monitoring or alert ingestion:** This navigator does not mirror live JJM-WQMIS test feeds, NABL certificate statuses, or active municipal boil-water notices.
5. **Illustrative edge cases:** Three catalog records (`src-unavailable-legacy-lab`, `src-conflicting-is10500-amendment`, `src-expired-seasonal-advisory`) are explicitly labelled `dataKind: 'illustrative_edge_case'` to demonstrate transparent handling of unavailable links, conflicting standards, and expired notices.
6. **UP Jal Nigam stale marker:** `src-upjn` carries `lastVerifiedDate: '2026-04-02'` to visibly surface the `>180 days` stale warning relative to `2026-12-29` and prompt re-verification.
7. **Boiling limitation:** Boiling only reduces microbial risk; it does NOT remove arsenic, lead, fluoride, nitrate, pesticides, or industrial chemicals (and can concentrate them).

## Official Sources Reviewed (`2026-12-29`)
- BIS Standards & Services: `https://standards.bis.gov.in/`, `https://services.bis.gov.in/`
- JJM-WQMIS Public Reports & User Manual: `https://ejalshakti.gov.in/WQMIS/Main/report`, `https://ejalshakti.gov.in/WQMIS/Home/DownloadUserManualPDF`
- JJM WQMS Framework & Guidelines: `https://jaljeevanmission.gov.in/sites/default/files/guideline/WQMS-Framework.pdf` (`2022-01-05`), `https://jaljeevanmission.gov.in/guidelines?page=1`
- PIB Press Release (NABL-accredited labs, PRID 2198887): `https://www.pib.gov.in/PressReleasePage.aspx?PRID=2198887&lang=1&reg=3` (`2025-12-04`)
- NABL Directory: `https://nabl-india.org/`
- MoHUA / CPHEEO: `https://mohua.gov.in/`
- CPCB: `https://cpcb.gov.in/`
- MoHFW / NCDC / IHIP: `https://ncdc.mohfw.gov.in/`, `https://ihip.mohfw.gov.in/`
- CPGRAMS & NGT: `https://pgportal.gov.in/`, `https://greentribunal.gov.in/`
- WHO & CDC terminology reference: `https://www.who.int/`, `https://www.cdc.gov/water-emergency/about/drinking-water-advisories-an-overview.html/` (`2024-09-16`)
- State/City Boards: DJB (`delhijalboard.delhi.gov.in`), BMC (`portal.mcgm.gov.in`), MJP (`mjp.maharashtra.gov.in`), BWSSB (`bwssb.gov.in`), CMWSSB (`chennaimetrowater.tn.gov.in`), TWAD (`twadboard.tn.gov.in`), HMWSSB (`hyderabadwater.gov.in`), PHED Rajasthan (`phedwater.rajasthan.gov.in`), UP Jal Nigam Rural (`upjn.co.in`, flagged stale), KWA (`kwa.kerala.gov.in`), GWSSB (`gwssb.gujarat.gov.in`), WB PHED (`wbphed.gov.in`), WATCO Odisha (`watcoodisha.in`), MP PHED (`mpphed.nic.in`).

## Data-Update & Maintenance Process
1. Re-verify official HTTPS links, BIS IS 10500 amendment status, and state authority portals every **90–180 days**; update `lastVerifiedDate`, `dataStatus`, and `GUIDE_META.ruleVersion` in `catalog.js`.
2. When a URL goes offline, conflicts, or expires, keep it visible with `dataStatus` set to `'unavailable'`, `'conflicting'`, `'expired'`, or `'stale'` instead of inventing replacement links, fees, or timelines.
3. Use Tab 8 (*Report Gap & Glossary*) to prepare a sanitized issue description with zero personal data.
4. Re-run tests, ESLint, security lint, and production build before opening a pull request.

## Verification Commands
```bash
npx vitest run src/features/drinkingWaterTestingNavigator src/learn/LearnRoutes.test.jsx
npx eslint src/features/drinkingWaterTestingNavigator src/learn/routes/drinking-water-quality-testing-contamination-navigator.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/drinkingWaterTestingNavigator src/learn/routes/drinking-water-quality-testing-contamination-navigator.js
npm run build
```
