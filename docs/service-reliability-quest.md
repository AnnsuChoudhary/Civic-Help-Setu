# Digital Public Service Reliability Quest (#3558)

An untimed, accessible, debugging-style learning game where learners diagnose why a fictional digital public service journey broke — **browser**, **network**, **portal outage**, **missing field**, or **backend status** — and practice safe retries and official support paths.

> **Synthetic Practice & Non-Determination Notice:** Every scenario, portal name, reference code (`DEMO-*`), and diagnostic log is **fictional**. Practice scores are educational feedback only and **never** measure or infer eligibility, credibility, legal outcomes, or personal risk. No live government portal integration is implemented or claimed by this module.

---

## 1. Architecture & Route Integration

- **Routes (zero changes to `src/App.jsx` or `src/components/Navbar.jsx`):**
  - Auto-discovered via `src/learn/routes/service-reliability-quest.js` inside `src/learn/LearnRoutes.jsx`.
  - `/learn/service-reliability-quest` (level switcher + active quest)
  - `/learn/service-reliability-quest/:scenarioId` (direct link to a level)
  - Automatically listed on `/learn` with title and summary.
- **Storage Guard Integration (only existing file modified):**
  - Registered `chs_service_reliability_quest_v1` in `src/services/sensitiveStorageGuardService.js` (`STORAGE_INVENTORY_ALLOWLIST`, `consentRequired: true`, `storageType: 'localStorage'`, `classification: OFFLINE_DRAFT`).
- **Module Layout:**
  - `src/services/serviceReliabilitySchemas.js`: versioned schemas (`scenario`, `level`, `hint`, `scoring`, `progress`), validators, source freshness checker (`180`-day window), and progress envelope migration (`0.9.0` / numeric `1` -> `1.0.0`).
  - `src/services/serviceReliabilityQuestService.js`: pure deterministic engine (clue inspection, tiered untimed hints, diagnosis & evidence scoring, branching node resolution, safe retry/support evaluation, synthetic PII-free ticket summary, PII/credential detector, localisation-ready translator + plain language selector, view state resolver).
  - `src/services/serviceReliabilityStorage.js`: consent-gated, leak-guarded, versioned local persistence with per-level reset, delete-all, and consent revocation purge.
  - `src/data/serviceReliabilityScenarios/`: 5 pure-data fictional levels (`index.js` + `level1` through `level5`).
  - `src/components/reliabilityQuest/`: `QuestEvidenceStage`, `QuestDiagnosisStage`, `QuestBranchStage`, `QuestSupportStage`, `QuestDebriefPanel`, `QuestProvenancePanel`.
  - `src/pages/ServiceReliabilityQuestPage.jsx` & `ServiceReliabilityQuestPage.css`: responsive, dark/light-theme, reduced-motion-safe page using `StandardPageHeader` and `AsyncStatePanel`.

---

## 2. Included Levels (All 5 Failure Categories Covered)

| Level | Scenario ID | Fictional Portal | Primary Root Cause |
| --- | --- | --- | --- |
| 1 | `foundation-browser-session` | Amber Colony Municipal Portal (Fictional) | `browser` (stale cache + blocked cookie) |
| 2 | `connectivity-network-drop` | Neempur Civic Utility Portal (Fictional) | `network` (DNS/timeout + 42% packet loss) |
| 3 | `validation-missing-field` | Vindhya Nagar Public Library Portal (Fictional) | `missing_field` (collapsed required checkbox + HTTP 422) |
| 4 | `outage-portal-maintenance` | Kaveri Ward Study Stipend Portal (Fictional) | `portal_outage` (HTTP 503 maintenance + lookalike trap) |
| 5 | `reconciliation-backend-status` | Haritpur Water Utility Portal (Fictional) | `backend_status` (HTTP 202 `PENDING_SYNC` + duplicate lock) |

---

## 3. Reusable Schemas & Versioning

All schema versions are exported from `SCHEMA_VERSIONS` (`1.0.0`):

### Scenario Schema (`validateScenario`)
- `schemaVersion`: semver string (e.g. `'1.0.0'`)
- `id`, `slug`: unique strings
- `synthetic`: must be `true`
- `level`: validated by `validateLevel` (`id`, `levelNumber`, `tier`, `label`, `plainLabel`, `estimatedMinutes`, `difficultyNote`)
- `fictionalPortal`, `fictionalService`, `jurisdiction`, `scenarioDate` (`YYYY-MM-DD`), `syntheticCaseRef` (`DEMO-...`)
- `title`, `plainTitle`, `subtitle`, `plainSubtitle`, `journeySummary`, `plainJourneySummary`, `symptomBanner`, `plainSymptomBanner`
- `officialSources`: array validated by `validateSourceRecord` (`id`, `title`, `publisher`, `jurisdiction`, `sourceVersion`, `effectiveDate`, `lastVerifiedOn`, `verified`, `url` as `https://` or `null`, `verificationNote`, `staleNote`)
- `evidenceClues`: at least 4 clues spanning `browser | network | form | portal_status | backend`, each with `title`, `plainTitle`, `observedValue`, `plainSummary`, optional `technicalDetail`, `indicatesCategory`, `isRedHerring`, `sourceRefId`
- `diagnosis`: `correctCategory`, `supportingEvidenceIds`, `minEvidenceRequired`, `correctReasoning`, `plainCorrectReasoning`, and `distractorFeedback` for all 4 other categories
- `branchRules`: at least 2 rules, including a `correct_diagnosis` branch and a `default` fallback; optional `misdiagnosis_category` rules targeting specific wrong guesses
- `supportStage`: `prompt`, `plainPrompt`, `retryOptions`, `supportPaths`, `safetyChecklist`
- `hints`: array validated by `validateHint` (`id`, `tier`: `nudge | evidence_pointer | elimination`, `stageKey`: `inspect | diagnose | action | support`, `text`, `plainText`, `relatedClueIds`) covering all 4 interactive stages
- `scoringRubric`: validated by `validateScoringRubric` (defaults to `SCORING_RUBRIC_V1`: `diagnosis: 40`, `evidence: 20`, `branchAction: 25`, `supportReadiness: 15`, `nonCompetitive: true`, `hintPenaltyPerHint: 0`)

### Progress Envelope & Data Migration (`migrateProgressEnvelope`)
- Current format: `{ schemaVersion: '1.0.0', consent: boolean, updatedAt: ISOString, levels: { [scenarioId]: snapshot } }`
- Legacy `'0.9.0'` and numeric `1` payloads (using `consentGranted` or `scenarios`) migrate cleanly to `'1.0.0'`.
- Corrupt JSON or unsupported future major versions (e.g. `'2.0.0'`) fail safely without throwing and reset to consent `false` in memory.

---

## 4. Authoring Workflow: Adding a New Level

1. Copy an existing file under `src/data/serviceReliabilityScenarios/` (e.g. `level1-browser-session-stall.js`) into a new file such as `level6-captive-portal-dns.js`.
2. Set a unique `id`, `slug`, `level.levelNumber`, and `syntheticCaseRef` (`DEMO-...`). Keep `synthetic: true` and mark portal names clearly fictional.
3. Supply both standard and `plain*` phrasing for titles, summaries, clues, feedback, branch prompts/options, retry/support options, checklist items, and hints.
4. Add `distractorFeedback` for every category other than `correctCategory`.
5. Include both a `correct_diagnosis` rule and a `default` fallback inside `branchRules`.
6. Export and append the new scenario inside `src/data/serviceReliabilityScenarios/index.js`.
7. Run the scenario validation tests — `validateAllScenarios` will automatically check schema integrity, clue/source references, unique IDs/levels, and prohibited PII patterns.
8. Zero UI changes are required!

---

## 5. Source Review, Privacy & Safety Policy

- **Never fabricate official URLs:** Use `url: null` and `verified: false` for synthetic/draft municipal guidance. Only attach verified `https://` standards/reference URLs (such as IETF RFC 9110, MDN HTTP status docs, or W3C WCAG 2.2) with accurate `effectiveDate` and `lastVerifiedOn`.
- **Staleness Threshold:** `evaluateSourceFreshness` flags any source where `verified !== true`, dates are missing/invalid, or `lastVerifiedOn` is older than `180` days.
- **No Sensitive Data:** Never ask for Aadhaar, PAN, bank account/IFSC/UPI, card numbers, passwords, OTPs, or uploaded identity documents. `detectSensitiveInput` blocks accidental entry in learner practice notes and before local saving; `validateScenario` scans scenario files for prohibited patterns.
- **Explicit Consent Persistence:** Zero writes to `localStorage` occur until the learner clicks **Allow Local Saving**. Controls allow **Reset This Level** or **Delete Progress & Revoke Consent** at any time.
- **Localisation-Ready:** UI strings live in `UI_CATALOG` via `createQuestTranslator(language)` with deterministic English fallback. Content switches cleanly with `LanguageContext`'s `isPlainLanguage` toggle.

---

## 6. Accessibility & UI States Checklist

- Single `<h1>` (`StandardPageHeader`), clear landmark/heading hierarchy, `<nav aria-label>` for level switcher and stage stepper (`aria-current="true"` / `aria-current="step"`).
- Focus shifts to `#srq-stage-heading` (`tabIndex={-1}`) on stage changes; polite `aria-live="polite"` announcements for hints, inspections, saves, resets, and transitions; `role="alert"` only for sensitive-data warnings and load errors.
- Semantic `<fieldset>`/`<legend>` radio groups and checkboxes; explicit `<label htmlFor>` + `aria-describedby` + `aria-invalid` on the learner note textarea.
- High-contrast dark & light theme styling via `src/index.css` CSS tokens, `:focus-visible` outlines, `@media (prefers-reduced-motion: reduce)`, and responsive mobile layout (`max-width: 720px`).
- Dedicated `loading`, `empty`, `offline`, `error`, and `unavailable` states (using `AsyncStatePanel` where applicable).

---

## 7. Running Tests & Checks

```bash
npx vitest run \
  src/data/serviceReliabilityScenarios.test.js \
  src/services/serviceReliabilitySchemas.test.js \
  src/services/serviceReliabilityQuestService.test.js \
  src/services/serviceReliabilityStorage.test.js \
  src/pages/ServiceReliabilityQuestPage.test.jsx \
  src/learn/LearnRoutes.test.jsx

npm run lint:security
npm run build
```
