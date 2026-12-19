# Municipal Trade Licence Renewal and Multi-Department NOC Dependency Planner (#3829)

## Overview

The **Municipal Trade Licence Renewal and Multi-Department NOC Dependency Planner** provides a jurisdiction-aware, plain-language civic workflow for planning municipal trade licence renewals, amendments, conditional external NOC dependencies, dated fee schedules, and document readiness across Indian Urban Local Bodies (ULBs).

Routes:
- `/trade-licence-noc-planner`
- `/services/trade-licence-noc-planner`
- API endpoint: `/api/trade-licence-noc-planner`

---

## 1. Reusable Jurisdiction-Aware Data Structures

Defined in `src/data/tradeLicenceNocPlannerData.js`:
- **`MUNICIPAL_AUTHORITIES`**: Reusable authority objects keyed by `jurisdictionId` (`IN-DL-MCD`, `IN-MH-BMC`, `IN-KA-BBMP`, `IN-TN-GCC`, `IN-TG-GHMC`, `IN-WB-KMC`, and explicit `IN-UNLISTED-ULB` fallback) carrying `effectiveFrom`, `effectiveTo`, `financialYear`, `renewalWindow`, `linkStatus`, `serviceStatus`, and `sourceProvenance`.
- **`TRADE_SERVICE_TYPES`**: Workflow definitions (`renewal`, `amendment_address`, `amendment_constitution`, `amendment_expansion`, `surrender_closure`) with `unavailableInJurisdictions` and explicit fallback instructions when an online module is unavailable (e.g., `IN-TG-GHMC` online surrender suspension).
- **`TRADE_LICENCE_CATEGORIES`**: City-specific trade schedule mappings (`cityScheduleMap`) across retail, eating houses, light manufacturing, wellness/clinics, and hazardous/cold storage.
- **`NOC_DEPARTMENT_RULES`**: Directed acyclic dependency rules (`dependsOn`) for Zoning & Property Tax Zero-Dues, Fire NOC, FSSAI, SPCB/DPCC CTE/CTO, Police Eating-House NOC, Electrical/Structural Stability, and Bio-Medical Waste Authorization.
- **`DATED_FEE_SCHEDULES`**: Versioned by `jurisdictionId`, `financialYear`, `effectiveFrom`, `effectiveTo`, and `categoryId`. Missing/unlisted fees explicitly return `"Not specified by the linked official source."`.
- **`POLICY_NOTICES_AND_CONFLICTS`**: Structured records for `changed_notice`, `conflicting_rule` (side-by-side conflicting official claims), and `stale_link`.
- **`TRADE_LICENCE_TEST_FIXTURES`**: Reusable automated fixtures for expired sources, duplicate authority/fee records, and unavailable services.

---

## 2. Source Provenance, Freshness, Duplicates & Conflicts

Implemented in `src/services/tradeLicenceNocPlannerService.js`:
- **Provenance & 180-Day Freshness (`evaluateSourceProvenance`)**:
  - Every rule, fee, status, and document item links to `sourceUrl`, `circularRef`, and `verificationTimestamp`.
  - Records older than 180 days, missing verification timestamps, or outside `[effectiveFrom, effectiveTo]` are classified as `expired`.
  - Stale deep links (`linkStatus === 'stale'`) and unavailable modules (`serviceStatus === 'unavailable'`) raise explicit warnings.
- **Duplicate Detection (`detectAndDeduplicateRecords`)**:
  - Deduplicates authorities, fee schedules, NOC rules, checklist items, and notices by normalized composite keys and surfaces duplicate counts rather than double-counting fees or NOCs.
- **Cycle Protection (`detectDependencyCycles`)**:
  - Validates the NOC dependency graph is acyclic before topological ordering.

---

## 3. Non-Guarantee & Privacy-by-Default Guarantees

- **Zero Guarantees**: Every plan evaluation and printable summary states explicitly that planning guidance does **not** guarantee licence issuance, renewal approval, NOC clearance, fee finality, or legal immunity from unauthorized-construction or zoning enforcement.
- **Privacy by Default**:
  - Never requests OTPs, portal passwords, Aadhaar, PAN, GSTIN, bank account details, or document uploads.
  - `hasProhibitedSensitiveData` and `redactSensitiveData` block/scrub sensitive identifiers in labels, notes, and citizen reports.
  - Device-local persistence (`src/services/tradeLicenceNocPlannerStorage.js`) is registered in `STORAGE_INVENTORY_ALLOWLIST` (`chs_trade_licence_noc_planner_v1`) with `consentRequired: true` and supports JSON export, clear, and consent-withdrawal purge.

---

## 4. Accessibility, Multilingual Support & Low-Bandwidth Mode

- **Multilingual (`src/data/tradeLicenceNocPlannerMessages.js`)**: Supports English (`en`), Hindi (`hi`), Bengali (`bn`), and Tamil (`ta`) synced with `LanguageContext`, showing an explicit fallback notice when official statutory texts remain in English.
- **Keyboard & Screen-Reader UX**: Skip link, `role="tablist"` with `ArrowLeft`/`ArrowRight`/`Home`/`End` navigation, `aria-selected`, `aria-controls`, `aria-live="polite"` announcements, `role="alert"` banners, and visible focus outlines.
- **Low-Bandwidth & Print**: Toggleable (and `navigator.onLine === false` / `navigator.connection.saveData` auto-aware) compact layout plus `@media print` and plain-text export for evidence/request summaries.

---

## 5. Official Data Separation, Human Verification Queue & Audit History

- Citizen-submitted reports (`sourceLayer: 'unverified_citizen_report'`) never overwrite official rules directly.
- Reports require an official `.gov.in` / `.nic.in` / `.org.in` HTTPS URL and valid date (or explicit `sourceUnavailableConfirmed`).
- Authorized moderators (`moderator` / `admin`) transition reports via `reviewCitizenReport` or `PATCH /api/trade-licence-noc-planner`, appending immutable records (`auditId`, `reportId`, `action`, `previousStatus`, `nextStatus`, `reviewerId`, `timestamp`, `officialSourceUrl`) to the auditable correction history.

---

## 6. Verification Commands

```bash
npx vitest run src/services/tradeLicenceNocPlannerService.test.js src/services/tradeLicenceNocPlannerStorage.test.js src/pages/TradeLicenceNocPlannerPage.test.jsx tests/trade-licence-noc-planner-api.test.js
npm run lint
npm run lint:security
npm run build
```
