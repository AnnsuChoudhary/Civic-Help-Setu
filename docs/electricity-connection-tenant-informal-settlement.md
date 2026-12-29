# Electricity Connection Guide for Tenants & Informal Settlement Residents (`#7284`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/electricity-connection-tenant-informal-settlement`
  - Registry file: [`src/learn/routes/electricity-connection-tenant-informal-settlement.js`](../src/learn/routes/electricity-connection-tenant-informal-settlement.js) (auto-discovered by `src/learn/LearnRoutes.jsx`; no shared files such as `src/App.jsx`, `Navbar.jsx`, or `package.json` were modified).
- **Feature directory:** [`src/features/electricityConnectionTenantInformalSettlement/`](../src/features/electricityConnectionTenantInformalSettlement/)
  - `schema.js` — Strict constants, enums, and validators (ISO calendar dates rejecting impossible dates like `2026-02-30`, HTTPS URLs, navigator inputs, local follow-up entries, and correction drafts).
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus extra redaction for OTPs, electricity consumer/CA/K/IVRS/meter numbers, CGRF/Ombudsman/DISCOM reference IDs, UPI, IFSC, house/flat/jhuggi/survey numbers, and long numeric IDs; also provides HTTPS-only URL filtering and CSV formula-injection neutralization.
  - `catalog.js` — Verified official references (`dataKind: 'official_reference'`), 9 State/UT profiles + explicit `other_state_fallback`, occupancy document matrix strictly tagged by verification status, legal-vs-practice comparison table, CEA 2023 safety checklist, CGRF/Ombudsman grievance ladder, plain-language glossary, and illustrative edge-case records (`superseded`, `conflicting`, `unavailable`, `missing`).
  - `engine.js` — Pure deterministic logic for source freshness (`>180 days` stale detection, missing dates, future-date anomaly, non-HTTPS URL blocking), timeline resolution (2024 Amendment Rules `3/7/15/30` days vs 2020 baseline `7/15/30` days vs Act Sec. 43(1) 1-month cap vs mains-extension/un-electrified hamlet provisos), verified-only document filtering, jurisdiction side-by-side comparison, redacted preparation-note generation, sanitized CSV/JSON exports, and gap-report drafting.
  - `storage.js` — Offline-first `localStorage` (`chs_elec_tenant_nav_v1`) with automatic pre-save redaction and in-memory fallback when storage is unavailable.
  - `translations.js` — Bilingual UI strings (`en`, `hi`).
  - `NavigatorPanels.jsx` — Accessible panels for legal-vs-practice comparison & verified document matrix, side-by-side State comparison, safety readiness checklist, grievance escalation ladder & local follow-up log, preparation-note builder, source freshness directory & gap report builder, and glossary.
  - `ElectricityConnectionTenantNavigator.jsx` — Responsive, keyboard-accessible main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first styles with `:focus-visible`, 44px minimum touch targets, non-color-only status badges, `prefers-reduced-motion`, and `@media print`.

## Assumptions & Safeguards
1. **Independent informational guide only:** Civic Help Setu is not affiliated with the Ministry of Power, CEA, MoHUA, any SERC/JERC, or any DISCOM. It does not submit applications on a citizen’s behalf, guarantee eligibility, or collect sensitive personal data.
2. **Legal requirements vs. utility practices:** Statutory provisions (Electricity Act, 2003 Sec. 43, 42, 126/127, 135; CEA Safety Regulations, 2023; Supreme Court principle in *Dilip v. Satish*, 2022) are explicitly separated from utility-specific forms, stamp-paper procedures, and desk preferences.
3. **No invented fees, stamp values, or document exemptions:** Rupee amounts for processing fees, meter charges, line estimates, and stamp paper denominations are intentionally marked *not verified* (except Tamil Nadu TNERC Reg. 27’s verified statutory `2×` security deposit multiplier on the Form-6 path). Unverified States/UTs fall back to `other_state_fallback` rather than copying another State’s rules.
4. **Model Tenancy Act caveat:** Section 20 (protection against landlord withholding electricity) is explicitly labelled `model_legislation` because it applies only where a State/UT has adopted equivalent tenancy law.
5. **Anti-forgery & non-title notices:** Every document view states that an electricity bill confers utility service only (not ownership title) and warns that forged/fabricated documents carry criminal liability (*Dilip v. Satish*, 2022).
6. **Transparent edge-case records:**
   - `src-puvvnl-up` carries `lastVerifiedDate: '2026-04-12'` (`>180 days` before `2026-12-29`) to demonstrate live stale-source flagging and prompt re-verification.
   - Four records (`src-edge-superseded-cea-2010`, `src-edge-conflicting-desk`, `src-edge-unavailable-fee-pdf`, `src-edge-missing-state-profile`) are explicitly flagged `dataKind: 'illustrative_edge_case'` to demonstrate transparent handling of superseded, conflicting, unavailable, and missing data.
7. **No live utility/portal integration:** All guidance is static and verified against official domains as of `2026-12-29`; no live tariff PDFs, application statuses, or outage feeds are fetched.

## Data-Update & Maintenance Process
1. **Review cadence:** Re-verify official regulator (SERC/JERC), Ministry of Power, CEA, and DISCOM URLs and Supply Code amendments every **90–180 days** (update `lastVerifiedDate`, `dataStatus`, and `GUIDE_META.ruleVersion` in `catalog.js`).
2. **Adding a new State/UT profile:**
   - Verify the exact current Supply Code PDF and clause numbers directly on the State SERC website (`https://...gov.in` / `.org`).
   - Add the source entry to `OFFICIAL_SOURCES` with `ruleLayer`, `clauseRef`, `sourceUrl`, `publishedDate` (if stated), `lastVerifiedDate`, and `dataStatus`.
   - Add the State profile to `STATE_PROFILES` and record any missing fee/stamp/informal-settlement rules inside `unverifiedGaps`.
   - Add unit tests covering the new jurisdiction in `engine.test.js` and rely on `privacyAndSchema.test.js` to validate every catalog entry.
3. **Handling broken, expired, or conflicting sources:**
   - Do NOT silently delete caveats or guess replacement URLs. Set `dataStatus` to `'stale'`, `'superseded'`, `'expired'`, `'conflicting'`, or `'unavailable'` (with `sourceUrl: null` if unavailable).
   - Contributors can use Tab 7 (*Sources & Gaps*) to prepare a sanitized gap/correction report draft without personal data.
4. **Release checklist:** Run unit/component/SSR tests, ESLint, security ESLint, and production build before opening or merging updates.

## Official Sources Reviewed (`2026-12-29`)
- Electricity Act, 2003 (Sections 42, 43, 126, 127, 135, 152): `https://www.indiacode.nic.in/`
- Electricity (Rights of Consumers) Rules, 2020 & Amendment Rules, 2024 (`2024-02-22`): `https://powermin.gov.in/`
- CEA (Measures relating to Safety and Electric Supply) Regulations, 2023: `https://cea.nic.in/`
- Model Tenancy Act, 2021 (Section 20 — model law): `https://mohua.gov.in/`
- Supreme Court *Dilip (Dead) through LRs v. Satish & Ors.* (Criminal Appeal No. 810 of 2022, `2022-05-13`): `https://www.sci.gov.in/`
- State Regulators & Utilities: DERC (`www.derc.gov.in`), BSES Delhi (`www.bsesdelhi.com`), Tata Power-DDL (`www.tatapower-ddl.com`), MERC (`www.merc.gov.in`), MSEDCL (`www.mahadiscom.in`), TNERC (`www.tnerc.gov.in`), TNPDCL (`www.tnpdcl.org`), UPERC (`www.uperc.org`), PuVVNL (`www.puvvnl.in`, flagged stale), GERC (`www.gercin.org`), OERC (`www.orierc.org`), WBERC (`www.wberc.gov.in`), WBSEDCL (`www.wbsedcl.in`), KERC (`kerc.karnataka.gov.in`, partial), RERC (`rerc.rajasthan.gov.in`, partial).

## Verification Commands
```bash
npx vitest run src/features/electricityConnectionTenantInformalSettlement src/learn/LearnRoutes.test.jsx
npx eslint src/features/electricityConnectionTenantInformalSettlement src/learn/routes/electricity-connection-tenant-informal-settlement.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/electricityConnectionTenantInformalSettlement src/learn/routes/electricity-connection-tenant-informal-settlement.js
npm run build
```
