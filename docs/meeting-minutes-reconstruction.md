# Public Meeting Minutes Reconstruction Game (#3555)

An untimed, non-competitive, accessible civic-records logic puzzle where learners examine fictional meeting **agendas**, **attendance/quorum sheets**, **resolutions**, and **action-taken reports (ATRs)** to reconstruct what was decided, what remains pending, what was not adopted, and which official record supports each conclusion.

> **Synthetic Practice & Non-Determination Notice:** All municipal committees, Gram Sabhas, registers, reference codes (`DEMO-MIN-*`), and participant roles are **fictional**. Practice scores are educational feedback only and **never** measure or infer eligibility, credibility, legal outcomes, or personal risk. No live government portal or meeting-register integration is implemented or claimed.

---

## 1. Routes, Components & File Layout

- **Routes (zero edits to `src/App.jsx` or `src/components/Navbar.jsx`):**
  - Auto-discovered via `src/learn/routes/meeting-minutes-reconstruction.js` inside `src/learn/LearnRoutes.jsx`.
  - `/learn/meeting-minutes-reconstruction` — level selector + active reconstruction workspace.
  - `/learn/meeting-minutes-reconstruction/:scenarioId` — direct route to a specific level.
- **Storage Guard Integration (only existing file modified):**
  - Registered `chs_meeting_minutes_game_v1` inside `STORAGE_INVENTORY_ALLOWLIST` in `src/services/sensitiveStorageGuardService.js` (`consentRequired: true`, `storageType: 'localStorage'`, `classification: OFFLINE_DRAFT`).
- **Module Architecture:**
  - `src/services/meetingMinutesSchemas.js`: versioned schemas (`scenario`, `level`, `hint`, `scoring`, `progress` at `1.0.0`), validators (`validateScenario`, `validateAllScenarios`), source provenance freshness check (`180`-day threshold), and progress migration (`0.9.0` / numeric `1` -> `1.0.0`).
  - `src/services/meetingMinutesGameService.js`: pure deterministic engine (`evaluateReconstruction`, `resolveBranchNode`, `evaluateBranchAction`, `evaluateVerificationReadiness`, `computeMinutesDebrief`, `getHintsForStage`, `getNextHint`, `detectSensitiveInput`, `createMinutesTranslator`, `selectPlainOrStandard`, `resolveMinutesViewState`, `computeOverallProgress`).
  - `src/services/meetingMinutesStorage.js`: consent-gated, leak-guarded local persistence with `grantStorageConsent`, `saveLevelProgress`, `loadLevelProgress`, `resetLevelProgress`, `deleteAllProgress`, and `revokeConsentAndDeleteProgress`.
  - `src/data/meetingMinutesScenarios/`: 4 pure-data synthetic levels (`index.js` + `level1` through `level4`).
  - `src/components/meetingMinutes/`: `MinutesRecordsStage`, `MinutesReconstructStage`, `MinutesBranchStage`, `MinutesVerifyStage`, `MinutesDebriefPanel`, `MinutesProvenancePanel`.
  - `src/pages/MeetingMinutesReconstructionPage.jsx` & `MeetingMinutesReconstructionPage.css`: responsive, reduced-motion-safe UI using `StandardPageHeader` and `AsyncStatePanel`.

---

## 2. Included Levels

| Level | Scenario ID | Fictional Body | Core Record-Reading Lesson |
| --- | --- | --- | --- |
| 1 | `ward-water-drain-meeting` | Neempur Nagar Panchayat — Ward 4 (Fictional) | Separate approved work, deferred estimate, and unrecorded oral remark |
| 2 | `gram-sabha-quorum-adjournment` | Kaveri Gram Panchayat — Gram Sabha (Fictional) | Track quorum failure on Day 1 (`ATT-04A`) to valid adjourned sitting (`ATT-04B`) |
| 3 | `school-sanitation-amendment` | Vindhya Ward Education & Sanitation Committee (Fictional) | Spot amended quantities (`12 -> 8` bins) and phased splits (Phase 1 decided vs Phase 2 pending) |
| 4 | `health-ration-supersession` | Haritpur Urban Health & Ration Monitoring Panel (Fictional) | Catch unsigned pre-meeting draft (`HR-DRAFT-12`) contradicted by signed minutes & ATR |

---

## 3. Reusable Schemas & Data Versioning

All schema versions are exported from `SCHEMA_VERSIONS` (`1.0.0`):

- **Scenario (`validateScenario`):**
  - Requires `schemaVersion` (semver), unique `id` & `slug`, `synthetic: true`, `fictionalBody`, `meetingTitle`, `jurisdiction`, `scenarioDate` (`YYYY-MM-DD`), `syntheticCaseRef` (`DEMO-MIN-*`), and standard + `plain*` copy.
  - `officialSources`: validated by `validateSourceRecord` (`id`, `title`, `publisher`, `jurisdiction`, `sourceVersion`, `effectiveDate`, `lastVerifiedOn`, `verified`, `url` as `https://` or `null`).
  - `records`: at least 4 records covering all 4 types (`agenda`, `attendance`, `resolution`, `action_taken`), each linked to a valid `sourceRefId`.
  - `reconstructionItems`: at least 3 items with `correctStatus` (`decided | pending | not_adopted`), non-empty `supportingRecordIds`, `explanation`/`plainExplanation`, and `wrongStatusFeedback` for every other status.
  - `branchRules`: must include `exact_reconstruction`, `default`, and optional `missed_item_status` / `wrong_citation` rules with exactly 1 `isRecommended: true` option per branch.
  - `verificationStage`: `verificationActions` (1 recommended) and `checklist`.
  - `hints`: progressive hints (`nudge | evidence_pointer | elimination`) across all 4 interactive stages (`records`, `reconstruct`, `branch`, `verify`).
  - `scoringRubric`: defaults to `SCORING_RUBRIC_V1` (`statusClassification: 35`, `recordCitation: 25`, `branchAction: 25`, `verificationReadiness: 15`, `nonCompetitive: true`, `hintPenaltyPerHint: 0`).
- **Progress Envelope (`migrateProgressEnvelope`):**
  - Current shape: `{ schemaVersion: '1.0.0', consent: boolean, updatedAt: ISOString|null, levels: { [scenarioId]: snapshot } }`.
  - Migrates `'0.9.0'` (`consentGranted`, `scenarios`) and numeric `1` payloads to `'1.0.0'`.
  - Corrupt JSON or unsupported future major versions (e.g. `'2.0.0'`) degrade safely to `consent: false` without throwing.

---

## 4. Authoring Workflow: Adding a New Level

1. Copy an existing level file under `src/data/meetingMinutesScenarios/` (e.g. `level1-ward-water-drain-meeting.js`) to a new module such as `level5-water-tanker-roster.js`.
2. Assign a unique `id`, `slug`, `level.levelNumber`, and `syntheticCaseRef` (`DEMO-MIN-...`), keeping `synthetic: true` and fictional body/role names.
3. Provide all 4 record types (`agenda`, `attendance`, `resolution`, `action_taken`) and both standard and `plain*` copy.
4. Provide `wrongStatusFeedback` for each non-correct status on every item, plus `exact_reconstruction` and `default` entries in `branchRules`.
5. Register the new scenario in `src/data/meetingMinutesScenarios/index.js`.
6. Run `npx vitest run src/data/meetingMinutesScenarios.test.js` — `validateAllScenarios` automatically verifies schema compliance, unique IDs, valid record/source cross-references, and zero prohibited PII patterns. No UI edits are needed.

---

## 5. Source Review, Privacy & Safety Policy

- **No Fabricated URLs:** Fictional meeting extracts use `verified: false` and `url: null`. Only real public reference URLs may be placed in `url` (`https://`), paired with accurate `effectiveDate` and `lastVerifiedOn`.
- **Staleness & Unverified Flagging:** `evaluateSourceFreshness` flags any source where `verified !== true`, dates are invalid/missing, or `lastVerifiedOn` is older than `180` days.
- **No Sensitive Personal Data:** Scenarios and forms never request Aadhaar, PAN, bank details, UPI IDs, passwords, OTPs, or uploaded documents. `detectSensitiveInput` blocks accidental entry in practice notes before saving.
- **Explicit Consent Persistence:** Zero writes to `localStorage` occur until the learner clicks **Allow Local Saving**, with **Reset This Level** and **Delete Progress & Revoke Consent** controls always available.

---

## 6. Verification Commands

```bash
npx vitest run \
  src/data/meetingMinutesScenarios.test.js \
  src/services/meetingMinutesSchemas.test.js \
  src/services/meetingMinutesGameService.test.js \
  src/services/meetingMinutesStorage.test.js \
  src/pages/MeetingMinutesReconstructionPage.test.jsx \
  src/learn/LearnRoutes.test.jsx \
  src/services/sensitiveStorageGuardService.test.js

npx eslint \
  src/learn/routes/meeting-minutes-reconstruction.js \
  src/data/meetingMinutesScenarios \
  src/services/meetingMinutesSchemas.js \
  src/services/meetingMinutesGameService.js \
  src/services/meetingMinutesStorage.js \
  src/components/meetingMinutes \
  src/pages/MeetingMinutesReconstructionPage.jsx

npm run lint:security
npm run contracts:check
npm run build
```
