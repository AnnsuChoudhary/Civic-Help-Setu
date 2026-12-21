# Labour Rights Workplace Scenario Engine (`#3542`)

An untimed, schema-driven educational scenario engine helping workers and citizens practise choosing safe next steps across fictional workplace challenges—covering **wage delays**, **unsafe conditions**, **contract ambiguity**, and **grievance documentation**—with jurisdiction-aware official references and explicit non-advice guarantees.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/labour-rights-scenario`, `/labour-rights-game`, and `/workplace-rights-simulator` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Labour Rights Scenario Engine`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/LabourRightsScenarioPage.jsx`](../src/pages/LabourRightsScenarioPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/LabourRightsScenarioPage.css`](../src/pages/LabourRightsScenarioPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Scenario UI | [`src/components/labourRights/LabourRightsScenarioEngine.jsx`](../src/components/labourRights/LabourRightsScenarioEngine.jsx) | Entry briefing, jurisdiction/mode selector, consent & resume controls, 5-dimension dashboard, multi-stage branching, zero-penalty hints, reasoning & preferred-answer evidence, debrief |
| Badges & Edge States | [`src/components/labourRights/LabourRightsBadges.jsx`](../src/components/labourRights/LabourRightsBadges.jsx) | Educational/not-legal-advice & synthetic banners, jurisdiction-aware provenance cards, loading/empty/offline/error/unavailable states |
| Scenario Engine | [`src/services/labourRightsEngine.js`](../src/services/labourRightsEngine.js) | Deterministic 5-dimension scoring, intra-stage branching, stage restart, hint tracking, jurisdiction source filtering, non-inference debrief |
| Consent Storage | [`src/services/labourRightsStorage.js`](../src/services/labourRightsStorage.js) | Explicit-consent persistence scoped to guest or signed-in `getCurrentActor()?.id`, schema/data-version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/labourRightsSchema.js`](../src/data/labourRightsSchema.js) | Validators, PII pattern detection, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/labourRightsScenarios.js`](../src/data/labourRightsScenarios.js) | Fictional workplace scenarios across jurisdictions, 4 multi-stage branching levels, dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.labourRightsScenario` and `labourRights.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/labourRightsSchema.js`)

### 2.1 Scenario Pack
- `LABOUR_RIGHTS_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `educationalDisclaimer`, non-empty `sources`, non-empty `scenarios` (with at least one `availability: 'available'` scenario), non-empty `levels`, and zero PII matches via `findSensitivePersonalData`.

### 2.2 Scenario Config (`validateScenarioConfig`)
- Requires `synthetic: true`, `jurisdictionCode`, `jurisdiction`, and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `effectiveDate` (`YYYY-MM-DD`), `baselineMetrics` (`0–100` for `wageProtection`, `workplaceSafety`, `contractClarity`, `documentationReadiness`, `safeEscalation`), and `verifiedSourceIds[]`.
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content state with a fallback switch rather than fabricating local rules.

### 2.3 Levels, Branching Nodes, Options & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`wage_delays | unsafe_conditions | contract_ambiguity | grievance_documentation`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Reachability validation ensures every level can reach a `null` exit or `isTerminal` node from `entryNodeId`.
- **Decision Node (`validateNode`)**: `prompt`, optional `hints[]` (zero penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary` so every decision explains both the chosen outcome and the evidence supporting the preferred safe step.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`safe_preferred | partial_caution | retaliation_or_evidence_risk`), `metricDeltas` across all 5 dimensions, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields accept a plain string or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Content Authoring Workflow

1. **Verified Official References (`sourceType: "verified_official"`)**: Must set `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `jurisdictionCode`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL.
2. **Unverified Inputs (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Rendered under *Stale or Unverified Content (Visibly Flagged)* with an `UNVERIFIED_SOURCE` flag, and flagged directly in decision feedback if selected.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` is older than `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Source-Review Process**: Before publishing content updates, reviewers verify official portal URLs, update `reviewedAt`, confirm `effectiveDate` and `jurisdiction`, run `validateScenarioPack`, and bump `LABOUR_RIGHTS_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **No Sensitive Personal Data**: No Aadhaar, bank details, IFSC, UPI, OTP, password, or document upload inputs exist. `findSensitivePersonalData` blocks sensitive keys and value patterns in both scenario authoring and persistence.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is true. Storage keys are scoped safely by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`) without storing PII.
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads cleanly (`schema_mismatch` / `data_version_mismatch`). Players can restart a single stage, reset saved progress, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` enforces `educationalOnly: true`, `notLegalAdvice: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or Jurisdictions

1. **Add or verify sources** in `LABOUR_RIGHTS_SOURCES` (`src/data/labourRightsScenarios.js`) with `jurisdiction`, `jurisdictionCode`, `effectiveDate`, `reviewedAt`, and `sourceType`.
2. **Add a synthetic workplace scenario** under `LABOUR_RIGHTS_SCENARIOS` with `synthetic: true` and fictional names. Use `availability: "unavailable"` with `unavailableReason` while local rules are pending review.
3. **Author a level or branching node** with `{ standard, plain }` copy, `preferredOptionId`, `preferredEvidenceSummary`, `metricDeltas` across all 5 dimensions, and `evidenceSourceIds`.
4. **Bump `LABOUR_RIGHTS_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/labour-rights-scenario-unit.test.js tests/labour-rights-scenario-integration.test.jsx
   ```
