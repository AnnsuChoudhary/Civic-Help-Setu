# Public Transit Network Rescue: Design an Equitable Last-Mile Journey (`#3545`)

An untimed, schema-driven route-planning puzzle where citizens connect fictional feeder buses, metro links, fares, and transfer windows under real-world accessibility constraints—scoring **Affordability**, **Reliability & Transfer Windows**, and **Accessibility & Inclusion**, while learning how official service-complaint routes work.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/transit-rescue-game`, `/public-transit-rescue`, and `/last-mile-journey-puzzle` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Transit Network Rescue`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/PublicTransitRescuePage.jsx`](../src/pages/PublicTransitRescuePage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/PublicTransitRescuePage.css`](../src/pages/PublicTransitRescuePage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Puzzle UI | [`src/components/transitRescue/TransitNetworkRescueGame.jsx`](../src/components/transitRescue/TransitNetworkRescueGame.jsx) | Entry briefing, corridor/mode selection, 3-dimension equity scorecard, operational fare/transfer strip, 4-stage branching, hints, reasoning & preferred-answer evidence, debrief |
| Badges & Edge States | [`src/components/transitRescue/TransitRescueBadges.jsx`](../src/components/transitRescue/TransitRescueBadges.jsx) | Synthetic & non-inference banners, modeling assumptions table, service-complaint route cards, source provenance cards, loading/empty/offline/error/unavailable states |
| Gameplay Engine | [`src/services/transitRescueEngine.js`](../src/services/transitRescueEngine.js) | Deterministic 3-dimension scoring, fare & transfer-window updates, stage restart, zero-penalty hints, provenance audit, debrief summary |
| Consent Storage | [`src/services/transitRescueStorage.js`](../src/services/transitRescueStorage.js) | Explicit-consent persistence scoped to `guest` or signed-in `user:<actorId>` via `getCurrentActor()`, schema/data version checks, PII rejection, reset & delete-all |
| Data Schema | [`src/data/transitRescueSchema.js`](../src/data/transitRescueSchema.js) | Validators, PII pattern detection, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/transitRescueScenarios.js`](../src/data/transitRescueScenarios.js) | Fictional transit corridors & legs, explicit non-forecast assumptions, 4 multi-stage levels (8 decisions), service-complaint routes, dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.transitRescueGame` and `transitRescue.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/transitRescueSchema.js`)

### 2.1 Pack, Assumptions & Complaint Routes
- `TRANSIT_RESCUE_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `nonForecastNotice`, non-empty `sources`, non-empty `assumptions`, non-empty `complaintRoutes`, non-empty `scenarios` (with at least one `availability: 'available'` scenario), and non-empty `levels`.
- Every assumption (`validateAssumptionRecord`) must set `isForecast: false` and document `id`, `parameter`, `assumedValue`, `unit`, and `rationale` so simulated fares, headways, and buffers are never presented as live transit predictions.
- Every service-complaint route (`validateComplaintRouteRecord`) documents `triggerCondition`, `primaryChannel`, `escalationChannel`, `evidenceToNote`, `slaWindow`, and `sourceIds[]`.

### 2.2 Scenario Config (`validateScenarioConfig`)
- Requires `synthetic: true` and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `commuterProfile`, `transitLegs[]`, `baselineMetrics` (`0–100` for `affordability`, `reliability`, `inclusion`), `baselineFareInr`, `baselineTransferMinutes`, and `verifiedSourceIds[]`.
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content notice instead of fabricating missing timetables or lighting data.

### 2.3 Levels, Nodes, Options & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation verifies at least one terminal node or `null`-exit path is reachable from `entryNodeId`.
- **Decision Node (`validateNode`)**: `prompt`, optional `hints[]` (zero point penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary` so every decision explains both the chosen outcome and the evidence supporting the preferred route.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`optimal_equitable | tradeoff_caution | barrier_failure`), `metricDeltas` across all 3 equity dimensions, `fareDeltaInr`, `transferMinutesDelta`, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields accept either a string or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must include `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL.
2. **Unverified Inputs (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Rendered under *Stale or Unverified References (Flagged)* with an `UNVERIFIED_SOURCE` flag.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` is older than `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Review Workflow**: Before merging content updates, reviewers verify official portal URLs, update `reviewedAt` to the verification date, confirm `effectiveDate` and `jurisdiction`, and bump `TRANSIT_RESCUE_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **No Sensitive Personal Data**: No Aadhaar, PAN, IFSC, bank account, UPI, OTP, password, or document upload inputs exist. `findSensitivePersonalData` blocks sensitive keys and patterns in both scenario authoring and persistence.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is true. Storage keys are scoped safely by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`) without storing PII.
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads cleanly (`schema_mismatch` / `data_version_mismatch`). Users can restart a single stage, reset saved progress, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getTransitDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or Corridors

1. **Add or verify sources** in `TRANSIT_RESCUE_SOURCES` (`src/data/transitRescueScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add explicit assumptions or complaint routes** in `TRANSIT_RESCUE_ASSUMPTIONS` (`isForecast: false`) or `TRANSIT_RESCUE_COMPLAINT_ROUTES` if your corridor introduces new parameters or grievance paths.
3. **Add a corridor** under `TRANSIT_RESCUE_SCENARIOS` using a fictional `CORRIDOR-*` ID and `synthetic: true`. Set `availability: "unavailable"` with an `unavailableReason` if timetable or accessibility audit details are still pending review.
4. **Author a level or decision node** with `{ standard, plain }` copy, `preferredOptionId`, `preferredEvidenceSummary`, `metricDeltas` across `affordability`, `reliability`, and `inclusion`, `fareDeltaInr`, `transferMinutesDelta`, and `evidenceSourceIds`.
5. **Bump `TRANSIT_RESCUE_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/transit-rescue-unit.test.js tests/transit-rescue-integration.test.jsx
   ```
