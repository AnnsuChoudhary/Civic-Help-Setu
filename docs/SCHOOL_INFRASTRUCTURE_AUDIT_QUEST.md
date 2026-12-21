# School Infrastructure Audit Quest (`#3541`)

An untimed, schema-driven educational inspection game where players audit a fictional public school across sanitation/toilets, safe drinking water, universal accessibility, campus safety, and learning resources—producing a structured, child-safe observation report and learning the appropriate complaint and escalation channels.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/school-infrastructure-audit-quest`, `/school-audit-quest`, and `/school-infrastructure-quest` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`School Audit Quest`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/SchoolAuditQuestPage.jsx`](../src/pages/SchoolAuditQuestPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/SchoolAuditQuestPage.css`](../src/pages/SchoolAuditQuestPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Quest UI | [`src/components/schoolAudit/SchoolAuditQuest.jsx`](../src/components/schoolAudit/SchoolAuditQuest.jsx) | Entry briefing, school & untimed mode selector, 5-zone stepper, 5-dimension dashboard, branching inspection points, zero-penalty hints, reasoning + preferred-answer evidence, live report, and debrief |
| Badges & Edge States | [`src/components/schoolAudit/SchoolAuditBadges.jsx`](../src/components/schoolAudit/SchoolAuditBadges.jsx) | Synthetic & non-inference banners, structured observation report card, complaint channel guide, source provenance panel, loading/empty/offline/error/unavailable states |
| Quest Engine | [`src/services/schoolAuditEngine.js`](../src/services/schoolAuditEngine.js) | Deterministic 5-dimension scoring, structured observation report builder, stage restart, hint tracking, provenance summary, and non-inference debrief |
| Consent Storage | [`src/services/schoolAuditStorage.js`](../src/services/schoolAuditStorage.js) | Explicit-consent persistence scoped to guest or signed-in `getCurrentActor()?.id`, schema/data version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/schoolAuditSchema.js`](../src/data/schoolAuditSchema.js) | Validators, PII & child-safety pattern guards, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/schoolAuditScenarios.js`](../src/data/schoolAuditScenarios.js) | Fictional schools (`SCH-SYNTH-01`..`03`), 5 complaint channels, 5 multi-stage levels (10 decisions), dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.schoolAuditQuest` and `schoolAudit.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/schoolAuditSchema.js`)

### 2.1 Scenario Pack & Fictional Schools
- `SCHOOL_AUDIT_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` enforces `syntheticOnly: true`, valid `childSafetyNotice`, zero sensitive PII, non-empty `sources`, non-empty `complaintChannels`, at least one `availability: 'available'` scenario, and non-empty `levels`.
- Every scenario (`validateScenarioConfig`) requires `synthetic: true`, `syntheticSchoolCode`, `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios define `baselineMetrics` (`0–100` for `toilets`, `drinkingWater`, `accessibility`, `safety`, `learningResources`) and `verifiedSourceIds[]`.
- `"unavailable"` scenarios define `unavailableReason` and render an explicit unavailable-content notice instead of inventing missing standards.

### 2.2 Levels, Inspection Nodes, Options & Observation Entries
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation checks that at least one terminal or `nextNodeId: null` path is reachable from `entryNodeId`.
- **Node (`validateNode`)**: `title`, `inspectionScene`, `prompt`, optional `hints[]` (zero score penalty), at least 2 `options[]`, a valid `preferredOptionId`, and `preferredEvidenceSummary`.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`actionable_evidence | partial_observation | weak_or_misrouted`), `severity` (`critical | moderate | advisory`), `metricDeltas`, `recordedFinding`, `evidenceCaptured`, `recommendedChannelId`, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Complaint Channels (`validateComplaintChannel`)**: `id`, `tier`, `name`, `whenToUse`, `requiredEvidence`, `expectedResponseWindow`, `jurisdiction`.
- **Localisation & Plain Language**: Text blocks accept a string or `{ standard, plain, i18nKey }` resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must specify `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL.
2. **Unverified Inputs (`sourceType: "unverified_community"`)**: Must specify `official: false` and `verificationStatus: "unverified"`. Flagged under *Stale or Unverified References (Flagged)* with `UNVERIFIED_SOURCE`.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any reference whose `reviewedAt` exceeds `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date with `STALE_SOURCE`.
4. **Contributor Review Checklist**: Verify official portal URLs, confirm `jurisdiction` and `effectiveDate`, update `reviewedAt` to the verification date, and bump `SCHOOL_AUDIT_DATA_VERSION` (`2026.12.1`).

---

## 4. Child Privacy, Consent & Non-Inference Guarantees

- **Zero Sensitive Personal Data**: No Aadhaar, PAN, IFSC, bank account, UPI, OTP, password, student name, or photo upload fields exist. `findSensitivePersonalData` blocks sensitive keys and patterns in both scenario packs and persisted progress.
- **Explicit Consent Persistence**: `saveProgressWithConsent` rejects writes unless `readStorageConsent` is true. Storage namespaces isolate `guest` vs `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`) without storing PII.
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads (`schema_mismatch` / `data_version_mismatch`). Players can restart any zone, reset the quest, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or Scenarios

1. **Add or verify official references** in `SCHOOL_AUDIT_SOURCES` (`src/data/schoolAuditScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and `sourceType`.
2. **Add a fictional school scenario** in `SCHOOL_AUDIT_SCENARIOS` using a `SCH-SYNTH-*` ID and `synthetic: true` (or `availability: "unavailable"` while norms are pending review).
3. **Author new inspection zones or nodes** with `{ standard, plain }` copy, `preferredOptionId`, `preferredEvidenceSummary`, `recordedFinding`, `evidenceCaptured`, `recommendedChannelId`, `metricDeltas`, and `evidenceSourceIds`.
4. **Bump `SCHOOL_AUDIT_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/school-audit-quest-unit.test.js tests/school-audit-quest-integration.test.jsx
   ```
