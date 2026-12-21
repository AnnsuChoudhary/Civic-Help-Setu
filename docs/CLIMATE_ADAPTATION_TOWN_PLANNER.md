# Climate Adaptation Town Planner (`#3534`)

An inclusive, untimed, schema-driven city-planning simulation where learners place shade, drainage, drinking water points, accessible routes, and cooling spaces across fictional wards under budget and climate constraints—complete with scenario replay, trade-off explanations, and localised data adapters.

---

## 1. Routes, Components & Architecture

| Layer | Path | Responsibility |
| --- | --- | --- |
| Route Registry | [`src/learn/routes/climate-adaptation-town-planner.js`](../src/learn/routes/climate-adaptation-town-planner.js) | Registers `/learn/climate-adaptation-town-planner` and `/learn/climate-adaptation-town-planner/:scenarioId` via `LearnRoutes` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Adds active-route matching and Explore drawer link |
| Locales | [`src/locales/en.json`](../src/locales/en.json) | Adds `nav.climateTownPlanner` and `climateTownPlanner.*` strings |
| Page Wrapper | [`src/pages/ClimateAdaptationTownPlannerPage.jsx`](../src/pages/ClimateAdaptationTownPlannerPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styles | [`src/pages/ClimateAdaptationTownPlannerPage.css`](../src/pages/ClimateAdaptationTownPlannerPage.css) | Mobile-first responsive grid (`320px`+ to desktop), `44px` touch targets, `:focus-visible`, and `prefers-reduced-motion` |
| Game Workspace | [`src/components/climatePlanner/ClimateTownPlannerGame.jsx`](../src/components/climatePlanner/ClimateTownPlannerGame.jsx) | Entry screen, localised adapter picker, untimed Practice/Guided mode toggle, 4-stage stepper, feedback & edge states |
| Ward Grid UI | [`src/components/climatePlanner/WardGridPlanner.jsx`](../src/components/climatePlanner/WardGridPlanner.jsx) | Keyboard-navigable ward zone grid, 5 intervention types, budget/water telemetry, live synergies & trade-offs |
| Replay & Debrief | [`src/components/climatePlanner/ScenarioReplayDebrief.jsx`](../src/components/climatePlanner/ScenarioReplayDebrief.jsx) | Interactive step-by-step Scenario Replay, resilience scorecards, non-inference notice, and source cards |
| Badges & Edge States | [`src/components/climatePlanner/ClimatePlannerBadges.jsx`](../src/components/climatePlanner/ClimatePlannerBadges.jsx) | Synthetic/Non-Inference banners, `OfflineNoticeBanner`, `ConsentPrivacyBar`, `ProvenanceAndSourcesPanel`, and Loading/Empty/Error/Unavailable panels |
| Deterministic Engine | [`src/services/climatePlannerEngine.js`](../src/services/climatePlannerEngine.js) | Pure simulation, budget/slot/water checks, synergy & trade-off rules, branching, replay timeline, and non-inference debrief |
| Localised Adapters | [`src/services/climatePlannerAdapters.js`](../src/services/climatePlannerAdapters.js) | Regional climate adapters (`up-gangetic-plain`, `coastal-humid-delta`, `semi-arid-water-scarce`, and unavailable `mountain-cold-draft`) |
| Consent Storage | [`src/services/climatePlannerStorage.js`](../src/services/climatePlannerStorage.js) | Explicit-consent `localStorage` persistence under allowlisted `chs_climate_town_planner_v1` |
| Storage Allowlist | [`src/services/sensitiveStorageGuardService.js`](../src/services/sensitiveStorageGuardService.js) | Registers `chs_climate_town_planner_v1` (`consentRequired: true`) |
| Schemas & Guards | [`src/data/climatePlannerSchema.js`](../src/data/climatePlannerSchema.js) | Version `1.0.0` validators, PII rejection, legal-overclaim rejection, provenance & 180-day staleness checks |
| Synthetic Data | [`src/data/climatePlannerScenarios.js`](../src/data/climatePlannerScenarios.js) | Synthetic ward scenarios, 5 adaptation interventions, and dated official + flagged unverified sources |

---

## 2. Data Schemas (`schemaVersion: "1.0.0"`)

### 2.1 Scenario Pack (`validateScenarioPack`)
- `schemaVersion`: Must be in `SUPPORTED_SCHEMA_VERSIONS` (`["1.0.0"]`).
- `dataVersion`: Release tag (e.g. `2026.12.21-r1`) checked during persisted-session resume.
- `reviewedAt`: ISO `YYYY-MM-DD` date of last pack review.
- `isSynthetic`: Must be `true`; `syntheticNotice` and `nonInferenceNotice` are mandatory.
- `sources`: Dictionary of dated source records keyed by ID.
- `interventions`: Array containing all 5 required `INTERVENTION_TYPES` (`shade`, `drainage`, `water_point`, `accessible_route`, `cooling_space`), each with `costLakhs`, `effects`, `waterDemandUnits`, `tradeoffNote`, and `evidenceSourceIds`.
- `scenarios`: Map of ward scenarios keyed by slug.

### 2.2 Ward Scenario & Zone (`validateScenario`, `validateWardZone`)
- `availability`: `"available"` or `"unavailable"` (requires `unavailableReason`).
- `budgetLakhs`: Positive numeric capital grant cap.
- `climateConstraints`: `{ peakHeatAnomalyC, monsoonSurgeMmHr, minHeatSafetyTarget, minFloodResilienceTarget, minUniversalAccessTarget, maxWaterDrawUnits }`.
- `zones[]`: Minimum 3 zones per active ward; each zone defines `id`, `name`, `context`, `heatHazard` (0–100), `floodHazard` (0–100), `accessBarrier` (0–100), `vulnerableGroup`, `recommendedTypes[]`, and `maxSlots`.
- `stages[]`: Ordered multi-stage progression across `hazard_audit`, `intervention_placement`, `climate_stress_branch`, and `debrief_replay`.

### 2.3 Text Blocks & Localisation (`resolveTextVariant`)
Any user-facing copy accepts a string or structured object:
```js
{
  standard: 'Standard descriptive copy.',
  plain: 'Short plain-language copy.',
  i18nKey: 'optional.locale.key',
  locales: { hi: 'Optional localised string' }
}
```

### 2.4 Localised Data Adapters (`validateLocalisedAdapter`)
Each adapter in `CLIMATE_ADAPTERS` defines `id`, `label`, `availability`, `jurisdictionContext`, `effectiveDate`, `reviewedAt`, `climateMultipliers` (`heatSafetyWeight`, `floodResilienceWeight`, `waterSecurityWeight`, `universalAccessWeight`, `peakHeatDeltaC`, `monsoonDeltaMmHr`, `waterCapDelta`), and `localGuidance`. Unavailable adapters must supply `unavailableReason`.

---

## 3. Source-Review, Staleness & Safety Policy

1. **Dated Official Sources (`sourceType: "verified_official"`)**: Must include `official: true`, `verificationStatus: "verified"`, `authority`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` URL.
2. **Staleness Flagging (`STALE_SOURCE`)**: `evaluateSourceProvenance` flags any source whose `reviewedAt` exceeds `180` days from the reference date so contributors re-verify guidelines regularly.
3. **Unverified Community Notes (`sourceType: "unverified_community"`)**: Rendered separately from official guidance and visibly flagged `UNVERIFIED_SOURCE`.
4. **Zero Sensitive Personal Data & Non-Determination**: `findSensitivePersonalData` and `findProhibitedLegalClaims` block Aadhaar, PAN, IFSC, UPI, passwords, OTPs, and legal/entitlement claims during schema validation and storage writes. `getDebriefSummary` enforces `untimed: true`, `competitiveRanking: false`, and `null` for all personal legal/risk/eligibility inferences.

---

## 4. Content Authoring Workflow: Adding a New Ward or Level

1. **Verify or add sources** in `CLIMATE_PLANNER_SOURCES` (`src/data/climatePlannerScenarios.js`) with accurate `jurisdiction`, `effectiveDate`, and `reviewedAt`.
2. **Author a synthetic ward** under `CLIMATE_PLANNER_SCENARIO_PACK.scenarios` using clearly fictional identifiers (`Fictional Ward #SYN-...`), `isSynthetic: true`, 3+ zones, and `standard` + `plain` text blocks.
3. **Add or tune a regional adapter** in `src/services/climatePlannerAdapters.js` if introducing a new climate zone; set `availability: "unavailable"` until engineering thresholds are verified.
4. **Update `CLIMATE_PLANNER_DATA_VERSION`** whenever scenario/adapter rules change so outdated cached browser sessions safely prompt a clean reset.
5. **Run all verification tests**:
   ```bash
   npx vitest run tests/climate-adaptation-town-planner-unit.test.js tests/climate-adaptation-town-planner-integration.test.jsx
   ```
