# Local Government Data Interoperability Quest: Match Records Across Departments (#3563)

## Overview

The **Local Government Data Interoperability Quest** is an untimed, non-competitive civic data literacy module mounted under `/learn/data-interoperability-quest` and `/learn/data-interoperability-quest/:slug`. Players match **synthetic, non-personal identifiers** across municipal departments for **assets**, **public works projects**, and **service requests** while learning **schema mapping**, **authoritative provenance**, and **duplicate resolution**.

- **Synthetic non-personal data only:** All asset tags, project sanction numbers, school codes, valve IDs, and ticket references are fictional training records. The quest never asks for Aadhaar, bank details, passwords, OTPs, or sensitive documents.
- **Educational non-determination policy:** Practice points measure schema-mapping, provenance, and duplicate-resolution reasoning only. Never infer citizen eligibility, credibility, legal outcomes, or institutional risk from a game score.

---

## Routes, Components & Architecture

### Route & Navigation Integration
- **Route registry:** `src/learn/routes/data-interoperability-quest.js` — automatically discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')` without editing `src/App.jsx`.
  - `/learn/data-interoperability-quest`: Level directory with domain filtering (`asset`, `project`, `service_request`), search, consent controls, and saved-progress summaries.
  - `/learn/data-interoperability-quest/:slug`: Interactive quest workspace for a specific level.
- **Navigation & Localisation:** `src/components/Navbar.jsx` links to `/learn/data-interoperability-quest` with active-route matching and uses `nav.dataInteroperabilityQuest` plus `dataInteropQuest.*` keys in `src/locales/en.json`.

### Modules
| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Scenarios | `src/data/dataInteropScenarios/*.js` | Reusable synthetic level modules for assets (`asset-drainage-culvert-sync.js`), projects (`project-school-solar-convergence.js`), and service requests (`service-request-water-grievance-dedup.js`), exported from `index.js`. |
| Engine | `src/services/dataInteropQuestService.js` | Deterministic record-match evaluation (`evaluateRecordMatches`), schema-mapping evaluation (`evaluateSchemaMappings`), branching stage transitions (`applyStageDecision`, `advanceStage`), progressive hints (`revealHint`), schema validation (`validateScenario`), version migration (`migrateProgressPayload`), source health (`summarizeSourceHealth`), and PII sanitization (`sanitizePracticeNote`). |
| Storage | `src/services/dataInteropStorage.js` | Consent-gated, actor-scoped `localStorage` persistence routed through `safeStorageWrite` under allowlisted key `civicbridge_data_interop_quest_v1` in `src/services/sensitiveStorageGuardService.js`. |
| UI Components | `src/components/dataInterop/` | `CrossDepartmentMatcher.jsx`, `InteropBranchingStage.jsx`, `InteropDebriefPanel.jsx`, `InteropProvenancePanel.jsx`. |
| Page & Styles | `src/pages/DataInteropQuestPage.jsx`, `DataInteropQuestPage.css` | Index and level views with loading, empty, offline, error, and unavailable states; plain-language toggle; keyboard navigation; visible `:focus-visible` outlines; `prefers-reduced-motion` support; and responsive desktop/mobile layout. |

---

## Reusable Schemas & Data Model

### Scenario Schema (`schemaVersion: "1.0.0"`, `dataVersion: "2026.12.1"`)
- **Metadata:** `slug`, `schemaVersion`, `dataVersion`, `domain` (`'asset' | 'project' | 'service_request'`), `level`, `levelNumber`, `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`, `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`, `summary`, `plainLanguageSummary`, `problemStatement`, `plainLanguageProblemStatement`.
- **Departments:** `departments[]` (`id`, `name`, `role`, `systemVersion`).
- **Dataset & Matching View (`datasetView`):**
  - `leftDepartmentName`, `rightDepartmentName`
  - `leftRecords[]`, `rightRecords[]`: `{ recordId, attributes: { ... } }` (strictly non-personal identifiers)
  - `matchTargets[]`: `{ leftId, expectedRightId ('<recordId>' | 'distinct_no_match'), points, plainLanguageHint, explanation, citation }`
  - `schemaMappings[]`: `{ id, sourceField, options: [{ id, label }], expectedOptionId, points, explanation, citation }`
- **Branching Stages (`stages[]`):**
  - `{ id, order, isBranchOnly?, title, plainLanguageTitle, prompt, plainLanguagePrompt, hasMatcherTask?, hasSchemaMappingTask?, hints[], options: [{ id, label, plainLanguageLabel, isOptimal, points, nextStageId, outcomeTitle, explanation, citation }] }`
- **Debrief (`debrief`):** `{ summary, plainLanguageSummary, keyPrinciples[], plainLanguageTakeaways[] }`.
- **Provenance (`officialReferences[]`):** `{ id, title, sourceVersion, jurisdiction, effectiveDate, checkedOn, verificationStatus: 'verified' | 'stale' | 'unverified', url, note, plainLanguageNote }`.

### Data Versioning & Progress Migration
- Progress snapshots include `schemaVersion` and `dataVersion`.
- `migrateProgressPayload` upgrades legacy `0.9.0` field layouts (`selectedMatches`, `selectedMappings`, `stageDecisions`) to `1.0.0`, flags `dataVersionChanged` when a scenario fixture updates, sanitizes practice notes, and **recomputes scores deterministically** from scenario ground truth rather than trusting persisted totals.

---

## Authoring Workflow & How Contributors Add New Levels

1. **Design synthetic fixtures first:** Choose a municipal entity domain (`asset`, `project`, or `service_request`) and invent non-personal IDs (e.g., `AST-*`, `PRJ-*`, `SRQ-*`). Never include real citizen names, Aadhaar numbers, bank accounts, IFSC codes, phone numbers, passwords, or OTPs.
2. **Create a level module:** Add a new file under `src/data/dataInteropScenarios/` following the scenario schema above. Include both standard and `plainLanguage*` text, progressive hints, at least one branching recovery path (`isBranchOnly: true`), and clear `explanation` + `citation` on every scored match, schema mapping, and decision.
3. **Register the level:** Import and append the level object in `src/data/dataInteropScenarios/index.js`.
4. **Bump `dataVersion` when changing ground truth:** If you modify `matchTargets`, `schemaMappings`, or stage `options`/`points` on an existing level, increment `dataVersion` so saved sessions migrate and re-score cleanly.
5. **Run validation & tests:**
   ```bash
   npx vitest run src/data/dataInteropScenarios.test.js src/services/dataInteropQuestService.test.js src/services/dataInteropStorage.test.js src/pages/DataInteropQuestPage.test.jsx
   ```

---

## Source Review & Provenance Policy

1. Every scenario and reference must declare `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), and `checkedOn` (`YYYY-MM-DD`).
2. `summarizeSourceHealth` flags references with `verificationStatus: 'stale'` or `checkedOn` older than **365 days** with an explicit **Stale-Source Warning** and `Stale — Re-verify` badge.
3. Unverified external examples must carry `verificationStatus: 'unverified'`; the UI displays an **Unverified Content Flagged** banner and `UNVERIFIED CONTENT` badge and suppresses outbound links.

---

## Test Plan

- **Unit tests (`src/data/dataInteropScenarios.test.js`):** Schema validation, domain coverage (`asset`, `project`, `service_request`), synthetic-only PII guards, plain-language fields, and provenance statuses.
- **Unit tests (`src/services/dataInteropQuestService.test.js`):** Deterministic record matching, schema mapping, branching & recovery, untimed hints, PII blocking, schema validation failures, legacy `0.9.0 -> 1.0.0` migration + `dataVersion` upgrade handling, and source staleness checks.
- **Unit tests (`src/services/dataInteropStorage.test.js`):** Opt-in consent enforcement, actor isolation, single-level reset, full consent withdrawal/purge, corrupted storage recovery, and LeakGuard pattern blocking.
- **Integration & accessibility tests (`src/pages/DataInteropQuestPage.test.jsx`):** Loading, empty, offline, error, and unavailable states; end-to-end record-matching, schema-mapping, branching, and debrief journey; consent persistence & resume/restart; single `<h1>`, ARIA pressed/live attributes, reduced motion, plain-language mode, and `LearnRoutes` auto-discovery.
