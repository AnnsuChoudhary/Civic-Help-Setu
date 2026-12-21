# Civic Language Decoder (`#3546`)

An untimed, schema-driven civic literacy puzzle game where players decode **fictional bureaucratic government notices** to identify statutory deadlines, safe required actions, and official appeal routes—then compare their answers side-by-side against a **reviewed plain-language explanation** backed by dated official references.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/civic-language-decoder`, `/language-decoder`, and `/notice-decoder` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Civic Language Decoder`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/CivicLanguageDecoderPage.jsx`](../src/pages/CivicLanguageDecoderPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/CivicLanguageDecoderPage.css`](../src/pages/CivicLanguageDecoderPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Decoder UI | [`src/components/languageDecoder/CivicLanguageDecoder.jsx`](../src/components/languageDecoder/CivicLanguageDecoder.jsx) | Entry briefing, untimed/guided mode selection, fictional notice selector, 4-stage decoding flow, keyboard arrow/Enter navigation, zero-penalty hints, immediate side-by-side comparison feedback, debrief ledger |
| Badges & Edge States | [`src/components/languageDecoder/DecoderBadges.jsx`](../src/components/languageDecoder/DecoderBadges.jsx) | Fictional & non-inference banners, highlighted notice clause viewer, dated official & flagged source cards, loading/empty/offline/error/unavailable states |
| Game Engine | [`src/services/civicLanguageDecoderEngine.js`](../src/services/civicLanguageDecoderEngine.js) | Deterministic 4-skill scoring, clause-level branching, player-vs-reviewed comparison builder, stage restart, provenance summary, debrief summary |
| Consent Storage | [`src/services/civicLanguageDecoderStorage.js`](../src/services/civicLanguageDecoderStorage.js) | Explicit-consent persistence scoped to `guest` or `user:<actorId>` via `getCurrentActor()`, schema/data version checks, PII rejection, reset & delete |
| Data Schema | [`src/data/civicLanguageDecoderSchema.js`](../src/data/civicLanguageDecoderSchema.js) | Pack/scenario/clause/level/node/option validators, PII pattern guards, source provenance evaluator, plain-language & i18n resolver |
| Scenario Pack | [`src/data/civicLanguageDecoderScenarios.js`](../src/data/civicLanguageDecoderScenarios.js) | Fictional property tax & electricity disconnection notices, paused unavailable notice, 4-stage decoding levels, dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.civicLanguageDecoder` and `languageDecoder.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/civicLanguageDecoderSchema.js`)

### 2.1 Scenario Pack & Versioning
- `DECODER_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `educationalDisclaimer`, non-empty `sources`, non-empty `scenarios` (with at least one `availability: 'available'` scenario), non-empty `levels`, and zero PII matches (`findSensitivePersonalData`).

### 2.2 Fictional Notice Scenarios (`validateScenarioConfig`)
- Requires `synthetic: true`, `fictionalBadge`, and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `noticeCode`, `issuingAuthority`, `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `baselineSkills` (`0–100` for `jargonTranslation`, `deadlineExtraction`, `requiredActionMapping`, `appealRouteVerification`), at least 3 numbered `clauses[]`, `reviewedPlainBrief` (`summary`, `deadlineSummary`, `requiredActionSummary`, `appealRouteSummary`), and `verifiedSourceIds[]`.
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content notice instead of fabricating missing rules.

### 2.3 Levels, Nodes, Comparisons & Hints
- **Level (`validateLevel`)**: `id`, optional `scenarioId`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation guarantees at least one terminal (`nextNodeId: null`) completion path is reachable from `entryNodeId`.
- **Node (`validateNode`)**: `clauseId`, `prompt`, optional zero-penalty `hints[]`, at least 2 `options[]`, valid `preferredOptionId`, `preferredEvidenceSummary`, and `reviewedPlainComparison` (`categoryLabel`, `reviewedPlainExplanation`, `keyTakeaway`, `clauseCitation`).
- **Option (`validateOption`)**: `id`, `label`, `decodedAnswerText`, non-negative `points`, `outcomeKind` (`accurate_decode | partial_decode | misread_notice`), `skillDeltas` across all 4 skills, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text blocks accept either strings or `{ standard, plain, i18nKey }` resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must include `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL.
2. **Unverified Content (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Rendered under *Stale or Unverified References (Flagged)* with an `UNVERIFIED_SOURCE` flag.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` exceeds `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Review Workflow**: Before publishing new notices or levels, reviewers verify official portal URLs, confirm `jurisdiction` and `effectiveDate`, update `reviewedAt` to the verification date, verify `reviewedPlainComparison` accuracy, and bump `DECODER_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Educational Non-Inference Guarantees

- **Zero Sensitive Personal Data**: No Aadhaar, PAN, IFSC, bank account, OTP, password, or document upload inputs exist. `findSensitivePersonalData` rejects sensitive keys and regex patterns in both scenario packs and persisted progress.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is true. Storage keys are scoped safely by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`).
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads cleanly (`schema_mismatch` / `data_version_mismatch`). Users can restart a single stage, reset progress, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. Content Authoring Workflow: Adding New Notices & Levels

1. **Register or verify sources** in `DECODER_SOURCES` (`src/data/civicLanguageDecoderScenarios.js`) with accurate `jurisdiction`, `effectiveDate`, `reviewedAt`, and `sourceType`.
2. **Author a fictional notice** in `DECODER_SCENARIOS` using a fictional `NOTICE-*` ID, `synthetic: true`, `fictionalBadge`, numbered `clauses[]`, and a complete `reviewedPlainBrief`. Set `availability: "unavailable"` with `unavailableReason` while official timelines are pending review.
3. **Author 4 decoding levels** in `DECODER_LEVELS` linked via `scenarioId`, covering `jargon_translation`, `deadline_extraction`, `required_action_mapping`, and `appeal_route_verification` with `{ standard, plain }` copy, `reviewedPlainComparison`, `preferredEvidenceSummary`, and `evidenceSourceIds`.
4. **Bump `DECODER_DATA_VERSION`** and run the unit & integration test suite:
   ```bash
   npx vitest run tests/civic-language-decoder-unit.test.js tests/civic-language-decoder-integration.test.jsx
   ```
