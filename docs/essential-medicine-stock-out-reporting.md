# Essential Medicine Availability & Public Hospital Stock-Out Reporting (`#6932`)

## Overview & Non-Affiliation Scope
- **Auto-discovered route:** `/learn/essential-medicine-stock-out-reporting`
  - Registry file: [`src/learn/routes/essential-medicine-stock-out-reporting.js`](../src/learn/routes/essential-medicine-stock-out-reporting.js) (auto-discovered by `src/learn/LearnRoutes.jsx`, keeping `src/App.jsx` and all other existing files untouched).
- **Independent informational platform:** Civic Help Setu is an information and navigation aid only. It does **not** supply medicines, confirm live hospital counter stock, submit or approve grievances, recommend medication substitutes or dosage changes, dispatch emergency care, provide legal determinations, or guarantee outcomes.
- **Clinical & emergency safety boundary:** Life-threatening emergencies must call `112` or go straight to the nearest emergency department. Clinical questions (substitutes, alternatives, dose changes, stopping treatment) must always go directly to the prescribing Medical Officer.

## Architecture & Data Flow
All feature modules live under [`src/features/essentialMedicineStockOutReporting/`](../src/features/essentialMedicineStockOutReporting/):

```text
User Input (browser only)
  -> schema.js (strict validation, real ISO calendar dates, allowed enums, non-clinical flags)
  -> engine.js (pure deterministic routing, source freshness, layer distinction, draft & export helpers)
  -> privacy.js (reuses dataMinimization.js + safeContent.js + medicine/Rx/ABHA redaction + clinical advice guard)
  -> storage.js (localStorage key: chs.essential_medicine_stock_out_reporting.v1, in-memory fallback)
  -> EssentialMedicineStockOutReporting.jsx & ReportingPanels.jsx (React escaped text only)
  -> NO outbound network calls, NO backend submission, NO analytics containing PII
```

### Module Inventory
| File | Purpose |
|------|---------|
| `schema.js` | Constants (`RULE_VERSION = 2026.12.1`, `AGING_THRESHOLD_DAYS = 90`, `STALE_THRESHOLD_DAYS = 180`), `NON_CLINICAL_BOUNDARIES`, strict calendar ISO date validation, and validators for sources, decision inputs, follow-up entries, and correction reports. |
| `privacy.js` | Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`; adds redaction for OTPs, 14-digit ABHA IDs, RX/UHID/MRN/OPD/IPD/DVDMS/NA-SLIP/NIKSHAY/NTEP/ART/PMJAY/grievance IDs, IFSC, UPI, bank accounts, bed/room/house numbers, and labeled patient/doctor/diagnosis/dosage/address fields. Also detects medication-substitution/dosage queries, enforces HTTPS-only URLs with query/fragment stripping, and neutralizes CSV formula injection. |
| `catalog.js` | Verified official HTTPS references (`dataKind: 'official_reference'`), 10 state/UT profiles (`MH`, `TN`, `RJ`, `KL`, `OD`, `DL`, `UP`, `WB`, `KA`, `GJ`) + explicit `other_india` fallback, medicine list layers (NLEM/EDL vs Facility Formulary vs live stock), facility tiers, issue categories, process stages, status explanations, document checklist, escalation ladder, glossary, and clearly tagged `illustrative_edge_case` records. |
| `engine.js` | Pure logic for freshness evaluation (`fresh`, `aging`, `stale`, `future_dated`, `unverified`, `conflicting`, `unavailable`, `superseded`), multi-tier authority routing, checklist progress, privacy-safe draft & correction-report builders, filters, and JSON/CSV/text exports. |
| `storage.js` | Offline-first `localStorage` persistence with automatic pre-save redaction, corrupt-payload recovery, 50-record cap, SSR/private-mode memory fallback, and one-click local reset. |
| `translations.js` | Bilingual UI copy (`en`, `hi`). |
| `ReportingPanels.jsx` | Accessible panels for source metadata cards, process stages & status explanations, document checklist & sanitized draft builder, local follow-up tracker, escalation ladder, filterable official source directory, correction reporter, and glossary. |
| `EssentialMedicineStockOutReporting.jsx` | Responsive main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `ErrorState`, `EmptyState`), keyboard-navigable ARIA tablist (`ArrowLeft`/`ArrowRight`/`Home`/`End`), offline detection banner, and one-click Clear All Local Data. |
| `workspace.css` | Mobile-first stylesheet with `:focus-visible`, 44px minimum touch targets, non-color-only badges, `prefers-reduced-motion`, and `@media print`. |

## Key Domain Safeguards
- **Essential Medicines List vs Facility Formulary vs Live Counter Stock:** Explicitly separates policy lists (`NLEM` / `State EDL`), facility-tier authorization, and physical counter stock (`UNAVAILABLE` on Civic Help Setu).
- **Central / State / District / Local-Body Accuracy:** Distinguishes Union frameworks (MoHFW, CDSCO, NHM FDSI, DVDMS, NTEP, NACP, PM-JAY, PMBJP Jan Aushadhi, NPPA/DPCO, CPGRAMS, e-Jagriti), state medical corporations (TNMSC, RMSCL, KMSCL, OSMCL, UPMSCL, WBMSCL, etc.), district health officers & RKS/HMC, and local-body clinics (ULB/MCD/BBMP/LSGI/VHSNC/MAS).
- **Privacy & Data Minimization:** Zero backend storage; automatic redaction before saving or previewing; raw sensitive values are never echoed back in warnings.

## Source Maintenance & Freshness Policy
- **Review cadence:** Re-verify official HTTPS `.gov.in` / `.nic.in` links and state procurement/grievance circulars every **90–180 days** (`AGING_THRESHOLD_DAYS = 90`, `STALE_THRESHOLD_DAYS = 180`).
- **Versioning:** Update `RULE_VERSION` in `schema.js`, `lastReviewed` in `catalog.js`, and individual `lastVerifiedDate` / `ruleVersion` values in `OFFICIAL_SOURCES` after each review.
- **Transparent failure states:**
  - *Stale (>180 days)*: Flagged `stale` (`src-up-mscl`, `2026-04-12`).
  - *Aging (91–180 days)*: Flagged `aging` (`src-ka-health`, `2026-09-12`).
  - *Conflicting*: Flagged `conflicting` (`src-edge-conflicting-edl`, `dataKind: 'illustrative_edge_case'`).
  - *Unavailable / non-HTTPS*: Flagged `unavailable` with no clickable link rendered (`src-edge-legacy-http`, `dataKind: 'illustrative_edge_case'`).
  - *Superseded*: Flagged `superseded` (`src-edge-superseded-circular`, `dataKind: 'illustrative_edge_case'`).
  - *Unverified*: Flagged `unverified` (`src-edge-unverified-notice`, `dataKind: 'illustrative_edge_case'`).
  - *Incomplete state coverage*: `other_india` fallback displays an explicit Jurisdiction Gap Notice.

## Correction Reporting Workflow
Residents and contributors can use the **Report Gap** tab to generate a privacy-sanitized Markdown issue draft for reporting broken links, changed rules, missing state profiles, conflicting notices, or accessibility/translation gaps. Suggested URLs must use `https://`, and sensitive inputs are automatically redacted before preview.

## Verification Commands
```bash
npx vitest run src/features/essentialMedicineStockOutReporting src/learn/LearnRoutes.test.jsx
npx eslint src/features/essentialMedicineStockOutReporting src/learn/routes/essential-medicine-stock-out-reporting.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/essentialMedicineStockOutReporting src/learn/routes/essential-medicine-stock-out-reporting.js
npm run build
```
