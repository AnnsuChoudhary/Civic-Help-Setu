# Disability Benefit Journey Simulator (`#3554`)

A schema-driven, untimed educational simulator helping citizens identify and resolve procedural, accessibility, status-tracking, and appeal barriers across India's disability certification and benefit workflows—without collecting sensitive personal data or inferring legal eligibility.

---

## 1. Architecture & Routes

| Surface | Path / Location | Purpose |
| --- | --- | --- |
| Canonical Page Routes | `/disability-benefit-simulator`, `/disability-journey-simulator` | Dedicated responsive workspace in [`src/App.jsx`](../src/App.jsx) |
| Page Wrapper | [`src/pages/DisabilityBenefitSimulatorPage.jsx`](../src/pages/DisabilityBenefitSimulatorPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, and `useReducedMotion` |
| Simulator UI | [`src/components/disabilitySimulator/DisabilityBenefitSimulator.jsx`](../src/components/disabilitySimulator/DisabilityBenefitSimulator.jsx) | Schema-driven level stepper, branching options, untimed hints, reasoning/evidence cards |
| Badges & Edge States | [`src/components/disabilitySimulator/SimulatorBadges.jsx`](../src/components/disabilitySimulator/SimulatorBadges.jsx) | `ProvenanceBanner`, `ConsentPrivacyBar`, and `SimulatorStateNotice` (`loading`, `empty`, `offline`, `error`, `unavailable`) |
| Deterministic Engine | [`src/services/disabilityJourneyEngine.js`](../src/services/disabilityJourneyEngine.js) | Pure branching, scoring, staleness evaluation, and non-inference summaries |
| Consent Storage | [`src/services/disabilityJourneyStorage.js`](../src/services/disabilityJourneyStorage.js) | Explicit-consent `localStorage` persistence, schema version checks, reset, and delete controls |
| Schemas & Validators | [`src/data/disabilityJourneySchema.js`](../src/data/disabilityJourneySchema.js) | Reusable schema `1.0.0` validation, PII/sensitive-data guards, provenance evaluation |
| Scenario & State Data | [`src/data/disabilityJourneyScenarios.js`](../src/data/disabilityJourneyScenarios.js) | Synthetic 4-level pack, configurable state rules, and verified vs. user-reported source registry |

---

## 2. Reusable Schemas (`schemaVersion: "1.0.0"`)

### 2.1 Scenario Pack Schema
Every scenario pack validated by `validateScenarioPack(pack)` contains:
- `schemaVersion`: Must be in `SUPPORTED_SCHEMA_VERSIONS` (`["1.0.0"]`).
- `id`: Lowercase slug identifier.
- `dataVersion` & `reviewedAt`: Dataset release tag (e.g. `2026.12.19-r1`) and ISO review date (`YYYY-MM-DD`).
- `isSynthetic` (`true`) & `syntheticNotice`: Explicitly labels all personas, cases, and timelines as fictional practice examples.
- `nonInferenceNotice`: States that simulator scores never determine eligibility, credibility, legal outcomes, or risk.
- `sources`: Map of source records keyed by lowercase slug ID.
- `stateRules`: Map of configurable jurisdiction rule records keyed by `IN-<CODE>`.
- `scoringRubric`: Defines `maxScorePerDecision` and non-competitive learning `bands`.
- `levels`: Ordered array covering `certificate_steps`, `accessibility_accommodations`, `application_status`, and `appeal_preparation`.

### 2.2 Localized / Plain-Language Text Blocks
Text fields (`title`, `summary`, `prompt`, `label`, `reasoning`, `text`) accept either a non-empty string or:
```js
{
  standard: 'Standard descriptive copy.',
  plain: 'Short plain-language copy.',
  i18nKey: 'optional.locale.key'
}
```
`resolveTextVariant(block, isPlainLanguage)` selects `plain` when Plain Language Mode is enabled in `LanguageContext`.

### 2.3 Level, Node, Hint & Option Schema
Each level defines:
- `id`, `order`, `domain` (one of `LEVEL_DOMAINS`), `title`, `summary`, `entryNodeId`, and `nodes[]`.
- Non-terminal nodes contain `prompt`, optional `barrierTag`, optional `stateRuleHighlightField`, `verifiedRequirementSummary`, `userReportedSummary`, optional `hints[]`, and at least 2 `options[]`.
- Each option defines `id`, `label`, `points` (non-negative), `outcomeKind` (`barrier_fixed | barrier_hit | barrier_partial`), `nextNodeId` (node ID or `null`), `reasoning`, and non-empty `evidenceSourceIds[]` referencing `pack.sources`.
- Terminal nodes set `isTerminal: true`.

### 2.4 Configurable State Rule Schema
Each state configuration in `stateRules` specifies:
- `stateCode` (`IN-<CODE>`), `stateName`, and `availability` (`"available" | "unavailable"`).
- When `availability === "available"`: `effectiveDate` (`YYYY-MM-DD`), `authorityName`, `verifiedSourceIds[]`, optional `communityNoteIds[]`, and display context fields (`certificatePortalLabel`, `medicalBoardCadence`, `accommodationContactWindow`, `statusEscalationChannel`, `appealDeadlineDays`).
- When `availability === "unavailable"`: `unavailableReason` must be non-empty so the UI renders an explicit unavailable-content notice instead of guessing rules.

---

## 3. Source Review & Verified vs. User-Reported Separation

`validateSourceRecord` and `evaluateSourceProvenance` enforce strict separation:
1. **Verified Requirements (`sourceType: "verified_requirement"`)**: Must come from official statutory or departmental portals (`official: true`, `verificationStatus: "verified"`, `https://` URL, `jurisdiction`, `effectiveDate`, `reviewedAt`).
2. **User-Reported Experiences (`sourceType: "user_reported_experience"`)**: Marked `official: false`, `verificationStatus: "unverified"`, rendered in a separate amber-accented column labelled **User-Reported Experiences (Unverified)** so community barrier observations are never mistaken for legal rules.
3. **Staleness Flagging**: Any source whose `reviewedAt` exceeds `staleAfterDays` (default `180` days) relative to the evaluation date is flagged `STALE_SOURCE` in `ProvenanceBanner`.

---

## 4. Privacy, Consent & Non-Inference Rules

- **No Sensitive Personal Data**: `findSensitivePersonalData` rejects Aadhaar numbers (`\d{4} \d{4} \d{4}`), IFSC codes, OTP values, and keys like `aadhaar`, `bankAccount`, `ifsc`, `password`, `otp`, or `fileData` in both scenario authoring and browser persistence.
- **Explicit Consent Persistence**: Progress is never written to `localStorage` until the user opts in via the consent checkbox (`grantStorageConsent`). Users can reset progress (`resetProgressOnly`) or delete all stored data and revoke consent (`deleteAllSimulatorData`).
- **Non-Inference Guarantee**: `getSessionSummary` hard-sets `competitiveRanking: false` and `inferredEligibility / inferredCredibility / inferredLegalOutcome / inferredRisk: null`.

---

## 5. Contributor Workflow: Adding Levels or State Rules

1. **Add or verify sources** in `DISABILITY_JOURNEY_SOURCES` (`src/data/disabilityJourneyScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and `sourceType`. Never mark community notes as `verified_requirement`.
2. **Add a state rule** under `STATE_RULE_CONFIGS` (or set `availability: "unavailable"` with `unavailableReason` while official verification is pending).
3. **Author a level or checkpoint node** using synthetic case identifiers (e.g., `Case #SYN-501`) and both `standard` and `plain` text variants. Every option must include `reasoning` and `evidenceSourceIds`.
4. **Validate and test**:
   - Run `vitest run tests/disability-benefit-journey-unit.test.js tests/disability-benefit-journey-integration.test.jsx` to verify schema compliance, deterministic scoring, PII guards, edge states, and accessibility checks.
   - Bump `DISABILITY_JOURNEY_DATA_VERSION` whenever scenario content changes, and bump `DISABILITY_JOURNEY_SCHEMA_VERSION` + `SUPPORTED_SCHEMA_VERSIONS` for breaking schema changes.
