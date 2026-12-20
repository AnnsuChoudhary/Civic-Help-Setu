# Forest Commons Stewardship Game (`#3544`)

An untimed, schema-driven collaborative educational game using fictional forest villages, community commons zones, and conservation constraints to teach the distinction between Individual Forest Rights (IFR), Community Rights (CR), Community Forest Resource Rights (CFR), and Section 5 ecological duties—backed by dated official references.

> **Relationship to `/forest-rights-workspace` (`#3782`)**: The existing Forest Rights Workspace provides operational Form A/B/C evidence checklists and Gram Sabha resolution templates. This module (`/forest-commons-game`) is a separate educational strategy game and links back to the workspace without duplicating or altering it.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/forest-commons-game`, `/forest-commons-stewardship`, and `/forest-rights-map-game` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Forest Commons Game`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/ForestCommonsGamePage.jsx`](../src/pages/ForestCommonsGamePage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/ForestCommonsGamePage.css`](../src/pages/ForestCommonsGamePage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Game UI | [`src/components/forestCommons/ForestCommonsGame.jsx`](../src/components/forestCommons/ForestCommonsGame.jsx) | Entry briefing, village/mode/role selection, 5-dimension dashboard, multi-stage branching, zero-penalty hints, reasoning & preferred-answer evidence, debrief |
| Interactive Map | [`src/components/forestCommons/ForestCommonsMap.jsx`](../src/components/forestCommons/ForestCommonsMap.jsx) | Keyboard-navigable fictional village commons map showing zone claim types, ecological sensitivity, and active stage targets |
| Badges & Edge States | [`src/components/forestCommons/ForestCommonsBadges.jsx`](../src/components/forestCommons/ForestCommonsBadges.jsx) | Fictional-data & non-inference banners, Rights vs. Duties key, source provenance cards, loading/empty/offline/error/unavailable states |
| Game Engine | [`src/services/forestCommonsEngine.js`](../src/services/forestCommonsEngine.js) | Deterministic 5-dimension scoring, rights-vs-safeguards snapshot, stage restart, hint tracking, provenance audit, debrief summary |
| Consent Storage | [`src/services/forestCommonsStorage.js`](../src/services/forestCommonsStorage.js) | Explicit-consent persistence scoped to guest or signed-in `getCurrentActor()?.id`, schema/data version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/forestCommonsSchema.js`](../src/data/forestCommonsSchema.js) | Validators for sources, map zones, scenarios, levels, nodes, options, hints, PII guards, provenance freshness, and i18n/plain-language text resolver |
| Scenario Pack | [`src/data/forestCommonsScenarios.js`](../src/data/forestCommonsScenarios.js) | Fictional village scenarios (`VILLAGE-SAL-01`, `VILLAGE-SHOLA-02`, `VILLAGE-MANGROVE-03`), 4 multi-stage levels (8 decisions), dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.forestCommonsGame` and `forestGame.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/forestCommonsSchema.js`)

### 2.1 Pack, Sources & Map Zones
- `FOREST_GAME_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `educationalNotice`, non-empty `sources`, non-empty `scenarios` (with at least one `availability: 'available'` scenario), and non-empty `levels`.
- Every `mapZone` (`validateMapZone`) must set `synthetic: true` and specify `claimCategory` (`IFR | CR | CFR | DUTY_SAFEGUARD`), `ecologicalSensitivity` (`low | moderate | high | critical`), `resourceSummary`, and `safeguardDuty`.

### 2.2 Scenario Config (`validateScenarioConfig`)
- Requires `synthetic: true` and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), at least 3 `mapZones`, `baselineMetrics` (`0–100` for `individualTenure`, `communityCommons`, `ecologicalIntegrity`, `dutyCompliance`, `participatoryEquity`), and `verifiedSourceIds[]`.
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content notice instead of fabricating missing rules.

### 2.3 Levels, Nodes, Options & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation verifies at least one terminal node or null-exit path is reachable from `entryNodeId`.
- **Decision Node (`validateNode`)**: `prompt`, `mapZoneId`, optional `hints[]` (zero point penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary` so every choice explains the evidence behind the preferred strategy.
- **Option (`validateOption`)**: `id`, `label`, `rightVsDutyTag`, non-negative `points`, `outcomeKind` (`optimal_stewardship | tradeoff_caution | commons_strain`), `metricDeltas` across all 5 dimensions, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields accept a string or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must include `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL.
2. **Unverified Inputs (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Isolated under *Stale or Unverified References (Flagged)* with an `UNVERIFIED_SOURCE` flag.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` is older than `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Review Workflow**: Before merging content updates, reviewers verify official portal URLs (`tribal.nic.in`, `nbaindia.org`, or state nodal gazettes), update `reviewedAt` to the verification date, confirm `effectiveDate` and `jurisdiction`, and bump `FOREST_COMMONS_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **No Sensitive Personal Data**: Zero Aadhaar, bank account, IFSC, password, OTP, or document upload inputs exist. `findSensitivePersonalData` blocks sensitive keys and patterns in both scenario authoring and persistence.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is true. Storage keys are scoped safely by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`).
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads cleanly (`schema_mismatch` / `data_version_mismatch`). Players can restart a stage, reset the game, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or Villages

1. **Add or verify sources** in `FOREST_COMMONS_SOURCES` (`src/data/forestCommonsScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add a fictional village scenario** under `FOREST_COMMONS_SCENARIOS` using a fictional `VILLAGE-*` ID, `synthetic: true`, and at least 3 `mapZones`. Set `availability: "unavailable"` with an `unavailableReason` if regional rules are still pending review.
3. **Author a level or decision node** with `{ standard, plain }` copy, `mapZoneId`, `preferredOptionId`, `preferredEvidenceSummary`, `rightVsDutyTag`, `metricDeltas` across all 5 dimensions, and `evidenceSourceIds`.
4. **Bump `FOREST_COMMONS_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/forest-commons-game-unit.test.js tests/forest-commons-game-integration.test.jsx
   ```
