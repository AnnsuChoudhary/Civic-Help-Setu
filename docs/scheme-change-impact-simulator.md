# Public Scheme Change-Impact Simulator: What Happens When Rules Are Updated? (#3564)

An untimed, accessible, multi-stage learning simulation showing how a fictional public scheme amendment alters **eligibility**, **required documents**, **deadlines**, and **pending applications**, while preserving prior rule versions and clearly labeling effective dates.

> **Synthetic Practice & Non-Determination Notice:** All schemes, circulars, jurisdictions, and household cases in this simulator are **100% synthetic**. Alignment scores and practice feedback are educational aids only and are **never** a legal determination, scheme eligibility decision, or official risk assessment.

---

## 1. Component Architecture

### Route & Navigation Integration
- **Route Registry (`src/learn/routes/scheme-change-impact-simulator.js`):** Auto-discovered by `src/learn/LearnRoutes.jsx` under `/learn/scheme-change-impact-simulator` and `/learn/scheme-change-impact-simulator/:slug`, avoiding edits to `src/App.jsx`.
- **Navigation (`src/components/Navbar.jsx` & `src/locales/en.json`):** Adds `nav.schemeChangeImpactSimulator` and active-path highlighting.

### Module & Component Map
- **Scenario Data (`src/data/schemeChangeImpactScenarios/`):**
  - `nirmal-jal-subsidy-amendment.js` (Level 1 — Municipal Water Subsidy `NJ-2024.1` → `NJ-2026.2`, verified)
  - `kiran-skill-stipend-amendment.js` (Level 2 — Youth Skill Stipend `KS-2025.1` → `KS-2026.3-DRAFT`, demonstrates unverified draft + `>180`-day stale circular warnings)
  - `suhana-senior-pass-amendment.js` (Level 3 — Senior Mobility & Caregiver Pass `SM-2023.2` → `SM-2026.4`, multi-rule split-queue 90-day bridge)
  - `index.js` (`LEVEL_CATALOG`, `SCHEME_CHANGE_IMPACT_SCENARIOS`)
- **Pure Simulation Engine (`src/services/schemeChangeImpactService.js`):**
  - `validateScenario` / `validateAllScenarios`: schema, `isSynthetic: true`, preserved `versions.prior` & `versions.amended`, all 4 impact domains, provenance checks, and prohibited PII/credential pattern scanning.
  - `computeVersionDiff`: deterministic rule comparison across `eligibility`, `documents`, `deadlines`, and `pending`.
  - `summarizeSourceHealth`: detects `unverified` drafts and stale sources (`>180` days since `checkedOn`).
  - Deterministic session state transitions (`createSessionState`, `setGameMode`, `revealHint`, `setImpactMappingAnswer`, `submitImpactMappingStage`, `applyBranchDecision`, `advanceStage`, `updateReflectionNote`, `restartSession`, `computeProgressMetrics`).
- **Consent-Gated Storage (`src/services/schemeChangeImpactStorage.js`):**
  - Allowlisted key `civicbridge_scheme_change_impact_v1` in `src/services/sensitiveStorageGuardService.js` (`consentRequired: true`).
  - Zero `localStorage` writes until explicit user consent; per-actor scoping; PII check on reflection notes; per-scenario reset and full delete + consent withdrawal.
- **UI Components (`src/components/schemeChangeImpact/` & `src/pages/SchemeChangeImpactSimulatorPage.jsx`):**
  - `SourceProvenancePanel`: Displays jurisdiction, source version, effective date, last checked date, unverified draft warnings, and stale-source warnings.
  - `VersionComparisonBoard`: Side-by-side, Prior Only, Amended Only, and Accessible Table views with domain filter pills.
  - `BranchingDecisionStage`: Version audit & branching decisions with `Branch Context`, optional hints, and cited explanations.
  - `ImpactMappingStage`: Keyboard-accessible `<select>` household impact classification across all 4 domains.
  - `SimulationDebriefPanel`: Untimed reflection summary, cited decision trail, PII-guarded takeaway note, and restart controls.

---

## 2. Data Model & Schema

Each scenario must satisfy `validateScenario(scenario)`:

| Field | Type | Constraints |
| --- | --- | --- |
| `id`, `slug` | `string` | Unique identifier and URL slug |
| `isSynthetic` | `boolean` | Must be `true` |
| `level`, `levelLabel` | `string` | Matches `LEVEL_CATALOG` |
| `jurisdiction`, `sourceVersion`, `effectiveDate` | `string` | Mandatory legal/scheme provenance (`YYYY-MM-DD`) |
| `sources` | `Array<Source>` | Each requires `id`, `title`, `jurisdiction`, `sourceVersion`, `effectiveDate`, `checkedOn`, `verificationStatus` |
| `versions.prior`, `versions.amended` | `object` | Both preserved with `versionCode`, `effectiveDate`, `label`, and `rules` covering `eligibility`, `documents`, `deadlines`, `pending` |
| `stages` | `Array<Stage>` | At least 3 stages ending in a `debrief` stage; valid `nextStageId` and `sourceIds` |

---

## 3. Content Review & Safety Checklist

1. **Synthetic Only:** Use fictional municipal/state bodies, schemes, and applicants. Never request or include real identity numbers, credentials, OTPs, or financial details.
2. **Preserve Prior Versions:** Always keep `versions.prior` intact with its original `effectiveDate` alongside `versions.amended`.
3. **Provenance & Warnings:** Populate `jurisdiction`, `sourceVersion`, `effectiveDate`, and `checkedOn`. Set `verificationStatus: 'unverified'` for draft material and keep `checkedOn` accurate so stale (`>180d`) warnings display visibly.
4. **Plain Language:** Provide `plainTitle`, `plainSummary`, `plainPrompt`, `plainLabel`, and `plainExplanation` alongside standard text.
5. **Accessibility:** Single `<h1>`, semantic landmarks, keyboard-only operation, `role="progressbar"`, `aria-live="polite"`, focus move to `#sci-stage-heading` on stage transitions, and `prefers-reduced-motion` support.

---

## 4. Running Tests

```bash
npx vitest run \
  src/data/schemeChangeImpactScenarios.test.js \
  src/services/schemeChangeImpactService.test.js \
  src/services/schemeChangeImpactStorage.test.js \
  src/pages/SchemeChangeImpactSimulatorPage.test.jsx
```
