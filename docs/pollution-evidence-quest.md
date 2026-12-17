# Citizen Science Pollution Evidence Quest: Validate Observations Before Reporting (#3574)

## Overview

The **Citizen Science Pollution Evidence Quest** is an untimed, non-competitive civic-science literacy module mounted under `/learn/pollution-evidence-quest` and `/learn/pollution-evidence-quest/:slug`. Players inspect synthetic **air**, **water**, and **noise** observations to identify **calibration gaps**, **sampling bias**, and **missing metadata** required before responsible reporting—while explicitly rejecting **unsupported health conclusions**.

- **Synthetic data only:** All wards, stations, sensors, canal drains, tap standposts, and decibel logs are fictional training fixtures. The quest never requests real identity documents (Aadhaar/PAN), credentials, OTPs, or financial details.
- **Educational non-determination:** Practice points measure observation-validation reasoning only. Never treat scores or scenario outcomes as a legal determination, regulatory compliance order, eligibility decision, or health risk assessment.

---

## Architecture

### Route & Navigation Integration
- **Route registry:** `src/learn/routes/pollution-evidence-quest.js` — automatically discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')` without modifying `src/App.jsx`.
- **Navigation:** `src/components/Navbar.jsx` links to `/learn/pollution-evidence-quest` with active-route matching and localisation key `nav.pollutionEvidenceQuest` in `src/locales/en.json`.

### Modules
| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Engine | `src/services/pollutionEvidenceQuestService.js` | Deterministic observation diagnostics (`computeObservationDiagnostics`), branching transitions (`applyStageDecision`, `advanceStage`), metadata checklist & health-claim guard evaluators, progressive hints, source staleness checks, field-note PII sanitization, and schema validation (`validateScenario`). |
| Storage | `src/services/pollutionEvidenceStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_pollution_evidence_quest_v1` in `src/services/sensitiveStorageGuardService.js`. |
| Scenarios | `src/data/pollutionEvidenceScenarios/*.js` | Reusable data-driven synthetic levels (`air-pm25-roadside-calibration.js`, `water-turbidity-drain-sampling.js`, `noise-curfew-acoustic-metadata.js`) exported from `index.js`. |
| UI Components | `src/components/pollutionQuest/` | `ObservationInspector.jsx`, `QuestBranchingStage.jsx`, `QuestDebriefPanel.jsx`, `SourceProvenancePanel.jsx`. |
| Page & Styles | `src/pages/PollutionEvidenceQuestPage.jsx`, `PollutionEvidenceQuestPage.css` | Index + scenario views, loading/empty/offline/error/unavailable states, plain-language toggle, reduced-motion, focus management, and mobile-responsive tables/cards. |

---

## Data Models & Schemas

### Scenario Schema (`schemaVersion: "1.0.0"`)
- `slug`, `schemaVersion`, `dataVersion`
- `domain` (`'air' | 'water' | 'noise'`), `level` (`'foundational' | 'intermediate' | 'advanced'`), `levelNumber`
- `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`
- `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`
- `summary`, `plainLanguageSummary`, `problemStatement`, `plainLanguageProblemStatement`
- `observations`: `{ datasetId, title, plainLanguageTitle, sensorType, referenceMethod, samplingWindow, calibrationLogStatus, requiredMetadataFields[], columns[], unit, rows[] }`
- `stages[]`: Ordered main stages (`calibration_audit`, `sampling_bias_audit`, `metadata_checklist`, `responsible_reporting`) plus optional branch-only remediation stages (`isBranchOnly: true`) with deterministic `options[].nextStageId` routing, `hints[]`, `outcomeTitle`, `explanation`, `citation`, optional `metadataChecklist[]`, and optional `healthClaimsGuard[]`.
- `debrief`: `{ summary, plainLanguageSummary, keyGapsFound[], plainLanguageKeyGapsFound[], responsibleReportChecklist[], safeTakeaways[], plainLanguageSafeTakeaways[] }`
- `officialReferences[]`: `{ id, title, sourceVersion, jurisdiction, effectiveDate, checkedOn, verificationStatus: 'verified' | 'stale' | 'unverified', url, note, plainLanguageNote }`

---

## Consent-Gated Storage & Privacy Safeguards
- **Opt-in only:** Nothing is written to `localStorage` until the player clicks **Enable Progress Saving** or **Save Progress (Consent)**.
- **Reset & purge:** Players can reset individual scenarios or withdraw consent and purge all stored quest progress at any time.
- **LeakGuard & note sanitization:** Every write routes through `safeStorageWrite` (`civicbridge_pollution_evidence_quest_v1` in `sensitiveStorageGuardService.js`). `sanitizeFieldNote` strips HTML angle brackets and blocks Aadhaar, PAN, JWT, OTP, and credential patterns.

---

## Content Review & Source Staleness Policy
1. Every scenario and reference must state its **jurisdiction**, **sourceVersion**, and **effectiveDate** (`YYYY-MM-DD`).
2. References with `verificationStatus: 'stale'` or `checkedOn` older than 365 days trigger an explicit **Stale-Source Warning**.
3. Unverified community claims included as negative examples must use `verificationStatus: 'unverified'` and are visibly badged `UNVERIFIED CONTENT`.
4. To add a new scenario, create a module under `src/data/pollutionEvidenceScenarios/`, export it in `index.js`, and verify `npm run test -- src/data/pollutionEvidenceScenarios.test.js`.

---

## Test Verification
- `src/data/pollutionEvidenceScenarios.test.js`: Schema validation, air/water/noise coverage, fictional notices, and provenance statuses.
- `src/services/pollutionEvidenceQuestService.test.js`: Deterministic diagnostics, branching paths, metadata & health-guard scoring, hints, PII sanitization, source staleness, and snapshot migration.
- `src/services/pollutionEvidenceStorage.test.js`: Consent gating, actor isolation, reset/delete controls, and LeakGuard rejection.
- `src/pages/PollutionEvidenceQuestPage.test.jsx`: Loading/empty/offline/error/unavailable states, end-to-end player journey, consent persistence, plain-language mode, and accessibility assertions.
