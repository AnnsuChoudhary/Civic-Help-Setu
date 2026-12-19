# Civic Evidence Redaction Puzzle: Publish Useful Records Without Exposing People (#3562)

## Overview

The **Civic Evidence Redaction Puzzle** is an untimed, non-competitive civic data literacy experience mounted under `/learn/civic-evidence-redaction-puzzle` and `/learn/civic-evidence-redaction-puzzle/:slug`. Players redact **synthetic civic records** while preserving **dates, official decisions, and public-interest accountability details**—practising automated PII & quasi-identifier detection, irreversible export hygiene checks, and human-in-the-loop review sign-off.

- **Synthetic non-personal data only:** All resident names, synthetic ID tokens (`SYNTH-*`), phone numbers, emails, office codes, and record excerpts are fictional training data. The app never requires Aadhaar, bank details, passwords, OTPs, or real documents, and blocks sensitive pattern inputs in optional reviewer notes.
- **Educational non-determination policy:** Practice outcomes and optional guided review scores evaluate redaction and evidence-preservation reasoning only. Never infer legal eligibility, credibility, legal outcomes, or institutional risk from a game score.

---

## Proposed Routes, Components & Architecture

### Routes & Navigation
- **Route module:** `src/learn/routes/civic-evidence-redaction-puzzle.js` (auto-discovered by `src/learn/LearnRoutes.jsx` without editing `src/App.jsx`).
  - `/learn/civic-evidence-redaction-puzzle` — Level index with domain filtering, search, consent-gated local progress controls, and saved-progress status.
  - `/learn/civic-evidence-redaction-puzzle/:slug` — Interactive redaction workbench, irreversible export checks, branching review stages, and debrief.
- **Navigation & i18n:** `src/components/Navbar.jsx` links to `/learn/civic-evidence-redaction-puzzle` with active route highlighting; `src/locales/en.json` defines `nav.evidenceRedactionPuzzle` and `evidenceRedactionPuzzle.*` keys.

### Modules
| Layer | File(s) | Responsibility |
| :--- | :--- | :--- |
| Scenarios | `src/data/evidenceRedactionScenarios/*.js` | Four synthetic level modules (`ward-drain-tender-inspection.js`, `pds-grievance-hearing-minutes.js`, `hospital-oxygen-procurement-audit.js`, `school-midday-meal-safety-report.js`) exported from `index.js`. |
| Engine | `src/services/evidenceRedactionService.js` | Reusable schema validation (`validateScenario`), deterministic PII & quasi-identifier linkage scanner (`scanRecordForPii`), redaction scoring (`evaluateRedactions`), irreversible export checks (`evaluateExportChecks`), branching engine (`applyStageDecision`, `advanceStage`), progressive hints (`revealHint`), debrief synthesis (`computeDebrief`), version migration (`migrateProgressPayload`), source provenance health (`summarizeSourceHealth`), and PII input sanitizer (`sanitizeReviewerNote`). |
| Storage | `src/services/evidenceRedactionStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_evidence_redaction_v1` in `src/services/sensitiveStorageGuardService.js`. |
| UI Components | `src/components/evidenceRedaction/` | `RedactionDocumentEditor.jsx`, `ExportCheckPanel.jsx`, `RedactionBranchingStage.jsx`, `RedactionDebriefPanel.jsx`, `RedactionProvenancePanel.jsx`. |
| Page & Styles | `src/pages/CivicEvidenceRedactionPuzzlePage.jsx`, `CivicEvidenceRedactionPuzzlePage.css` | Index and level workspace with loading, empty, offline, error, and unavailable states; plain-language toggle; untimed practice / guided review mode toggle; `:focus-visible` outlines; `prefers-reduced-motion` support; and responsive desktop/mobile layout. |

---

## Reusable Schemas & Data Model

### Scenario Schema (`schemaVersion: "1.0.0"`, `dataVersion: "2026.12.1"`)
- **Metadata:** `slug`, `schemaVersion`, `dataVersion`, `domain` (`'municipal_works' | 'welfare_records' | 'health_procurement' | 'education_safety'`), `level`, `levelNumber`, `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`, `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`, `summary`, `plainLanguageSummary`, `problemStatement`, `plainLanguageProblemStatement`.
- **Document (`document`):**
  - `recordTitle`, `recordDate`, `issuingOffice`
  - `segments[]`: `{ id, label, category ('public_interest' | 'direct_pii' | 'quasi_identifier'), expectedAction ('preserve' | 'mask' | 'redact'), acceptedActions[], points, piiTags?, quasiIdGroup?, rawText, maskedText?, redactionTag, explanation, plainLanguageExplanation, citation }`
- **Branching Stages (`stages[]`):**
  - `{ id, order, isBranchOnly?, title, plainLanguageTitle, prompt, plainLanguagePrompt, hints[], options: [{ id, label, plainLanguageLabel, isOptimal, points, nextStageId, outcomeTitle, explanation, plainLanguageExplanation, citation }] }`
- **Provenance (`officialReferences[]`):**
  - `{ id, title, authority, jurisdiction, sourceVersion, effectiveDate, checkedOn, verificationStatus ('verified' | 'stale' | 'unverified'), url, note, plainLanguageNote, staleNote? }`
- **Debrief (`debrief`):**
  - `{ summary, plainLanguageSummary, keyPrinciples[], plainLanguageTakeaways[] }`

### Data Versioning & Progress Migration
- Progress snapshots record `schemaVersion` and `dataVersion`.
- `migrateProgressPayload` upcasts `0.9.0` field names (`redactions`, `stageChoices`) to `1.0.0`, flags `dataVersionChanged` when a scenario fixture updates, sanitizes reviewer notes, and recomputes points deterministically from scenario ground truth.

---

## Authoring Workflow & How Contributors Add Levels

1. **Create synthetic source records:** Invent fictional offices, case IDs, and synthetic tokens (`SYNTH-UID-*`, `SYNTH-ACCT-*`, `@example.invalid`). Never include real 12-digit Aadhaar numbers, PANs, IFSC/account numbers, passwords, or OTPs.
2. **Author a scenario module:** Add a file under `src/data/evidenceRedactionScenarios/` with at least 4 segments covering `direct_pii`, `public_interest` (dates/decisions), and `quasi_identifier` (with `maskedText` and `quasiIdGroup`), plus at least 2 branching stages, progressive hints, and `plainLanguage*` variants.
3. **Register the level:** Export it from `src/data/evidenceRedactionScenarios/index.js`.
4. **Update `dataVersion`:** Whenever you edit segment expectations, points, or stage options in an existing level, bump `dataVersion` so saved progress migrates cleanly.
5. **Run tests & checks:**
   ```bash
   npx vitest run src/data/evidenceRedactionScenarios.test.js src/services/evidenceRedactionService.test.js src/services/evidenceRedactionStorage.test.js src/pages/CivicEvidenceRedactionPuzzlePage.test.jsx
   ```

---

## Source Review & Provenance Policy

1. Every scenario and reference declares `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), and `checkedOn` (`YYYY-MM-DD`).
2. `summarizeSourceHealth` flags references with `verificationStatus: 'stale'` or `checkedOn` older than **365 days** with a warning banner and `Stale Reference (Flagged)` badge.
3. Unverified examples must set `verificationStatus: 'unverified'`; the UI renders an `Unverified Content (Flagged)` badge and suppresses outbound links.

---

## Test Plan

- **Unit tests (`src/data/evidenceRedactionScenarios.test.js`):** Schema validation, domain coverage, synthetic-only PII guards, plain-language parity, and stale/unverified provenance coverage.
- **Unit tests (`src/services/evidenceRedactionService.test.js`):** PII & quasi-identifier linkage detection, over-redaction warnings, deterministic scoring, irreversible export checks, branching & remedial recovery, validation errors, `0.9.0 -> 1.0.0` migration, and source staleness checks.
- **Unit tests (`src/services/evidenceRedactionStorage.test.js`):** Explicit opt-in consent enforcement, actor isolation, single-level reset, consent withdrawal purge, corrupted JSON recovery, and LeakGuard allowlist enforcement.
- **Integration & accessibility tests (`src/pages/CivicEvidenceRedactionPuzzlePage.test.jsx`):** Loading, empty, offline, error, and unavailable states; `/learn` auto-discovery; end-to-end redaction, PII scan, preview, export check, branching, debrief, and resume/restart journey; single `<h1>`, `aria-pressed`, `prefers-reduced-motion`, `:focus-visible`, mobile CSS breakpoint, and `Navbar` active link state.
