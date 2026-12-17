# Civic Impact Evaluation Lab: Test Whether a Public Intervention Worked (#3569)

## Overview

The **Civic Impact Evaluation Lab** is an untimed, non-competitive public-policy evaluation game mounted at `/learn/impact-evaluation-lab` and `/learn/impact-evaluation-lab/:slug`. Players inspect synthetic municipal, health, and education datasets, compare evaluation designs (`Before/After`, `Post-Only`, `Difference-in-Differences`, and `Confounder-Stratified DiD`), identify active confounders, audit reproducible step-by-step calculations, and pass anti-overclaim checks.

All scenarios, wards, clinics, school clusters, and counts are **100% synthetic practice fixtures** (`NOT_LIVE_NOTICE`). Lab outputs never constitute a legal determination, scheme eligibility decision, official audit verdict, or risk assessment (`EDUCATIONAL_DISCLAIMER`).

---

## Component & Module Architecture

- **Routing (`src/learn/routes/impact-evaluation-lab.js`):** Auto-discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')`, avoiding edits to `src/App.jsx`.
- **Navigation & Localisation:** `src/components/Navbar.jsx` links to `/learn/impact-evaluation-lab` with active-route matching and localisation keys under `nav.impactEvaluationLab` and `impactEvalLab.*` in `src/locales/en.json`.

| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Engine | `src/services/civicImpactEvaluationService.js` | Deterministic design math (`computeEvaluationCalculations`), anti-overclaim checks (`runAntiOverclaimCheck`), PII/note sanitization (`sanitizeEvaluationNote`), branching state machine (`applyStageDecision`, `advanceStage`), tiered hints (`revealHint`), non-competitive reflection summary (`computeLearningSummary`), plain-text report export (`buildReproduciblePlainTextReport`), source freshness (`isReferenceStale`, `summarizeSourceHealth`), schema validation (`validateScenario`), and progress migration (`migrateProgressPayload`). |
| Storage | `src/services/civicImpactEvaluationStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_impact_eval_v1` in `src/services/sensitiveStorageGuardService.js`. |
| Scenarios | `src/data/impactEvaluationScenarios/*.js` | Reusable data-driven synthetic evaluations (`noorpur-streetlight-walkability-eval.js`, `kaveripura-phc-hours-eval.js`, `devgarh-attendance-millet-eval.js`) exported from `index.js`. |
| UI Components | `src/components/impactEvaluation/` | `DatasetComparisonExplorer.jsx` (Table + Visual Bars + Design selector + Reproducible Calculation Ledger), `ImpactBranchingStage.jsx` (Confounder checklist, Anti-Overclaim & Limitations builder, tiered hints, evidence citations), `ImpactDebriefPanel.jsx`, `SourceProvenancePanel.jsx`. |
| Page & Styles | `src/pages/ImpactEvaluationLabPage.jsx`, `ImpactEvaluationLabPage.css` | Index and scenario views with loading, empty, offline, error, and unavailable states, plain-language toggle, reduced-motion support, and focus management. |

---

## Reproducible Calculations & Anti-Overclaim Rules

1. **Before / After ($\Delta_T$):** $T_{\text{post}} - T_{\text{pre}}$ within the pilot group.
2. **Post-Only Comparison:** $T_{\text{post}} - C_{\text{post}}$ (flags baseline gaps $T_{\text{pre}} - C_{\text{pre}}$).
3. **Difference-in-Differences (DiD):** $(T_{\text{post}} - T_{\text{pre}}) - (C_{\text{post}} - C_{\text{pre}})$, paired with pre-trend diagnostics where available.
4. **Confounder-Stratified DiD:** Weighted average of $\text{DiD}_s$ across matched strata containing both treatment and comparison units.
5. **Anti-Overclaim Check (`runAntiOverclaimCheck`):** Blocks causal-proof claims, universal generalizations across jurisdictions, design-to-claim mismatches (e.g., claiming net impact from Before/After or Post-Only alone), omitted required limitations, and prohibited PII patterns (`sanitizeEvaluationNote`).

---

## Data Models & Schemas (`schemaVersion: "1.0.0"`)

Each scenario module in `src/data/impactEvaluationScenarios/<slug>.js` exports:
- Metadata: `id`, `slug`, `issue`, `schemaVersion`, `dataVersion`, `status`, `level` (`'foundational' | 'intermediate' | 'advanced'`), `levelNumber`, `estimatedMinutes`, `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`, `summary`, `plainLanguageSummary`, `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`, `educationalDisclaimer`.
- `dataset`: `{ datasetLabel, plainLanguageDatasetLabel, unitLabel, outcomeLabel, outcomeUnit, higherIsBetter, baselinePeriodLabel, postPeriodLabel, confounderColumnLabel, plainLanguageConfounderColumnLabel, preferredDesign, rows[] }`.
  - Each row: `{ id, unitName, group: 'treatment' | 'comparison', stratum, stratumLabel, plainLanguageStratumLabel, preValue, postValue, preBaselineTrendDelta?, confounderPresent, notes, plainLanguageNotes }`.
- `confounders[]`: `{ id, label, plainLanguageLabel, isActiveInData, explanation }`.
- `limitations[]`: `{ id, label, plainLanguageLabel, required, whyRequired, plainLanguageWhyRequired, ruleSourceId }`.
- `stages[]`: Ordered stages with deterministic `options[].nextStageId` branching, `hints[]`, `plainLanguageHints[]`, `evidenceCitation`, and `ruleSourceId`.
- `debrief`: `{ summary, plainLanguageSummary, keyTakeaways[], plainLanguageKeyTakeaways[] }`.
- `officialReferences[]`: `{ id, title, jurisdiction, sourceVersion, effectiveDate, checkedOn, verificationStatus: 'verified' | 'stale' | 'unverified', url, note, plainLanguageNote }`.

---

## Consent-Gated Storage & Privacy Safeguards

1. **Opt-In Only:** Nothing is persisted to `localStorage` until the player clicks **Enable Progress Saving** or **Save Progress (Consent)**.
2. **Reset & Delete:** Players can restart a single scenario (`resetImpactLabProgress`) or withdraw consent and purge all stored snapshots (`clearAllImpactLabProgress`).
3. **LeakGuard & Sanitization:** Writes pass through `safeStorageWrite` (`civicbridge_impact_eval_v1` in `sensitiveStorageGuardService.js`). `sanitizeEvaluationNote` strips angle brackets and blocks Aadhaar, PAN, JWT, OTP/password, and bank/card patterns.
4. **No Real Identity Documents or Credentials:** Scenarios never request real IDs, OTPs, passwords, or financial details, and `validateScenario` rejects prohibited prompts.

---

## Content Review & Source Staleness Policy

1. Every scenario and reference displays **jurisdiction**, **sourceVersion**, **effectiveDate**, and **checkedOn**.
2. References with `verificationStatus: 'verified'` must use `https://` on official `.gov.in` or `.nic.in` domains.
3. References older than `STALE_REFERENCE_DAYS` (`180` days) or marked `stale` / `unverified` automatically render warning badges and a `role="alert"` banner in `SourceProvenancePanel`.
4. `validateScenario` rejects legal or eligibility determination claims and cyclic stage graphs.

---

## Contributor Instructions (Adding a New Scenario)

1. Create a new scenario module in `src/data/impactEvaluationScenarios/<slug>.js` matching `schemaVersion: "1.0.0"`, with complete `plainLanguage*` fields and at least 4 dataset rows (at least 2 `treatment` and 2 `comparison`).
2. Export and register it in `src/data/impactEvaluationScenarios/index.js`.
3. Run the verification suite before opening a PR:
   ```bash
   npx vitest run src/data/impactEvaluationScenarios.test.js src/services/civicImpactEvaluationService.test.js src/services/civicImpactEvaluationStorage.test.js src/pages/ImpactEvaluationLabPage.test.jsx src/learn/LearnRoutes.test.jsx src/components/Navbar.test.jsx src/services/sensitiveStorageGuardService.test.js
   npx eslint src/data/impactEvaluationScenarios src/data/impactEvaluationScenarios.test.js src/services/civicImpactEvaluationService.js src/services/civicImpactEvaluationService.test.js src/services/civicImpactEvaluationStorage.js src/services/civicImpactEvaluationStorage.test.js src/services/sensitiveStorageGuardService.js src/components/impactEvaluation src/pages/ImpactEvaluationLabPage.jsx src/pages/ImpactEvaluationLabPage.test.jsx src/learn/routes/impact-evaluation-lab.js src/components/Navbar.jsx
   npm run lint:security
   npm run build
   ```
