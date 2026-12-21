# Local Water Commons Simulation (`#3538`)

An untimed, schema-driven educational systems game helping citizens explore how watershed recharge, groundwater extraction, pipe leakage, contamination alerts, household demand, and tail-end equity interact—using transparent synthetic scenarios, explicit non-forecast assumptions, and privacy-safe community reporting pathways.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/water-commons-simulator`, `/water-commons`, and `/watershed-simulation` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Local Water Commons Simulation`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/WaterCommonsSimulatorPage.jsx`](../src/pages/WaterCommonsSimulatorPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/WaterCommonsSimulatorPage.css`](../src/pages/WaterCommonsSimulatorPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Simulator UI | [`src/components/waterCommons/WaterCommonsSimulator.jsx`](../src/components/waterCommons/WaterCommonsSimulator.jsx) | Entry briefing, scenario/mode selection, 5-dimension dashboard, illustrative water-balance bar, multi-stage branching, hints, reasoning & preferred-answer evidence, debrief |
| Watershed Schematic | [`src/components/waterCommons/WaterCommonsMap.jsx`](../src/components/waterCommons/WaterCommonsMap.jsx) | Keyboard-navigable 5-node fictional watershed schematic (`catchment`, `aquifer`, `distribution`, `quality_node`, `household_cluster`) with live risk badges and reporting channels |
| Badges, Pathways & Edge States | [`src/components/waterCommons/WaterCommonsBadges.jsx`](../src/components/waterCommons/WaterCommonsBadges.jsx) | Synthetic & non-inference banners, community reporting pathways panel, modeling assumptions table, source provenance cards, loading/empty/offline/error/unavailable states |
| Simulation Engine | [`src/services/waterCommonsEngine.js`](../src/services/waterCommonsEngine.js) | Deterministic 5-dimension scoring, illustrative water-balance calculation, stage restart, hint tracking, provenance audit, debrief summary |
| Consent Storage | [`src/services/waterCommonsStorage.js`](../src/services/waterCommonsStorage.js) | Explicit-consent persistence scoped to guest or signed-in `getCurrentActor()?.id`, schema/data version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/waterCommonsSchema.js`](../src/data/waterCommonsSchema.js) | Validators (pack, assumptions, watershed zones, reporting pathways, levels, nodes, options), PII pattern detection, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/waterCommonsScenarios.js`](../src/data/waterCommonsScenarios.js) | Synthetic watershed scenarios (`BASIN-*`), transparent modeling assumptions, 5 watershed zones, 4 community reporting pathways, 4 multi-stage levels (8 decisions), dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.waterCommonsSimulator` and `waterCommons.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/waterCommonsSchema.js`)

### 2.1 Pack, Assumptions & Watershed Nodes
- `WATER_COMMONS_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `nonForecastNotice`, non-empty `sources`, `assumptions`, `watershedZones`, `reportingPathways`, `scenarios` (with at least one `availability: 'available'` scenario), and `levels`.
- Every assumption (`validateAssumptionRecord`) must set `isForecast: false` and document `id`, `parameter`, `assumedValue`, `unit`, and `rationale` so simulated outputs are never presented as real aquifer or municipal utility forecasts.
- Every watershed zone (`validateWatershedZone`) must specify `id`, `kind` (`catchment | aquifer | distribution | quality_node | household_cluster`), `name`, `roleSummary`, `riskIndicator`, and `reportingChannel`.
- Every community reporting pathway (`validateReportingPathway`) must cite a known `sourceId` and document `issueType`, `firstPointOfContact`, `escalationChannel`, `evidenceToCollect` (without personal IDs), and optional `internalRoute` linking to existing Civic Help Setu water guides.

### 2.2 Scenario Config (`validateScenarioConfig`)
- Requires `synthetic: true` and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `baselineMetrics` (numbers `0–100` for `watershedRecharge`, `leakageControl`, `waterQuality`, `householdSupply`, `accessEquity`), and `verifiedSourceIds[]`.
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content notice instead of fabricating missing rules.

### 2.3 Levels, Nodes, Options & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation verifies at least one terminal node or null-exit path is reachable from `entryNodeId`.
- **Decision Node (`validateNode`)**: `prompt`, optional `hints[]` (zero point penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary` so every decision provides evidence supporting the preferred balanced strategy.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`optimal_balance | tradeoff_caution | system_strain`), `metricDeltas` across all 5 dimensions, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields accept either a string or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must include `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL.
2. **Unverified Inputs (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Rendered under *Stale or Unverified References (Flagged)* with an `UNVERIFIED_SOURCE` flag.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` is older than `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Review Workflow**: Before merging content updates, reviewers verify official portal URLs (e.g., JJM WQMIS, BIS/CPHEEO, Atal Bhujal/CGWB, AMRUT 2.0), update `reviewedAt` to the verification date, confirm `effectiveDate` and `jurisdiction`, and bump `WATER_COMMONS_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **No Sensitive Personal Data**: No Aadhaar, PAN, IFSC, bank account, OTP, password, or document upload inputs exist. `findSensitivePersonalData` blocks sensitive keys and patterns in both scenario authoring and persistence.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is true. Storage keys are scoped safely by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`) without storing PII.
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads cleanly (`schema_mismatch` / `data_version_mismatch`). Users can restart a single stage, reset saved progress, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or Scenarios

1. **Add or verify sources** in `WATER_COMMONS_SOURCES` (`src/data/waterCommonsScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add explicit assumptions or reporting pathways** in `WATER_COMMONS_ASSUMPTIONS` (`isForecast: false`) and `WATER_COMMONS_REPORTING_PATHWAYS` if introducing new basin dynamics.
3. **Add a scenario** under `WATER_COMMONS_SCENARIOS` using a fictional `BASIN-*` ID and `synthetic: true`. Set `availability: "unavailable"` with an `unavailableReason` if regional parameters are still pending review.
4. **Author a level or decision node** with `{ standard, plain }` copy, `preferredOptionId`, `preferredEvidenceSummary`, `metricDeltas` across all 5 dimensions, and `evidenceSourceIds`.
5. **Bump `WATER_COMMONS_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/water-commons-unit.test.js tests/water-commons-integration.test.jsx
   ```
