# Neighbourhood Noise Evidence Lab: Build a Responsible Complaint Timeline (#3557)

An untimed, accessible, multi-level civic learning game that teaches lawful, safe, non-confrontational, and privacy-respecting noise documentation using synthetic time logs, location context, Noise Rules 2000 lookups, branching safety/reporting decisions, and chronological complaint timelines.

> **Practice & Non-Determination Notice:** All scenarios, wards, dockets, and logs are **100% synthetic**. Practice scores and debriefs are educational feedback only and **never** determine legal admissibility, complainant credibility, service eligibility, legal outcomes, or personal risk. Nothing in this module encourages confrontation or covert recording.

---

## 1. Architecture Overview

### Route & Navigation Integration
- Registered via `src/learn/routes/neighbourhood-noise-evidence-lab.js`, auto-loaded by `src/learn/LearnRoutes.jsx` under `/learn/neighbourhood-noise-evidence-lab` and `/learn/neighbourhood-noise-evidence-lab/:scenarioId` without altering `src/App.jsx` or existing service/eligibility flows.
- Linked in `src/components/Navbar.jsx` (`nav.neighbourhoodNoiseLab`) with active-route matching.

### Component & Module Map
- **Data Scenarios (`src/data/noiseEvidenceLabScenarios/`):**
  - `level1-residential-banquet-curfew.js` (Level 1: Residential Area Zone C — Banquet PA & 22:00–06:00 Rule 5 curfew, safe indoor logging, unverified RWA chat forward)
  - `level2-silence-zone-clinic-construction.js` (Level 2: Silence Zone D — 100 m hospital/school perimeter, day/night boundary, stale 2024 ward circular, worker-privacy boundary)
  - `level3-mixed-commercial-dg-escalation.js` (Level 3: Commercial Area Zone B — unenclosed commercial DG set vs. enclosed essential medical backup, anti-doxxing safeguard, SPCB/SDM escalation)
  - `index.js` (`NOISE_EVIDENCE_LAB_SCENARIOS`, `SCENARIO_BY_ID`, `LEVEL_DEFINITIONS`, `LOG_CLASSIFICATION_LABELS`)
- **Pure Game Engine (`src/services/noiseEvidenceLabService.js`):**
  - `SCHEMA_VERSION` (`1.0.0`), `DATA_VERSION` (`2026.12.1`), `NOISE_RULE_LOOKUP_TABLE`, `TIME_WINDOW_DEFINITIONS`, `STALE_SOURCE_DAYS` (`180`).
  - `validateScenario` / `validateAllScenarios`: schema, synthetic flag, provenance dates, branch fallback, PII/overclaim guardrails.
  - `evaluateLogScreeningRound`: deterministic Step 1 scoring and privacy-risk detection (`privacyRiskCaught`).
  - `evaluateRuleLookupRound`: deterministic Step 2 zone, day/night window, curfew, and rule-question scoring.
  - `resolveActiveBranch` / `evaluateBranchDecision`: deterministic branching (`privacy_risk_missed` -> `ready_for_safe_escalation` -> `default`).
  - `moveTimelineEvent` / `evaluateTimelineAssembly`: keyboard reordering, privacy/safety filtering, chronological order scoring, and `detectSensitiveInput` PII guard.
  - `computeCompleteDebrief` / `buildTransparentDecisionLog`: non-competitive learning feedback with evidence IDs and rule citations for every scored decision.
  - `evaluateSourceFreshness`: flags unverified material (`verified: false`) or sources unverified for `> 180` days.
  - `migrateProgressRecord`: normalizes and migrates older saved progress snapshots to the current `schemaVersion` and `dataVersion`.
  - `createGameTranslator` / `selectPlainOrStandard`: localisation-ready catalog with English fallback and Plain Language Mode.
- **Consent-Gated Storage (`src/services/noiseEvidenceLabStorage.js`):**
  - Allowlisted key `chs_noise_evidence_lab_progress` registered in `src/services/sensitiveStorageGuardService.js` (`consentRequired: true`).
  - Zero `localStorage` writes occur before explicit consent; every write passes `safeStorageWrite` and `detectSensitiveInput`.
  - `migrateStorageEnvelope`: upgrades v1/legacy envelopes to `STORAGE_ENVELOPE_VERSION = 2`.
  - Supports per-level reset (`resetScenarioProgress`) and full deletion + consent withdrawal (`revokeConsentAndDeleteProgress`).
- **UI Page & Components (`src/pages/NoiseEvidenceLabPage.jsx` + `src/components/noiseEvidenceLab/`):**
  - `NoiseLogScreeningStage`: Step 1 time-log safety & privacy classification.
  - `NoiseRuleLookupStage`: Step 2 interactive Noise Rules 2000 reference table & zone/window lookup.
  - `NoiseBranchStage`: Step 3 deterministic branching decision with safety tags and citations.
  - `NoiseTimelineBuilderStage`: Step 4 keyboard-accessible chronological timeline builder (`Up`/`Down`/`Pos` `<select>` + include checkboxes + PII-guarded note + live timeline preview).
  - `NoiseDebriefPanel`: Step 5 untimed, non-competitive debrief and decision-by-decision reasoning log.
  - `NoiseProvenancePanel`: Jurisdiction, `schemaVersion`, `dataVersion`, `sourceVersion`, `effectiveDate`, `lastVerifiedOn`, and stale/unverified flags.

---

## 2. Scenario Data Model & Versioning

Every scenario file in `src/data/noiseEvidenceLabScenarios/` must satisfy `validateScenario(scenario)`:

| Field | Type | Rules |
| --- | --- | --- |
| `id`, `slug` | `string` | Unique identifier and URL slug |
| `schemaVersion`, `dataVersion` | `string` | Semver `schemaVersion` (e.g. `1.0.0`) and `dataVersion` (e.g. `2026.12.1`) |
| `level`, `levelLabel` | `number`, `string` | Unique positive integer level and display badge |
| `synthetic` | `boolean` | Must be `true` |
| `fictionalLocation`, `jurisdiction` | `string` | Clearly fictional place and practice jurisdiction |
| `ruleSources` | `Array<RuleSource>` | `id`, `title`, `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `lastVerifiedOn` (`YYYY-MM-DD`), `verified` (`boolean`), optional `staleNote` |
| `logEntries` | `Array<LogEntry>` | At least 3 entries; `expectedClassification` in `lawful_safe_log \| privacy_or_safety_risk \| incomplete_time_context`; `evidenceRef`, valid `ruleSourceId`, `explanation` |
| `ruleLookup` | `object` | Valid `expectedZoneKey` & `expectedTimeWindow`; `expectedCurfewApplies`; `questions` each referencing a valid `ruleSourceId` with exactly 1 `isCorrect: true` option |
| `branchRules` | `Array<BranchRule>` | At least 2 branches including `{ type: 'default' }`; each option has `explanation` and `citation` |
| `timelineEvents` | `Array<TimelineEvent>` | At least 4 events with >=2 `shouldInclude: true` and >=1 `shouldInclude: false`, plus `correctOrder`, `timestamp`, `evidenceRef`, `ruleSourceId` |
| `hints`, `reasonTags`, `safetyChecklist` | `object / Array` | Stage-keyed hints (`timeline-logging`, `rule-lookup`, `branching-response`, `timeline-builder`) and safety takeaways |

---

## 3. Contributor Authoring & Source Review Workflow

To add a new level:
1. **Create a Scenario Module:** Add `src/data/noiseEvidenceLabScenarios/level4-<topic>.js` following the schema above. Include plain-language fields (`plainTitle`, `plainSummary`, `plainPrompt`, `plainExplanation`, `plainExcludeReason`) alongside standard copy.
2. **Register the Level:** Import and append the scenario in `src/data/noiseEvidenceLabScenarios/index.js`.
3. **Source Review Gate:**
   - Verify official rule citations (`effectiveDate`, `lastVerifiedOn`, `jurisdiction`, `sourceVersion`).
   - Any unverified forward/rumour must set `verified: false` and provide a clear `staleNote`.
   - Any circular older than 180 days from `lastVerifiedOn` is automatically flagged stale by `evaluateSourceFreshness`.
4. **Safety & Privacy Review Gate:**
   - Confirm zero real PII (Aadhaar, PAN, phone numbers, OTPs, passwords, bank/UPI details).
   - Confirm optimal answers never encourage midnight confrontation, trespassing, doxxing, or covert recording.
   - Confirm copy never triggers `OVERCLAIM_PATTERNS` (never claims legal admissibility, credibility, eligibility, or risk from scores).
5. **Run Validation & Tests:** Run the unit, integration, and accessibility test suites below before opening a PR.

---

## 4. Running Tests

```bash
npx vitest run \
  src/data/noiseEvidenceLabScenarios.test.js \
  src/services/noiseEvidenceLabService.test.js \
  src/services/noiseEvidenceLabStorage.test.js \
  src/pages/NoiseEvidenceLabPage.test.jsx
```
