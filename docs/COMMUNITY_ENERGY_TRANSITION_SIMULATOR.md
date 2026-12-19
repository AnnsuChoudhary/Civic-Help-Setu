# Community Energy Transition Simulator (`#3548`)

An untimed, schema-driven educational strategy simulator helping citizens explore how rooftop solar, grid reliability, household affordability, land use, and equitable energy access interact in a local electricity feeder—using transparent synthetic scenarios and explicit non-forecast assumptions.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/community-energy-simulator`, `/energy-transition-simulator`, and `/local-power-mix` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Community Energy Simulator`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/CommunityEnergySimulatorPage.jsx`](../src/pages/CommunityEnergySimulatorPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/CommunityEnergySimulatorPage.css`](../src/pages/CommunityEnergySimulatorPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Simulator UI | [`src/components/energySimulator/EnergyTransitionSimulator.jsx`](../src/components/energySimulator/EnergyTransitionSimulator.jsx) | Entry briefing, scenario/mode selection, 5-dimension dashboard, illustrative mix bar, multi-stage branching, hints, reasoning & preferred-answer evidence, debrief |
| Badges & Edge States | [`src/components/energySimulator/EnergySimulatorBadges.jsx`](../src/components/energySimulator/EnergySimulatorBadges.jsx) | Synthetic & non-inference banners, modeling assumptions table, source provenance cards, loading/empty/offline/error/unavailable states |
| Simulation Engine | [`src/services/energyTransitionEngine.js`](../src/services/energyTransitionEngine.js) | Deterministic 5-dimension scoring, illustrative mix calculation, stage restart, hint tracking, provenance audit, debrief summary |
| Consent Storage | [`src/services/energyTransitionStorage.js`](../src/services/energyTransitionStorage.js) | Explicit-consent persistence scoped to guest or signed-in `getCurrentActor()?.id`, schema/data version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/energyTransitionSchema.js`](../src/data/energyTransitionSchema.js) | Validators, PII pattern detection, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/energyTransitionScenarios.js`](../src/data/energyTransitionScenarios.js) | Synthetic feeder scenarios, transparent modeling assumptions, 4 multi-stage levels (8 decisions), dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.energySimulator` and `energySim.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/energyTransitionSchema.js`)

### 2.1 Pack & Assumptions
- `ENERGY_SIM_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `nonForecastNotice`, non-empty `sources`, non-empty `assumptions`, non-empty `scenarios` (with at least one `availability: 'available'` scenario), and non-empty `levels`.
- Every assumption (`validateAssumptionRecord`) must set `isForecast: false` and document `id`, `parameter`, `assumedValue`, `unit`, and `rationale` so simulated outputs are never presented as real DISCOM or financial forecasts.

### 2.2 Scenario Config (`validateScenarioConfig`)
- Requires `synthetic: true` and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `baselineMetrics` (numbers `0–100` for `rooftopSolar`, `gridReliability`, `affordability`, `landUse`, `energyAccess`), and `verifiedSourceIds[]`.
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content notice instead of fabricating missing rules.

### 2.3 Levels, Nodes, Options & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation verifies at least one terminal node or null-exit path is reachable from `entryNodeId`.
- **Decision Node (`validateNode`)**: `prompt`, optional `hints[]` (zero point penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary` so every decision provides evidence supporting the preferred strategy.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`optimal_balance | tradeoff_caution | system_strain`), `metricDeltas` across all 5 dimensions, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields accept either a string or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must include `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL.
2. **Unverified Inputs (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Rendered under *Stale or Unverified References (Flagged)* with an `UNVERIFIED_SOURCE` flag.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` is older than `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Review Workflow**: Before merging content updates, reviewers verify official portal URLs, update `reviewedAt` to the verification date, confirm `effectiveDate` and `jurisdiction`, and bump `ENERGY_TRANSITION_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **No Sensitive Personal Data**: No Aadhaar, PAN, IFSC, bank account, OTP, password, or document upload inputs exist. `findSensitivePersonalData` blocks sensitive keys and patterns in both scenario authoring and persistence.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is true. Storage keys are scoped safely by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`) without storing PII.
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads cleanly (`schema_mismatch` / `data_version_mismatch`). Users can restart a single stage, reset saved progress, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or Scenarios

1. **Add or verify sources** in `ENERGY_TRANSITION_SOURCES` (`src/data/energyTransitionScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add explicit assumptions** in `ENERGY_TRANSITION_ASSUMPTIONS` with `isForecast: false` if your scenario introduces new parameters.
3. **Add a scenario** under `ENERGY_TRANSITION_SCENARIOS` using a fictional `WARD-*` ID and `synthetic: true`. Set `availability: "unavailable"` with an `unavailableReason` if official parameters are still pending review.
4. **Author a level or decision node** with `{ standard, plain }` copy, `preferredOptionId`, `preferredEvidenceSummary`, `metricDeltas` across all 5 dimensions, and `evidenceSourceIds`.
5. **Bump `ENERGY_TRANSITION_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/energy-transition-unit.test.js tests/energy-transition-integration.test.jsx
   ```
