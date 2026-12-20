# Public Hearing Roleplay Studio: Negotiate a Community Decision (`#3536`)

An untimed, schema-driven, multi-role civic deliberation simulation where players step into the perspectives of **residents, municipal officials, disability advocates, street vendors, and environmental groups** to review a fictional proposal, audit and submit evidence, and negotiate a documented community decision with transparent fairness scoring.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/public-hearing-roleplay-studio`, `/public-hearing-studio`, and `/community-decision-roleplay` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Public Hearing Roleplay Studio`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/PublicHearingRoleplayStudioPage.jsx`](../src/pages/PublicHearingRoleplayStudioPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/PublicHearingRoleplayStudioPage.css`](../src/pages/PublicHearingRoleplayStudioPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Studio UI | [`src/components/hearingRoleplay/PublicHearingRoleplayStudio.jsx`](../src/components/hearingRoleplay/PublicHearingRoleplayStudio.jsx) | Entry briefing, role selection, proposal review, 5-role fairness dashboard, 4-stage branching negotiation, hints, reasoning & preferred-answer evidence, documented outcome debrief |
| Badges & Panels | [`src/components/hearingRoleplay/HearingRoleplayBadges.jsx`](../src/components/hearingRoleplay/HearingRoleplayBadges.jsx) | Synthetic & non-inference banners, stakeholder role selector, evidence submission dossier, fairness assumptions table, provenance cards, loading/empty/offline/error/unavailable states |
| Simulation Engine | [`src/services/publicHearingRoleplayEngine.js`](../src/services/publicHearingRoleplayEngine.js) | Deterministic 5-stakeholder fairness scoring, equity floor, evidence grounding calculation, stage restart, hint tracking, provenance audit, and documented outcome record |
| Consent Storage | [`src/services/publicHearingRoleplayStorage.js`](../src/services/publicHearingRoleplayStorage.js) | Explicit-consent persistence scoped to `guest` or `user:<actorId>` via `getCurrentActor()`, schema/data version validation, PII rejection, reset & wipe |
| Data Schema | [`src/data/publicHearingRoleplaySchema.js`](../src/data/publicHearingRoleplaySchema.js) | Schema validators, PII pattern detection, provenance freshness evaluator, role & dimension metadata, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/publicHearingRoleplayScenarios.js`](../src/data/publicHearingRoleplayScenarios.js) | Synthetic ward proposals, evidence dossiers, fairness assumptions, 4 multi-stage levels (8 decisions), dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.publicHearingRoleplayStudio` and `hearingRoleplay.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/publicHearingRoleplaySchema.js`)

### 2.1 Pack, Assumptions & Stakeholder Dimensions
- `PUBLIC_HEARING_ROLEPLAY_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- **Five Co-Equal Dimensions (`STAKEHOLDER_DIMENSIONS`)**: `residentVoice`, `officialCompliance`, `disabilityAccess`, `vendorLivelihood`, and `environmentalStewardship`.
- **Five Lead Roles (`STAKEHOLDER_ROLE_IDS`)**: `resident`, `official`, `disability_advocate`, `vendor`, and `environmental_group`.
- `validateScenarioPack(pack)` enforces `syntheticOnly: true`, `nonForecastNotice`, non-empty `sources`, non-empty `assumptions` (each with `isForecast: false`), at least one `availability: 'available'` scenario, and non-empty `levels`.

### 2.2 Scenario Config & Evidence Dossier (`validateScenarioConfig`)
- Requires `synthetic: true` and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `proposalBrief` (`proposalCode`, `affectedZone`, `estimatedTimeline`, `contestedClauses[]`, `rolePriorities`), `baselineMetrics` (`0–100` across all 5 dimensions), `evidenceCatalog[]`, and `verifiedSourceIds[]`.
- `"unavailable"` scenarios require `unavailableReason` and render a dedicated unavailable-content state with a fallback switch action.

### 2.3 Levels, Nodes, Options & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validates reachability to a terminal node or null-exit path.
- **Decision Node (`validateNode`)**: `prompt`, optional `hints[]` (zero penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary`.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`fair_consensus | tradeoff_caution | equity_imbalance`), `outcomeClause`, `metricDeltas` across all 5 dimensions, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields accept a string or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must set `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL.
2. **Unverified Claims (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Flagged visibly as *Unverified Input (Flagged)* in both the Evidence Submission Dossier and Source Provenance panel.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any reference whose `reviewedAt` is older than `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Review Workflow**: Before merging scenario updates, contributors verify official portal links, update `reviewedAt`, confirm `jurisdiction` and `effectiveDate`, and bump `PUBLIC_HEARING_ROLEPLAY_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **No Sensitive Personal Data**: Zero Aadhaar, PAN, IFSC, bank account, OTP, password, or file upload inputs exist. `findSensitivePersonalData` blocks sensitive keys and patterns in both scenario authoring and persistence.
- **Explicit Consent Persistence**: `saveProgressWithConsent` blocks writes unless `readStorageConsent` is true. Storage keys are scoped safely by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`).
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads (`schema_mismatch` / `data_version_mismatch`). Players can restart a single stage, reset the studio, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Scenarios or Levels

1. **Register or verify sources** in `PUBLIC_HEARING_SOURCES` (`src/data/publicHearingRoleplayScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add explicit assumptions** in `PUBLIC_HEARING_ASSUMPTIONS` with `isForecast: false` if introducing new scoring parameters.
3. **Add a fictional scenario** under `PUBLIC_HEARING_SCENARIOS` using a `WARD-*` ID and `synthetic: true`, including `proposalBrief` and `evidenceCatalog`. Set `availability: "unavailable"` with an `unavailableReason` while rules are pending verification.
4. **Author a level or decision node** with `{ standard, plain }` copy, `preferredOptionId`, `preferredEvidenceSummary`, `outcomeClause`, `metricDeltas` across all 5 dimensions, and `evidenceSourceIds`.
5. **Bump `PUBLIC_HEARING_ROLEPLAY_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/public-hearing-roleplay-unit.test.js tests/public-hearing-roleplay-integration.test.jsx
   ```
