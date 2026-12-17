# Municipal Boundary Change Impact Simulator (#3575)

## Overview
The **Municipal Boundary Change Impact Simulator** (`/learn/ward-boundary-simulator`) is an untimed, non-competitive civic learning tool inside Civic Help Setu. It uses **synthetic, fictional municipal scenarios** to demonstrate how ward reorganisations (splits, mergers, and peri-urban annexations) impact four essential citizen services:

1. **Service Jurisdictions** (ward offices, sub-offices, and extension counters)
2. **Polling Locations** (booth transfers, distance shifts, and physical accessibility)
3. **Waste Routes** (door-to-door collection routes, pickup times, and transfer/compost depots)
4. **Grievance Ownership** (pending ticket handoffs, legacy ID aliasing, and SLA continuity)

> **Non-Live & Non-Determination Policy:** All scenarios are fictional and offline-capable. No live municipal GIS, election roll, or citizen grievance portal APIs are connected. Alignment scores are educational practice metrics only and must never be treated as legal determinations, voter/service eligibility decisions, or official risk assessments.

---

## Component & Service Architecture

| Layer | File | Responsibility |
| --- | --- | --- |
| **Route Registration** | `src/learn/routes/ward-boundary-simulator.js` | Registers `/learn/ward-boundary-simulator` and `:slug` via `LearnRoutes.jsx` without modifying `src/App.jsx`. |
| **Scenario Data Packs** | `src/data/wardBoundaryScenarios/*.js` | Data-driven fictional municipal scenarios (`suryanagar-ward-split`, `kaveripuram-ward-merger`, `devgarh-riverfront-annexation`) + `LEVEL_CATALOG`. |
| **Simulation Engine** | `src/services/wardBoundarySimulatorService.js` | Pure deterministic functions for schema validation, before/after boundary diff calculation, source staleness/unverified detection, branching transitions, hint tracking, impact mapping grading, and debrief summaries. |
| **Consent Storage** | `src/services/wardBoundaryStorage.js` | Opt-in, actor-scoped `localStorage` persistence under allowlisted key `civicbridge_ward_boundary_sim_v1` via `safeStorageWrite` (`sensitiveStorageGuardService.js`). |
| **Map Comparison UI** | `src/components/wardBoundary/BeforeAfterMapComparison.jsx` | Side-by-side / Before / After SVG map comparison, service domain overlay filters, keyboard-accessible block selector, `aria-live` service delta inspector, and accessible HTML comparison table. |
| **Stage Components** | `ImpactMappingStage.jsx`, `BranchingDecisionStage.jsx`, `SimulationDebriefPanel.jsx`, `SourceProvenancePanel.jsx` | Accessible multi-stage gameplay, progressive hints, rule/evidence citations, unverified/stale banners, and non-competitive debrief. |
| **Page Container** | `src/pages/WardBoundarySimulatorPage.jsx`, `WardBoundarySimulatorPage.css` | Index + scenario workspace supporting loading, empty, offline, error, and unavailable states, plain-language mode, and `prefers-reduced-motion`. |

---

## Data Model & Schema

Each scenario in `src/data/wardBoundaryScenarios/` follows schema version `1.0.0` and is validated by `validateScenario(scenario)`:

- **Top-level Provenance & Safety:** `id`, `slug`, `schemaVersion`, `isSynthetic: true`, `level` (`level1` | `level2` | `level3`), `title` / `plainTitle`, `summary` / `plainSummary`, `jurisdiction`, `sourceVersion`, `effectiveDate`, `lastReviewedOn`, `verificationStatus` (`'verified' | 'unverified'`).
- **`sources[]`:** Each rule citation carries `id`, `title`, `jurisdiction`, `sourceVersion`, `effectiveDate`, `checkedOn`, `verificationStatus`, `referenceCode`, `summary`. Sources with `verificationStatus !== 'verified'` or `checkedOn` older than `180` days are automatically flagged by `summarizeSourceHealth()`.
- **`evidenceItems[]`:** Domain-tagged (`jurisdiction`, `polling`, `waste`, `grievance`) evidence cards linked to `sourceId`.
- **`mapComparison`:** Contains `beforeWards[]`, `afterWards[]`, `dividerLine`, `markers[]`, `routes[]`, and `blocks[]` (each block specifies `beforeWard`, `afterWard`, `households`, `openGrievances`, `beforeServices`, and `afterServices`).
- **`stages[]`:** Ordered workflow supporting `map_audit`, `impact_mapping`, `branching_decision`, and `debrief`. Every choice specifies `nextStageId`, `branchTag`, `alignmentDelta`, `explanation` / `plainExplanation`, `evidenceIds[]`, and `sourceIds[]`.
- **`hints[]`:** Penalty-free stage hints (`id`, `stageId`, `text`, `plainText`, `ruleRef`).

---

## Privacy, Consent & Storage Rules

- **No Personal Data:** Scenarios never request Aadhaar, EPIC/Voter ID numbers, OTPs, credentials, or financial details. `validateScenario()` blocks prohibited PII patterns in scenario definitions.
- **Explicit Consent Required:** `civicbridge_ward_boundary_sim_v1` is registered in `STORAGE_INVENTORY_ALLOWLIST` with `consentRequired: true`. Nothing is written to `localStorage` until the player opts in.
- **Leak Guard & Reset Controls:** All writes pass through `safeStorageWrite()` from `sensitiveStorageGuardService.js`. Players can restart individual scenarios or withdraw consent and delete all saved progress at any time.

---

## Accessibility & Localization

- **Keyboard & Screen Readers:** Single `<h1>`, semantic `<main>` and `<nav aria-label="Breadcrumb">`, `role="progressbar"` with `aria-valuenow`, `<fieldset>`/`<legend>` option groups, keyboard-focusable block selector buttons synced with the SVG map, an expandable HTML `<table>` equivalent of the map, and `aria-live="polite"` outcome announcements.
- **Reduced Motion:** Uses `useReducedMotion()` and `@media (prefers-reduced-motion: reduce)` to disable CSS transitions and focus scroll jumps.
- **Plain Language & i18n:** Integrates `useLanguage()` (`t()`, `isPlainLanguage`, `togglePlainLanguage`) with keys in `src/locales/en.json` and dual `title`/`plainTitle`, `summary`/`plainSummary`, and `explanation`/`plainExplanation` content.

---

## Content Review & Contributor Instructions

1. **Adding a New Scenario:**
   - Create a new file in `src/data/wardBoundaryScenarios/<slug>.js` with `isSynthetic: true`, fictional place names, all four service domains in `mapComparison.blocks`, complete `plain*` copy, and `sources[]` provenance.
   - Register it in `src/data/wardBoundaryScenarios/index.js`.
2. **Content Review Checklist:**
   - Confirm no real resident names, voter IDs, Aadhaar/PAN numbers, or live government portal claims exist.
   - Verify every outcome references a `sourceId` and `evidenceId`, and set `verificationStatus: 'unverified'` for draft/illustrative circulars.
3. **Verification Commands:**
   ```bash
   npx vitest run src/data/wardBoundaryScenarios.test.js src/services/wardBoundarySimulatorService.test.js src/services/wardBoundaryStorage.test.js src/pages/WardBoundarySimulatorPage.test.jsx src/learn/LearnRoutes.test.jsx src/services/sensitiveStorageGuardService.test.js
   npm run lint:security
   npm run build
   ```
