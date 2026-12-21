# Public Health Outbreak Information Simulator: Separate Signal from Rumour (`#3540`)

An untimed, schema-driven educational communication simulator helping citizens practice interpreting anonymised health reports, scientific uncertainty, dated official advisories, and unverified community rumours—strictly without diagnosis, medical treatment advice, or personal data collection.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/outbreak-info-simulator`, `/public-health-outbreak-simulator`, and `/signal-vs-rumour` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Outbreak Info Simulator`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/OutbreakInfoSimulatorPage.jsx`](../src/pages/OutbreakInfoSimulatorPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/OutbreakInfoSimulatorPage.css`](../src/pages/OutbreakInfoSimulatorPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Simulator UI | [`src/components/outbreakSimulator/OutbreakInfoSimulator.jsx`](../src/components/outbreakSimulator/OutbreakInfoSimulator.jsx) | Entry briefing, scenario/mode selection, 5-dimension readiness dashboard, anonymised signal/rumour dossier, multi-stage branching, zero-penalty hints, reasoning & preferred-answer evidence, debrief |
| Badges & Edge States | [`src/components/outbreakSimulator/OutbreakSimulatorBadges.jsx`](../src/components/outbreakSimulator/OutbreakSimulatorBadges.jsx) | Fictional/non-clinical & non-inference banners, `SignalFeedCard`, rules/assumptions table, split official vs flagged provenance cards, loading/empty/offline/error/unavailable states |
| Simulation Engine | [`src/services/outbreakSimulatorEngine.js`](../src/services/outbreakSimulatorEngine.js) | Deterministic 5-dimension scoring, communication snapshot, stage restart, hint tracking, provenance audit, non-clinical/non-inference debrief summary |
| Consent Storage | [`src/services/outbreakSimulatorStorage.js`](../src/services/outbreakSimulatorStorage.js) | Explicit-consent persistence scoped to guest or signed-in `getCurrentActor()?.id`, schema/data version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/outbreakSimulatorSchema.js`](../src/data/outbreakSimulatorSchema.js) | Validators, PII pattern detection, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/outbreakSimulatorScenarios.js`](../src/data/outbreakSimulatorScenarios.js) | Fictional district scenarios, transparent rules/assumptions, 4 multi-stage levels (8 decisions), dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.outbreakSimulator` and `outbreakSim.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/outbreakSimulatorSchema.js`)

### 2.1 Pack & Assumptions
- `OUTBREAK_SIM_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `nonClinicalOnly: true`, `nonClinicalNotice`, `nonInferenceNotice`, non-empty `sources`, non-empty `assumptions`, non-empty `scenarios` (with at least one `availability: 'available'` scenario), and non-empty `levels`.
- Every assumption (`validateAssumptionRecord`) must set `isForecast: false` and `medicalAdvice: false`, documenting `id`, `parameter`, `assumedValue`, `unit`, and `rationale`.

### 2.2 Scenario Config (`validateScenarioConfig`)
- Requires `synthetic: true`, `nonClinical: true`, and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `baselineMetrics` (numbers `0–100` for `sourceVerification`, `uncertaintyClarity`, `rumourContainment`, `publicTrust`, `nonClinicalSafety`), and `verifiedSourceIds[]`.
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content panel instead of fabricating missing rules.

### 2.3 Levels, Nodes, Feed Items, Options & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`: `rumour_triage`, `advisory_verification`, `uncertainty_framing`, `risk_communication`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation ensures a terminal path (`nextNodeId: null`) is reachable from `entryNodeId`.
- **Decision Node (`validateNode`)**: `prompt`, `feedItems[]` (anonymised dossier cards validated by `validateFeedItem`), optional `hints[]` (zero point penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary` so every decision surfaces evidence supporting the preferred answer.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`verified_signal_action | caution_partial_verify | rumour_amplification`), `metricDeltas` across all 5 dimensions, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields accept either a string or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must include `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official public health portal URL.
2. **Unverified Rumours (`sourceType: "unverified_rumour"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Rendered under *Stale or Unverified References (Flagged)* with an `UNVERIFIED_SOURCE` flag.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` is older than `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Review Workflow**: Before merging content updates, reviewers verify official public health portal URLs (`idsp.mohfw.gov.in`, `ncdc.mohfw.gov.in`, `mohfw.gov.in`, state health portals), update `reviewedAt` to the verification date, confirm `effectiveDate` and `jurisdiction`, and bump `OUTBREAK_SIM_DATA_VERSION` (`2026.12.1`).

---

## 4. Non-Clinical, Privacy & Non-Inference Guarantees

- **No Diagnosis or Treatment Advice**: Scenario content and UI banners explicitly prohibit diagnosing conditions or recommending medications/dosages; symptomatic questions are directed to qualified clinicians, nearest PHCs, or Helpline 104.
- **No Sensitive Personal Data**: Zero Aadhaar, PAN, IFSC, bank account, OTP, password, patient-name, or file-upload fields exist. `findSensitivePersonalData` blocks sensitive keys and patterns in both scenario authoring and persistence.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is true. Storage keys are scoped safely by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`) without storing PII.
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads cleanly (`schema_mismatch` / `data_version_mismatch`). Users can restart a single stage, reset saved progress, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, `medicalAdviceProvided: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or Scenarios

1. **Add or verify sources** in `OUTBREAK_SIM_SOURCES` (`src/data/outbreakSimulatorScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add explicit assumptions** in `OUTBREAK_SIM_ASSUMPTIONS` with `isForecast: false` and `medicalAdvice: false` if your scenario introduces new parameters.
3. **Add a fictional scenario** under `OUTBREAK_SIM_SCENARIOS` using a fictional `DISTRICT-*` ID, `synthetic: true`, and `nonClinical: true`. Set `availability: "unavailable"` with an `unavailableReason` if official source verification is still pending.
4. **Author a level or decision node** with `{ standard, plain }` copy, anonymised `feedItems[]`, `preferredOptionId`, `preferredEvidenceSummary`, `metricDeltas` across all 5 dimensions, and `evidenceSourceIds`.
5. **Bump `OUTBREAK_SIM_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/outbreak-simulator-unit.test.js tests/outbreak-simulator-integration.test.jsx
   ```
