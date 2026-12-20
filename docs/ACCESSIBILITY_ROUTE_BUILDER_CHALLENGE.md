# Accessibility Route Builder Challenge (`#3537`)

An untimed, map-based educational challenge helping citizens and civic contributors prioritise physical, crossing, signage, and continuity repairs along fictional public corridors—and test how each repair impacts diverse access needs.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/accessibility-route-builder`, `/accessibility-route-challenge`, and `/repair-public-journey` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Accessibility Route Builder`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/AccessibilityRouteBuilderPage.jsx`](../src/pages/AccessibilityRouteBuilderPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/AccessibilityRouteBuilderPage.css`](../src/pages/AccessibilityRouteBuilderPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Interactive Map & Tester | [`src/components/accessibilityRoute/AccessibilityRouteMap.jsx`](../src/components/accessibilityRoute/AccessibilityRouteMap.jsx) | Schematic SVG corridor map, WCAG 2.1 AA tabular alternative, zoom controls, segment inspector, and 4-profile access-need journey tester |
| Game UI | [`src/components/accessibilityRoute/AccessibilityRouteBuilderGame.jsx`](../src/components/accessibilityRoute/AccessibilityRouteBuilderGame.jsx) | Entry briefing, untimed Practice/Reflection modes, 4-dimension dashboard, multi-stage branching, hints, reasoning & preferred-answer evidence, debrief |
| Badges & Edge States | [`src/components/accessibilityRoute/AccessibilityRouteBadges.jsx`](../src/components/accessibilityRoute/AccessibilityRouteBadges.jsx) | Synthetic & non-inference banners, modeling assumptions table, source provenance cards, loading/empty/offline/error/unavailable states |
| Route & Game Engine | [`src/services/accessibilityRouteEngine.js`](../src/services/accessibilityRouteEngine.js) | Deterministic scoring, live `mapPatch` folding, per-profile journey evaluation, stage restart, hint tracking, provenance audit, debrief summary |
| Consent Storage | [`src/services/accessibilityRouteStorage.js`](../src/services/accessibilityRouteStorage.js) | Explicit-consent persistence scoped to `guest` or `user:<actorId>` via `getCurrentActor()`, schema/data version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/accessibilityRouteSchema.js`](../src/data/accessibilityRouteSchema.js) | Validators for scenarios, map nodes/segments, access-need profiles, levels, PII pattern guards, provenance freshness evaluator, plain-language & i18n resolver |
| Scenario Pack | [`src/data/accessibilityRouteScenarios.js`](../src/data/accessibilityRouteScenarios.js) | Fictional ward corridors, access-need profiles, 4 multi-stage levels (8 decisions), dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.accessibilityRouteBuilder` and `routeBuilder.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/accessibilityRouteSchema.js`)

### 2.1 Pack, Assumptions & Access-Need Profiles
- `ACCESSIBILITY_ROUTE_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `nonForecastNotice`, non-empty `sources`, `assumptions` (`isForecast: false`), `accessProfiles` (`wheelchair_mobility`, `low_vision_tactile`, `deaf_hard_of_hearing`, `older_adult_stroller`), `scenarios` (at least one `availability: 'available'`), and `levels`.

### 2.2 Fictional Corridor Map Config (`validateScenarioConfig`)
- Requires `synthetic: true` and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios define `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `baselineMetrics` (`stepFreeAccess`, `crossingSafety`, `wayfindingClarity`, `restContinuity`), `verifiedSourceIds[]`, and `mapData` (`nodes[]` with coordinates and `segments[]` with `barrierCategory`, `initialStatus`, `barrierSummary`, and `affectedProfiles[]`).
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content notice with fallback switching.

### 2.3 Levels, Decision Nodes, Map Patches & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]` with reachability verified from `entryNodeId`.
- **Decision Node (`validateNode`)**: `prompt`, optional `hints[]` (zero point penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary`.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`optimal_accessible | partial_tradeoff | barrier_persists`), `metricDeltas`, optional `mapPatch` (`segmentUpdates` / `nodeUpdates`), `reasoning`, `nextNodeId`, and `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields accept a string or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must include `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL (e.g., MoHUA Harmonised Guidelines 2021, RPwD Act 2016, IRC:103-2022, DEPwD Accessible India Checklist).
2. **Unverified Inputs (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Rendered under *Stale or Unverified References (Flagged)* with `UNVERIFIED_SOURCE`.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` exceeds `DEFAULT_STALE_AFTER_DAYS` (`180` days) as `STALE_SOURCE`.
4. **Review Workflow**: Reviewers verify official URLs, confirm `jurisdiction` and `effectiveDate`, update `reviewedAt`, and bump `ACCESSIBILITY_ROUTE_DATA_VERSION` (`2026.12.1`) before merge.

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **No Sensitive Personal Data**: Zero Aadhaar, PAN, IFSC, bank account, OTP, password, or document upload inputs exist. `findSensitivePersonalData` blocks sensitive keys and value patterns in both scenarios and persistence.
- **Explicit Consent Persistence**: `saveProgressWithConsent` writes only when `readStorageConsent` is true, scoped safely to `guest` or `user:<actorId>` via `getCurrentActor()` without storing PII.
- **Educational Non-Inference**: `getDebriefSummary` enforces `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or Corridor Maps

1. **Add or verify sources** in `ACCESSIBILITY_ROUTE_SOURCES` (`src/data/accessibilityRouteScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add a fictional corridor** under `ACCESSIBILITY_ROUTE_SCENARIOS` with `synthetic: true` and `mapData` (`nodes` + `segments` referencing `affectedProfiles`).
3. **Author a stage or decision node** with `{ standard, plain }` copy, `preferredOptionId`, `preferredEvidenceSummary`, `metricDeltas`, `mapPatch`, and `evidenceSourceIds`.
4. **Bump `ACCESSIBILITY_ROUTE_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/accessibility-route-builder-unit.test.js tests/accessibility-route-builder-integration.test.jsx
   ```
