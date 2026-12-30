# Urban Flooding and Waterlogging Multi-Agency Grievance Guide (`#7280`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/urban-flooding-waterlogging-multi-agency-grievance-guide`
  - Registry file: [`src/learn/routes/urban-flooding-waterlogging-multi-agency-grievance-guide.js`](../src/learn/routes/urban-flooding-waterlogging-multi-agency-grievance-guide.js)
  - Discovered automatically by `src/learn/LearnRoutes.jsx` without modifying shared files (`src/App.jsx`, `Navbar.jsx`, `RouteMetadata.jsx`, `Services.jsx`, or `src/locales/*.json`).
- **Feature directory:** [`src/features/urbanFloodingGrievanceGuide/`](../src/features/urbanFloodingGrievanceGuide/)
  - `schema.js` — Strict validators for ISO dates, 24-hour clock times, HTTPS `.gov.in` / `.nic.in` URLs without credentials, source records, evidence log inputs, and correction reports.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`; adds extra redaction for UPI/IFSC/bank strings, OTP/secrets, vehicle plates, flat/house numbers, live complaint/consumer numbers, and labeled names; strips disallowed upload keys; provides CWE-1236 formula-safe CSV escaping.
  - `catalog.js` — Official statutory and municipal references (`dataKind: 'official_reference'`), 5 issue types (`blocked_drain`, `road_flooding`, `electrical_hazard`, `recurring_waterlogging`, `multi_agency_overlap`), 6 corridor/jurisdiction layers (including `unsure_jurisdiction`), emergency triggers and helplines (`112`, `1077`, `1070`, `1912` note, `1033`), 9 jurisdiction profiles (`IN`, `MH`, `DL` `[CONFLICT]`, `KA`, `TN`, `TS`, `WB` `[OUTDATED]`, `UP` `[INCOMPLETE]`, `OTHER` `[INCOMPLETE]`), adaptive safe checklist, 4-step escalation ladder, and labeled illustrative edge-case records (`dataKind: 'illustrative_demo'`).
  - `engine.js` — Pure deterministic logic for 180-day freshness checks, emergency-vs-routine triage, multi-agency coordination routing, normalized locality repeat-complaint pattern detection, redacted escalation packet drafting, TXT/JSON/CSV exports, and PII-blocked local correction drafts.
  - `storage.js` — Consent-gated `localStorage` draft persistence (`chs_urban_flooding_grievance_guide_v1`) with zero writes prior to explicit opt-in, automatic pre-save redaction, one-click withdrawal & purge, and safe in-memory fallback.
  - `translations.js` — Plain-language English (`en`) and Hindi (`hi`) UI copy plus plain-language civic/monsoon glossary.
  - `GuidePanels.jsx` — Accessible modular panels (`StatusBadge`, `ProvenanceMeta`, `SafeChecklistPanel`, `EvidenceLogPanel`, `RepeatEscalationPanel`, `SourcesPanel`, `CorrectionReportPanel`, `GlossaryPanel`).
  - `UrbanFloodingGrievanceGuide.jsx` — Responsive, keyboard-accessible workflow reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first scoped styles (`.ufg-*`), non-color-only text status badges, `:focus-visible` outlines, >=44px touch targets, `prefers-reduced-motion`, and `@media print`.

## Assumptions & Explicit Non-Claims
1. **Independent informational resource:** Civic Help Setu is NOT affiliated with NDMA, IMD, MoHUA, CEA, any State Government, DISCOM, or Municipal Corporation. Nothing entered here is submitted on a citizen's behalf.
2. **No invented fees or SLAs:** Routine civic complaint fees, citizen-charter response deadlines, and CGRF/Ombudsman filing fees/timelines vary by ULB and State Electricity Regulatory Commission (SERC). Unverified values are explicitly marked *"Not verified — confirm locally"*.
3. **No universalised helplines:** `112` is pan-India ERSS; `1070`, `1077`, and `1912` are commonly assigned across many states/DISCOMs but are explicitly annotated *"verify locally / confirm on your bill"*.
4. **No live status or sensor integration:** This guide uses static official references reviewed on `2026-12-29` and does not fetch live weather alerts, drainage telemetry, or complaint status.
5. **Illustrative sample records:** Two source records (`src-dl-overlap-conflict`, `src-illustrative-unavailable`) and two sample evidence log rows (`demo-log-1`, `demo-log-2`) are explicitly tagged `dataKind: 'illustrative_demo'` (`[ILLUSTRATIVE]`) to demonstrate transparent handling of conflicts, unavailable schedules, and repeat-flooding detection.
6. **Automatic staleness demonstration:** `src-wb-portal` carries `lastVerifiedAt: '2026-03-10'` to visibly demonstrate automatic `>180 days` promotion to `[OUTDATED]` relative to `2026-12-29`.
7. **Safety first:** Citizens are explicitly advised never to wade into floodwater near electrical poles, feeder pillars, transformers, or open manholes solely to read IDs or document conditions.

## Data-Update & Source Maintenance Process
1. **Required schema fields:** Every entry in `OFFICIAL_SOURCES` must pass `validateSourceRecord()` (`id`, `title`, `authority`, HTTPS `.gov.in` / `.nic.in` `sourceUrl`, ISO `lastVerifiedAt`, `geography`, `ruleVersion`, `tier`, `freshnessState`, and `dataKind`).
2. **180-day review window:** `evaluateSourceStatus()` automatically promotes any `verified` record older than **180 days** from the reference date to `[OUTDATED]`.
3. **Missing, conflicting, or unavailable values:**
   - Missing local ULB fees/timelines/helplines -> set `freshnessState: 'incomplete'` (`[INCOMPLETE]`).
   - Overlapping/conflicting agency directives -> set `freshnessState: 'conflicting'` (`[CONFLICT]`).
   - Unreachable schedules/PDFs -> set `freshnessState: 'unavailable'` (`[UNAVAILABLE]`).
   - Demo/example records -> set `dataKind: 'illustrative_demo'` (`[ILLUSTRATIVE]`).
4. **Correction workflow:** Contributors can generate an unsent, PII-blocked JSON draft in Tab **6. Report Gap** and submit a GitHub issue or pull request updating `src/features/urbanFloodingGrievanceGuide/catalog.js`.
5. **After any update:** Re-verify the live HTTPS `.gov.in` / `.nic.in` portal, update `lastVerifiedAt` and `ruleVersion`, and run the verification commands below.

## Official Sources Reviewed (`2026-12-29`)
- NDMA Urban Flooding Guidelines: `https://ndma.gov.in/`
- SACHET National Disaster Alert Portal (CAP): `https://sachet.ndma.gov.in/`
- IMD Severe Weather Warnings (Mausam): `https://mausam.imd.gov.in/`
- MoHUA / CPHEEO Storm Water Drainage Manual (2019): `https://mohua.gov.in/`
- Central Electricity Authority (Safety Regulations, 2023): `https://cea.nic.in/`
- Ministry of Power (Electricity Act, 2003 / CGRF & Ombudsman): `https://powermin.gov.in/`
- NHAI (Highway Helpline `1033`): `https://nhai.gov.in/`
- CPGRAMS (DARPG): `https://pgportal.gov.in/`
- National Consumer Helpline (`1915`): `https://consumerhelpline.gov.in/`
- BMC / MCGM Disaster Management (`1916`): `https://dm.mcgm.gov.in/`
- PMC (`https://www.pmc.gov.in/`), PCMC (`https://www.pcmcindia.gov.in/`)
- MCD (`https://mcdonline.nic.in/`), Delhi PWD (`https://pwddelhi.gov.in/`)
- Karnataka IPGRS (`https://ipgrs.karnataka.gov.in/`), Bengaluru Urban (`https://bengaluruurban.nic.in/`)
- Greater Chennai Corporation (`https://chennaicorporation.gov.in/`), TANGEDCO/TNEB (`https://www.tnebltd.gov.in/`)
- GHMC (`https://www.ghmc.gov.in/`), West Bengal Portal (`https://wb.gov.in/`, flagged `[OUTDATED]`), Uttar Pradesh Portal (`https://up.gov.in/`, flagged `[INCOMPLETE]`)

## Privacy Safeguards
- Zero file/photo/video/audio uploads; disallowed upload keys stripped recursively.
- Zero server submission or external telemetry; all triage, logging, and export run locally.
- Consent-gated `localStorage` persistence with automatic pre-save redaction and one-click purge on withdrawal.

## Verification Commands
```bash
npx vitest run src/features/urbanFloodingGrievanceGuide src/learn/LearnRoutes.test.jsx
npx eslint src/features/urbanFloodingGrievanceGuide src/learn/routes/urban-flooding-waterlogging-multi-agency-grievance-guide.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/urbanFloodingGrievanceGuide src/learn/routes/urban-flooding-waterlogging-multi-agency-grievance-guide.js
npm run build
```
