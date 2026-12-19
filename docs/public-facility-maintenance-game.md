# Public Facility Maintenance Prioritisation Game

Educational strategy game for fictional municipal wards where players audit evidence, rank repairs across **roads, drains, streetlights, and public buildings**, manage a fixed budget, handle branching field consequences, and explain their reasoning.

> **Practice & Non-Determination Notice:** This module uses **100% synthetic scenarios**. Practice scores and debriefs are educational feedback only and are **never** a legal determination, scheme eligibility decision, or official engineering risk assessment.

---

## 1. Architecture Overview

### Route & Navigation Integration
- Registered via `src/learn/routes/facility-maintenance-priority.js`, auto-loaded by `src/learn/LearnRoutes.jsx` under `/learn/facility-maintenance-priority` and `/learn/facility-maintenance-priority/:scenarioId` without modifying `src/App.jsx`.
- Linked in `src/components/Navbar.jsx` with active-route matching (`nav.facilityMaintenanceGame`).

### Module Map
- **Data Scenarios (`src/data/facilityMaintenanceScenarios/`):**
  - `nandapur-monsoon-ward.js` (Level 1: Foundation Ward)
  - `surya-nagar-school-corridor.js` (Level 2: School & Accessibility Corridor)
  - `kaveri-basti-compound-crisis.js` (Level 3: Tight-Budget Compound Crisis)
  - `index.js` (`FACILITY_MAINTENANCE_SCENARIOS`, `SCENARIO_BY_ID`, `ASSET_TYPES`, `LEVEL_DEFINITIONS`)
- **Pure Game Engine (`src/services/facilityMaintenanceGameService.js`):**
  - `validateScenario` / `validateAllScenarios`: schema, asset-type coverage, rule provenance, synthetic flags, and overclaim guardrails.
  - `computeFacilityNeedScore` / `computeReferenceRanking`: deterministic weighted scoring (`severity` 25%, `safety` 30%, `accessibility` 25%, `servicePopulation` 20%, scaled by evidence verification status).
  - `evaluateEvidenceAudit`, `computeBudgetAllocation`, `resolveActiveBranch`, `evaluateBranchDecision`, `evaluateJustification`, `computeCompleteDebrief`.
  - `detectSensitiveInput`: blocks accidental entry of Aadhaar-like numbers, PAN, OTPs, passwords, UPI/card numbers, or JWTs.
  - `evaluateSourceFreshness`: flags unverified sources or records older than `180` days (`STALE_SOURCE_DAYS`).
  - `createGameTranslator` & `selectPlainOrStandard`: localisation-ready catalog with English fallback and Plain Language Mode support.
- **Consent-Gated Storage (`src/services/facilityMaintenanceStorage.js`):**
  - Allowlisted key `chs_facility_maintenance_progress` registered in `src/services/sensitiveStorageGuardService.js` (`consentRequired: true`).
  - Zero `localStorage` writes occur until the player clicks **Allow saving progress on this device**.
  - Supports per-scenario reset (`resetScenarioProgress`) and full deletion + consent revocation (`revokeConsentAndDeleteProgress`).
- **UI Page & Components (`src/pages/FacilityMaintenanceGamePage.jsx` + `src/components/facilityMaintenance/`):**
  - `FacilityEvidenceAuditStage`: Stage 1 evidence classification.
  - `FacilityPriorityBudgetStage`: Stage 2 keyboard-accessible ranking (`Move up`, `Move down`, rank dropdown) and budget selection.
  - `FacilityBranchingStage`: Stage 3 deterministic branching consequence + Stage 4 structured rationale form with PII/credential guard.
  - `FacilityDebriefPanel`: Untimed, non-competitive reflection debrief citing evidence and rule sources.
  - `FacilityProvenancePanel`: Jurisdiction, `sourceVersion`, `effectiveDate`, `lastVerifiedOn`, stale warnings, and unverified evidence flags.

---

## 2. Data Model & Schema

Each scenario module must export an object satisfying `validateScenario(scenario)`:

| Field | Type | Rules |
| --- | --- | --- |
| `id`, `slug` | `string` | Unique identifier and URL slug |
| `level`, `levelLabel` | `number`, `string` | Positive integer level and display badge |
| `synthetic` | `boolean` | Must be `true` |
| `fictionalWard`, `jurisdiction` | `string` | Clearly fictional ward name and reference jurisdiction |
| `budgetLakhs` | `number` | Positive ward budget constraint |
| `ruleSources` | `Array<RuleSource>` | Each requires `id`, `title`, `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `lastVerifiedOn` (`YYYY-MM-DD`), `verified` (`boolean`) |
| `evidenceItems` | `Array<EvidenceItem>` | At least 3 items; `expectedClassification` in `verified_field \| unverified_claim \| stale_source`, valid `ruleSourceId` |
| `facilities` | `Array<Facility>` | At least 4 items covering all 4 `assetType`s (`road`, `drain`, `streetlight`, `public_building`); `severity`, `safety`, `accessibility` in `1..5`; positive `servicePopulation` and `estimatedCostLakhs` |
| `branchRules` | `Array<BranchRule>` | At least 2 rules including a `condition: { type: 'default' }` fallback |
| `hints` | `object` | Stage-keyed hint arrays (`evidence-audit`, `priority-budget`, `branch-decision`, `explain-prioritisation`) |

---

## 3. Content Review & Safety Checklist

Before adding or editing a scenario:
1. **Synthetic Only:** Use invented ward names, facility IDs, and rounded budgets. Never include real personal names, phone numbers, Aadhaar/PAN, OTPs, credentials, or bank details.
2. **Non-Determination Framing:** Include plain disclaimer text; never present scores as legal eligibility or official structural clearance.
3. **Traceable Provenance:** Populate `jurisdiction`, `sourceVersion`, `effectiveDate`, and `lastVerifiedOn` for every rule source. Set `verified: false` and `staleNote` for any unverified or >180-day reference.
4. **Plain Language:** Provide `plainTitle`, `plainSummary`, `plainDetail`, and `plainLabel` fields alongside standard copy.
5. **Accessibility:** Keep all actions keyboard-operable (never drag-only), preserve single `<h1>` heading hierarchy, include `aria-live` status updates, and respect `prefers-reduced-motion`.

---

## 4. Running Tests

Run unit, data validation, storage, and UI integration/accessibility tests:

```bash
npx vitest run \
  src/data/facilityMaintenanceScenarios.test.js \
  src/services/facilityMaintenanceGameService.test.js \
  src/services/facilityMaintenanceStorage.test.js \
  src/pages/FacilityMaintenanceGamePage.test.jsx
```
