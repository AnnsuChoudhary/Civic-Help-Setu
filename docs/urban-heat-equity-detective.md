# Urban Heat Equity Detective: Find the Residents Missing from the Map (#3571)

## Overview

The **Urban Heat Equity Detective** is an untimed, non-competitive spatial-literacy investigation game mounted at `/learn/heat-equity-detective` and `/learn/heat-equity-detective/:slug`. Players inspect synthetic municipal heat, tree-canopy, housing-vulnerability, and cooling-access layers, detect **aggregation blind spots**, prioritise mobile/community outreach under resource limits, and choose privacy-preserving data protocols.

All scenarios, grid cells, temperatures, resident counts, and notes are **100% synthetic practice fixtures** (`NOT_LIVE_NOTICE`), and game scores are **never** a legal determination, scheme eligibility decision, or official risk assessment (`EDUCATIONAL_DISCLAIMER`).

---

## Component & Module Architecture

- **Routing (`src/learn/routes/heat-equity-detective.js`):** Auto-discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')`, avoiding edits to `src/App.jsx`.
- **Navigation & Localisation:** `src/components/Navbar.jsx` links to `/learn/heat-equity-detective` with active-route matching and localisation keys under `nav.heatEquityDetective` and `heatEquityGame.*` in `src/locales/en.json`.

| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Engine | `src/services/heatEquityDetectiveService.js` | Deterministic ward vs micro-zone aggregation math (`computeAggregationBlindSpots`), outreach coverage evaluation (`evaluateOutreachPlan`), branching stage transitions (`applyStageDecision`, `advanceStage`), tiered hints (`revealHint`), non-competitive scoring (`computeOutcomeScore`), note sanitization (`sanitizeInvestigatorNote`), source staleness checks (`isReferenceStale`, `summarizeSourceHealth`), schema validation (`validateScenario`), and save-state migration (`migrateProgressPayload`). |
| Storage | `src/services/heatEquityStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_heat_equity_v1` in `src/services/sensitiveStorageGuardService.js`. |
| Scenarios | `src/data/heatEquityScenarios/*.js` | Reusable data-driven synthetic wards (`suryapur-canopy-dilution.js`, `lohaganj-night-heat-pocket.js`, `neelam-nagar-cooling-desert.js`) exported from `index.js`. |
| UI Components | `src/components/heatEquityGame/` | `SpatialGridExplorer.jsx` (Grid + accessible Table view + layer switcher + outreach selector), `HeatEquityBranchingStage.jsx`, `HeatEquityDebriefPanel.jsx`, `SourceProvenancePanel.jsx`. |
| Page & Styles | `src/pages/UrbanHeatEquityDetectivePage.jsx`, `UrbanHeatEquityDetectivePage.css` | Index and scenario views with loading, empty, offline, error, and unavailable states, plain-language toggle, reduced-motion support, and focus management. |

---

## Data Models & Schemas

### Scenario Schema (`schemaVersion: "1.0.0"`)
- `slug`, `schemaVersion`, `dataVersion`
- `level` (`'foundational' | 'intermediate' | 'advanced'`), `levelNumber`
- `primaryBlindSpotType` (`'mean_dilution' | 'temporal_boundary_masking' | 'service_access_proxy_gap'`)
- `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`
- `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`
- `summary`, `plainLanguageSummary`, `problemStatement`, `outreachBudgetZones`
- `spatialGrid`: `{ gridLabel, plainLanguageGridLabel, columns, rows, aggregationNote, zones[] }`
  - Each `zone` includes `id`, `code`, `row`, `col`, `name`, `plainLanguageName`, `housingType`, `plainLanguageHousingType`, `surfaceTempC`, `nightTempC`, `treeCanopyPct`, `vulnerableHousingPct`, `coolingWalkMinutes`, `estimatedResidents`, `uncountedSharePct`, `registeredServiceSharePct`, `outreachPriorityTier`, `accessNote`, `plainLanguageAccessNote`.
- `stages[]`: Ordered stages (`spatial_scan`, optional `remedial_check`, `aggregation_diagnosis`, `outreach_prioritisation`, `privacy_guardrail`, `evidence_limits`) with deterministic `options[].nextStageId` branching, `hints[]`, `plainLanguageHints[]`, `evidenceCitation`, and optional `limitationChecklist[]`.
- `debrief`: `{ summary, plainLanguageSummary, whoWasMissing[], plainLanguageWhoWasMissing[], safeOutreachTakeaways[] }`.
- `officialReferences[]`: `{ id, title, sourceVersion, jurisdiction, effectiveDate, checkedOn, verificationStatus: 'verified' | 'stale' | 'unverified', url, note, plainLanguageNote }`.

---

## Consent-Gated Storage & Privacy Safeguards

1. **Opt-in Persistence:** Nothing is written to `localStorage` until the player clicks **Enable Progress Saving** or **Save Progress (Consent)**.
2. **Reset & Delete:** Players can restart a single scenario (`resetHeatEquityProgress`) or withdraw consent and purge all stored data (`clearAllHeatEquityProgress`).
3. **LeakGuard & Note Sanitization:** Writes pass through `safeStorageWrite` (`civicbridge_heat_equity_v1` in `sensitiveStorageGuardService.js`). `sanitizeInvestigatorNote` strips HTML angle brackets and clears notes matching Aadhaar, PAN, JWT, OTP/password, or card/account patterns.
4. **No Real PII or Credentials:** Scenarios never request identity documents, credentials, OTPs, or financial details, and `validateScenario` rejects prohibited prompts.

---

## Content Review & Source Staleness Policy

1. Every scenario and reference displays **jurisdiction**, **sourceVersion**, **effectiveDate**, and **checkedOn**.
2. References with `verificationStatus: 'verified'` must use `https://` on official `.gov.in` / `.nic.in` domains.
3. References older than `STALE_REFERENCE_DAYS` (`180` days) or marked `stale` / `unverified` automatically render warning badges and a `role="alert"` banner in `SourceProvenancePanel`.
4. `validateScenario` rejects legal or eligibility determination claims.

---

## Contributor Instructions (Adding a New Scenario)

1. Create a new scenario module in `src/data/heatEquityScenarios/<slug>.js` matching `schemaVersion: "1.0.0"`, with complete `plainLanguage*` strings and at least 4 spatial zones.
2. Export and register it in `src/data/heatEquityScenarios/index.js`.
3. Run the verification suite before opening a PR:
   ```bash
   npx vitest run src/data/heatEquityScenarios.test.js src/services/heatEquityDetectiveService.test.js src/services/heatEquityStorage.test.js src/pages/UrbanHeatEquityDetectivePage.test.jsx src/learn/LearnRoutes.test.jsx src/components/Navbar.test.jsx src/services/sensitiveStorageGuardService.test.js
   npx eslint src/data/heatEquityScenarios src/data/heatEquityScenarios.test.js src/services/heatEquityDetectiveService.js src/services/heatEquityDetectiveService.test.js src/services/heatEquityStorage.js src/services/heatEquityStorage.test.js src/services/sensitiveStorageGuardService.js src/components/heatEquityGame src/pages/UrbanHeatEquityDetectivePage.jsx src/pages/UrbanHeatEquityDetectivePage.test.jsx src/learn/routes/heat-equity-detective.js src/components/Navbar.jsx
   npm run lint:security
   npm run build
   ```
