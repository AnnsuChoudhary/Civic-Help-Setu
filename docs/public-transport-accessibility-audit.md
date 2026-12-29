# Public Transport Accessibility Audit and Complaint Workflow (`#7285`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/public-transport-accessibility-audit`
  - Registry file: [`src/learn/routes/public-transport-accessibility-audit.js`](../src/learn/routes/public-transport-accessibility-audit.js) (auto-discovered by `src/learn/LearnRoutes.jsx`, so shared files such as `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` remain untouched).
- **Feature directory:** [`src/features/publicTransportAccessibilityAudit/`](../src/features/publicTransportAccessibilityAudit/)
  - `schema.js` — Strict enums and validators for ISO calendar dates, official source entries, local evidence file metadata checks, follow-up records, and contributor gap/correction drafts.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus redaction for OTPs, vehicle plates, PNR/ticket/booking numbers, UDID/disability card IDs, IFSC/UPI, house/flat numbers, bank accounts, and RailMadad/CPGRAMS/CCPD/SCPD/operator reference IDs; also enforces HTTPS-only URLs, share-safe URL stripping, sensitive-filename warnings, and CSV formula-injection neutralization.
  - `catalog.js` — Official statutory and operator portal references (`dataKind: 'official_reference'`), 6 jurisdiction profiles (Delhi NCT, Maharashtra, Karnataka, Tamil Nadu, Kerala, West Bengal) + generic fallback, 6 transport asset types (`station`, `bus`, `bus_stop`, `ticket_counter`, `lift_escalator`, `passenger_info_system`), mapped barrier categories, accessible evidence modalities, follow-up stages, illustrative demo examples, and transparent `illustrative_edge_case` entries demonstrating expired, conflicting, and unavailable conditions.
  - `engine.js` — Pure deterministic functions for source freshness (`>180` days stale, expired, conflicting, unavailable, missing, incomplete, superseded), jurisdiction-aware operator & statutory authority routing (Indian Railways/Kolkata Metro RailMadad 139 override, municipal/PWD curb-ownership overlap, emergency safety hazard alert, immediate travel assistance note), draft validation, accessible evidence readiness checks, complaint brief generation, escalation ladder guidance, sanitized gap report markdown, and safe JSON/CSV exports.
  - `storage.js` — Offline-first `localStorage` persistence with automatic pre-save redaction and safe in-memory fallback when browser storage is blocked or corrupted.
  - `translations.js` — Bilingual plain-language UI copy (`en`, `hi`) and glossary covering RPwD Act 2016, Rule 15 (2017), Harmonised Guidelines 2021, AIS-153 / Bus Body Code, PIS, alt text & audio transcripts, RailMadad 139, SCPD, CCPD, CPGRAMS, and freshness statuses.
  - `WorkflowPanels.jsx` — Accessible UI panels for Audit & Route, Accessible Evidence (metadata-only local check — zero uploads), Complaint Brief, Follow-Up Log, Escalation Ladder, Official Sources & Freshness Audit, Report Gap, and Glossary.
  - `PublicTransportAccessibilityAudit.jsx` — Responsive, keyboard- and screen-reader-accessible workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first styles with `44px` minimum touch targets, `:focus-visible` outlines, non-color-only badges, dark-theme compatibility, `prefers-reduced-motion`, and `@media print`.

## Scope & Safeguards
1. **Independent informational tool:** Civic Help Setu is not affiliated with any government ministry, Indian Railways, metro corporation, bus undertaking, DEPwD, CCPD, or SCPD.
2. **No automatic submission or outcome guarantees:** Drafts stay local in the browser unless the citizen manually copies, downloads, or prints them to submit on an official portal or offline desk.
3. **No sensitive personal data collection:** Free-text fields auto-redact Aadhaar, PAN, phone, email, OTP, GPS coordinates, PNR/ticket numbers, UDID card IDs, bank accounts, and reference numbers. File selection checks metadata (`name`, `type`, `size`) locally only — file bytes are never read, stored, or uploaded.
4. **No invented fees, deadlines, or SLAs:** Whenever a complaint fee, repair timeframe, or statutory SLA is not verified from a primary official notice, the UI explicitly displays *Not verified* and directs the user to confirm on the official portal.

## Assumptions & Limitations
- **Jurisdiction coverage:** Six states/UTs (Delhi NCT, Maharashtra, Karnataka, Tamil Nadu, Kerala, West Bengal) have tailored profiles plus a transparent generic fallback (`Other State / Union Territory`) when operator links are not yet verified.
- **Kolkata Metro nuance:** Kolkata Metro is operated as an Indian Railways zone, so Metro routing in West Bengal directs users to RailMadad (`139`).
- **Bus stop ownership overlap:** At city bus stops, footpaths/curbs, shelters, and bus operations are often split between municipal bodies/PWD, PPP concessionaires, and transport corporations. The workflow flags this transparently instead of guessing a single owner.
- **Illustrative & stale records:** `src-wb-gov` carries `lastVerifiedDate: '2026-03-15'` (`stale`, >180 days before `2026-12-29`) and three entries (`src-edge-expired-retrofit`, `src-edge-conflicting-stop`, `src-edge-unavailable-depot`) carry `dataKind: 'illustrative_edge_case'` to visibly demonstrate transparent handling of expired, conflicting, and unavailable information.
- **HTTP-only operator links omitted:** Legacy HTTP-only grievance portals are intentionally excluded from active links (`https://` only) to preserve transport security and integrity.

## Official Sources Verified (`2026-12-29`)
- **RPwD Act, 2016 (India Code):** `https://www.indiacode.nic.in/handle/123456789/2155`
- **RPwD Rules, 2017 & Rule 15 (DEPwD):** `https://disabilityaffairs.gov.in/content/page/acts--rules.php`
- **Accessible India Campaign / Sugamya Bharat (DEPwD):** `https://disabilityaffairs.gov.in/content/page/sugamya-bharat-abhiyan.php`
- **Court of the CCPD:** `https://ccpdcourt.gov.in/`
- **Harmonised Guidelines 2021 (NIUA/MoHUA):** `https://niua.org/harmonised-guide/`
- **MoRTH (AIS-153 / Bus Body Code framework):** `https://morth.nic.in/`
- **RailMadad (Indian Railways / 139):** `https://railmadad.indianrailways.gov.in/`
- **CPGRAMS (DARPG):** `https://pgportal.gov.in/`
- **Delhi:** DTC (`https://dtc.delhi.gov.in/`), DMRC (`https://www.delhimetrorail.com/`), Delhi SCPD (`https://discomm.delhi.gov.in/`)
- **Maharashtra:** BEST (`https://customercare.bestundertaking.com/`), MMRDA (`https://mmrda.maharashtra.gov.in/`), Maharashtra Commissionerate (`https://sjsa.maharashtra.gov.in/en/commissionerates/commissionerate-for-persons-with-disabilities-maharashtra-state-pune`)
- **Karnataka:** BMTC (`https://mybmtc.karnataka.gov.in/`), BMRCL (`https://english.bmrc.co.in/`), DWDSC (`https://www.dwdsc.karnataka.gov.in/`)
- **Tamil Nadu:** MTC (`https://www.mtcbus.tn.gov.in/`), CMRL (`https://chennaimetrorail.org/customer-care-feedback-grievance-form/`), TN Commissionerate (`https://www.scd.tn.gov.in/`)
- **Kerala:** KMRL (`https://kochimetro.org/`), Kerala SCPD (`https://www.scpwd.kerala.gov.in/`)
- **West Bengal (flagged stale >180d):** `https://wb.gov.in/`

## Data-Update & Verification Process
1. Review every official source in `catalog.js` at least once every **180 days** (or immediately after a Gazette/portal notification change).
2. Confirm the URL resolves over `https://` to an official government or transport operator domain, then update `lastVerifiedDate` and `dataStatus` (`verified`, `stale`, `expired`, `conflicting`, `unavailable`, `superseded`, or `incomplete`).
3. Never silently delete caveats or guess replacement URLs; if an authority link breaks or moves, set `dataStatus: 'unavailable'` or `'stale'` and clear unverified links.
4. Contributors can use Tab 7 (*Report Gap*) to generate a sanitized issue report without personal data.
5. Bump `WORKFLOW_META.ruleVersion` and re-run all verification commands below.

## Verification Commands
```bash
npx vitest run src/features/publicTransportAccessibilityAudit src/learn/LearnRoutes.test.jsx
npx eslint src/features/publicTransportAccessibilityAudit src/learn/routes/public-transport-accessibility-audit.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/publicTransportAccessibilityAudit src/learn/routes/public-transport-accessibility-audit.js
npm run build
```
