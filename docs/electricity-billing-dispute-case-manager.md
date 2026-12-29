# Electricity Billing Dispute and Meter Testing Case Manager (`#7283`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/electricity-billing-dispute-case-manager`
  - Route registry file: [`src/learn/routes/electricity-billing-dispute-case-manager.js`](../src/learn/routes/electricity-billing-dispute-case-manager.js) (auto-discovered by `src/learn/LearnRoutes.jsx`; zero shared files such as `src/App.jsx`, `Navbar.jsx`, or `package.json` were modified).
- **Feature directory:** [`src/features/electricityBillingDisputeCaseManager/`](../src/features/electricityBillingDisputeCaseManager/)
  - `schema.js` — Strict constants, enums, ISO calendar date validation (rejects impossible dates like `2026-02-30`), HTTPS-only URL validation, bill-comparison input validator, local case-log validator, correction-draft validator, and catalog source contract validator.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus electricity-specific redaction for CA/K/IVRS/consumer/meter/USC numbers, CGRF/Ombudsman/DISCOM docket IDs, OTPs, UPI handles, IFSC codes, house/flat numbers, and long numeric IDs; also enforces HTTPS-only links, query-string stripping, and CSV formula-injection neutralization.
  - `catalog.js` — Verified official sources (`OFFICIAL_SOURCES`), 9 State/UT profiles + explicit `other_state_fallback` (`STATE_PROFILES`), DISCOM routing entries, 7 dispute tracks (including Sec. 126/127 and Sec. 135 diversion), sourced statutory deadline rules, evidence checklist items, plain-language glossary, one intentionally stale portal record (`src-mvvnl-up`), and 4 explicit illustrative edge-case records (`superseded`, `conflicting`, `unavailable`, `missing`).
  - `engine.js` — Pure deterministic functions for source freshness evaluation, bill comparison & Sec. 56(1) proviso deposit-under-protest cap, Sec. 56(1) 15-clear-day notice check, Sec. 56(2) 2-year arrear limitation check, jurisdiction/DISCOM/statutory-track routing, transparent deadline date calculation, side-by-side State comparison, redacted preparation-note generation, sanitized CSV/JSON exports, and contributor correction-draft generation.
  - `storage.js` — Offline-first `localStorage` (`chs_elec_billing_case_v1`) with automatic pre-save redaction and in-memory fallback when browser storage is blocked.
  - `translations.js` — Plain-language English (`en`) and Hindi (`hi`) UI copy.
  - `CasePanels.jsx` — Accessible panels for Routing & Deadlines, Bill Comparison, Evidence Checklist & Redacted Draft, CGRF Escalation & Local Case Log, Side-by-Side State Comparison, Sources & Gap Report Builder, and Glossary.
  - `ElectricityBillingDisputeCaseManager.jsx` — Main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`) with keyboard-navigable ARIA tabs (`ArrowLeft`, `ArrowRight`, `Home`, `End`), live-region feedback, offline detection, and language toggle.
  - `workspace.css` — Mobile-first responsive CSS with `:focus-visible`, 44px minimum touch targets, non-color-only status badges, `prefers-reduced-motion`, and `@media print`.
  - Tests: `engine.test.js`, `privacyAndSchema.test.js`, `ElectricityBillingDisputeCaseManager.test.jsx`, `ElectricityBillingDisputeCaseManager.ssr.test.jsx`.

## Assumptions & Safeguards
1. **Independent informational civic tool only:** Not affiliated with the Ministry of Power, any SERC/JERC, CGRF, Electricity Ombudsman, or DISCOM. Does not submit complaints on a citizen's behalf, guarantee outcomes, or collect personal data.
2. **Exact statutory safeguards (zero invented rules):**
   - **Deposit under protest (Electricity Act, 2003 Sec. 56(1) Proviso):** Exact statutory cap is computed ONLY when all 6 preceding monthly paid amounts are supplied, as `min(sumClaimed, averagePaidPreceding6Months)`. Partial histories transparently show a gap instead of guessing.
   - **Two-year limitation (Electricity Act, 2003 Sec. 56(2)):** Flags potential bar only when first-due date exceeds 730 days AND continuity is marked not continuously shown; otherwise highlights the continuity exception or advises checking bill history.
   - **Jurisdiction diversion (UPPCL v. Anis Ahmad, (2013) 8 SCC 491):** Disputes involving **Sec. 126/127** (unauthorised use assessment; 50% pre-deposit on appeal) and **Sec. 135** (theft/tampering; Special Court) are explicitly routed away from CGRF and Consumer Commissions.
   - **Prepaid smart meters (Rule 9(3)):** Automated zero-balance shut-off is flagged as distinct from a formal Sec. 56(1) disconnection.
3. **No invented fees or copied State rules:** Meter-testing rupee fees, unverified Ombudsman filing windows (e.g., Karnataka, Gujarat, West Bengal, Rajasthan, Odisha, Maharashtra), and unprofiled States/UTs (`other_state_fallback`) are explicitly marked unverified/unavailable instead of guessing or substituting another State's regulations.
4. **Transparent conflict & staleness records:**
   - `src-mvvnl-up` carries `lastVerifiedDate: '2026-04-10'` (`>180 days` before `2026-12-29`) to exercise live stale-source flagging.
   - `src-derc-delhi` and `src-merc-mh` explicitly flag the 60-day legacy CGRF ceiling versus Central Rules 2020 Rule 15(2) 45-day ceiling.
   - Four `dataKind: 'illustrative_edge_case'` entries (`src-edge-superseded-rule`, `src-edge-conflicting-cgrf`, `src-edge-unavailable-fee-pdf`, `src-edge-missing-state`) demonstrate explicit handling of superseded, conflicting, unavailable, and missing records.
5. **No live utility integration:** All calculations and case logs execute strictly client-side in the browser; no external API calls are made.
6. **Calendar-day arithmetic note:** Deadline estimates add UTC calendar days from the entered trigger date and do not model State public-holiday calendars or working-day exclusions.

## Data-Update & Maintenance Process
1. **Review cadence:** Re-verify official SERC/JERC, Ministry of Power, and DISCOM URLs, Supply Code clauses, and CGRF/Ombudsman timelines every **90–180 days**. Update `lastVerifiedDate`, `dataStatus`, and `GUIDE_META.ruleVersion` in `catalog.js`.
2. **Adding or completing a State/UT profile:**
   - Confirm exact current regulation text and clause references directly on the State SERC official `https://` website.
   - Add/update entries in `OFFICIAL_SOURCES` with `authority`, `jurisdiction`, `ruleLayer`, `clauseRef`, `sourceUrl` (`https://` only or `null`), `publishedDate` (if known), `lastVerifiedDate`, and `dataStatus`.
   - Update `STATE_PROFILES` and record any remaining unverified items inside `unverifiedGaps`.
   - Add tests in `engine.test.js` covering new jurisdiction differences and run `privacyAndSchema.test.js` to verify contract invariants.
3. **Handling broken, expired, or conflicting sources:**
   - Never silently delete caveats or guess replacement URLs. Mark `dataStatus` as `stale`, `expired`, `conflicting`, `superseded`, or `unavailable` (with `sourceUrl: null` when unavailable).
   - Contributors can generate a sanitized local JSON gap draft in the **Sources & Gaps** tab.

## Official Sources Reviewed (`2026-12-29`)
- Electricity Act, 2003 (Sections 42, 47, 56, 126, 127, 135, 152–154): `https://www.indiacode.nic.in/`
- Supreme Court (*U.P. Power Corporation Ltd. v. Anis Ahmad*, (2013) 8 SCC 491): `https://www.sci.gov.in/`
- Ministry of Power — Electricity (Rights of Consumers) Rules, 2020 & Amendment Rules, 2024 (`2024-02-22`): `https://powermin.gov.in/`
- Delhi: DERC (`https://www.derc.gov.in/`), Electricity Ombudsman Delhi (`https://electricityombudsmandelhi.co.in/`), BSES Delhi (`https://www.bsesdelhi.com/`), Tata Power-DDL (`https://www.tatapower-ddl.com/`)
- Maharashtra: MERC (`https://merc.gov.in/`), MSEDCL (`https://www.mahadiscom.in/`)
- Tamil Nadu: TNERC (`https://www.tnerc.gov.in/`), TNPDCL CGRF Guidelines (`https://www.tnebltd.gov.in/cgrfonline/guidelines.xhtml`)
- Uttar Pradesh: UPERC (`https://www.uperc.org/`), MVVNL (`https://www.mvvnl.in/`, flagged stale)
- Partial Profiles: KERC (`https://kerc.karnataka.gov.in/`), BESCOM (`https://www.bescom.co.in/`), GERC (`https://gercin.org/`), WBERC (`https://wberc.gov.in/`), RERC (`https://rerc.rajasthan.gov.in/`), OERC (`https://www.orierc.org/`)

## Verification Commands
```bash
npx vitest run src/features/electricityBillingDisputeCaseManager src/learn/LearnRoutes.test.jsx
npx eslint src/features/electricityBillingDisputeCaseManager src/learn/routes/electricity-billing-dispute-case-manager.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/electricityBillingDisputeCaseManager src/learn/routes/electricity-billing-dispute-case-manager.js
npm run build
```
