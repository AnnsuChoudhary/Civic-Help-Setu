# Civic Translation Quality Tournament: Detect Meaning Lost Across Languages (#3572)

## Overview

The **Civic Translation Quality Tournament** is an untimed, non-competitive bilingual review game mounted under `/learn/translation-quality-tournament` and `/learn/translation-quality-tournament/:slug`. Players compare approved source civic notices against unverified machine-translated drafts (with semantic back-translations), diagnose dangerous modal/negation/deadline shifts, and compile cited correction packets for simulated human bilingual review.

- **Synthetic fixtures only:** All municipalities, welfare directorates, water authorities, notice IDs, and machine-translated drafts are fictional training scenarios. The experience never requests real identity documents (Aadhaar/PAN), credentials, OTPs, or financial details.
- **Educational non-determination:** Practice points and simulated human-review packets measure translation-risk detection only. Never treat scores, correction drafts, or scenario outcomes as a legal determination, eligibility decision, or risk assessment.
- **Local simulation only:** Submitting a correction packet produces a structured local practice packet (`isSimulatedLocalOnly: true`) and never transmits data to an external server or live government portal.

---

## Architecture

### Route & Navigation Integration
- **Route registry:** `src/learn/routes/translation-quality-tournament.js` — automatically discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')` without modifying `src/App.jsx`.
- **Navigation:** `src/components/Navbar.jsx` links to `/learn/translation-quality-tournament` with active-route matching and localisation key `nav.translationTournament` in `src/locales/en.json`.

### Modules

| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Engine | `src/services/translationTournamentService.js` | Deterministic clause diagnostics (`computeClauseDiagnostics`, `evaluateClausePair`), branching transitions (`applyStageDecision`, `advanceStage`, `goToPreviousStage`), correction & shortcut guard evaluation (`evaluateCorrectionStage`, `buildHumanReviewSubmission`), progressive hints, source staleness (`summarizeSourceHealth`), reviewer-note PII sanitization (`sanitizeReviewerNote`), payload migration (`migrateProgressPayload`), and schema validation (`validateScenario`). |
| Storage | `src/services/translationTournamentStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_translation_tournament_v1` in `src/services/sensitiveStorageGuardService.js`, with single-scenario reset and full deletion controls. |
| Scenarios | `src/data/translationTournamentScenarios/*.js` | Reusable data-driven synthetic levels (`show-cause-hearing-translation.js`, `welfare-kyc-exemption-translation.js`, `water-advisory-relief-translation.js`) exported from `index.js`. |
| UI Components | `src/components/translationTournament/` | `NoticeComparisonBoard.jsx`, `TournamentBranchingStage.jsx`, `TournamentDebriefPanel.jsx`, `SourceProvenancePanel.jsx`. |
| Page & Styles | `src/pages/TranslationTournamentPage.jsx`, `TranslationTournamentPage.css` | Index + scenario views, loading/empty/offline/error/unavailable states, plain-language toggle, reduced-motion support, keyboard/focus management, and responsive layout using Civic Help Setu CSS variables. |

---

## Data Models & Schemas

### Scenario Schema (`schemaVersion: "1.0.0"`)
- `slug`, `schemaVersion`, `dataVersion`
- `hazardType` (`'modal_deadline_shift' | 'exemption_negation_drop' | 'safety_condition_inversion'`)
- `level` (`'foundational' | 'intermediate' | 'advanced'`), `levelNumber` (`1 | 2 | 3`)
- `sourceLanguage`, `targetLanguage`
- `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`
- `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`
- `summary`, `plainLanguageSummary`, `problemStatement`, `plainLanguageProblemStatement`
- `clausePairs[]`: Array of paired clauses (`id`, `clauseRef`, `sourceText`, `plainLanguageSource`, `machineTranslatedText`, `backTranslation`, `riskStatus`: `'critical_inversion' | 'high_ambiguity' | 'accurate'`, `hazardCategory`, `verificationStatus`: `'verified' | 'unverified'`, `lossExplanation`, `plainLanguageLossExplanation`, `correctionOptions[]` where hazardous clauses provide at least 2 options and exactly 1 `isAccurate: true` replacement).
- `stages[]`: Ordered main stages (`clause_audit`, `harm_assessment`, `correction_builder`, `human_review_outcome`) plus `isBranchOnly: true` remediation stages. Every stage requires `hints[]` and options with `explanation`, `citation`, and `nextStageId`.
- `debrief`: `summary`, `plainLanguageSummary`, `keyTakeaways[]`, `humanReviewProtocol[]`.
- `officialReferences[]`: Traceable items with `id`, `title`, `jurisdiction`, `sourceVersion`, `effectiveDate`, `checkedOn`, `verificationStatus` (`'verified' | 'stale' | 'unverified'`), `url`, `note`, `plainLanguageNote`.

---

## Content Review Guidelines

1. **Synthetic Names Only:** Always label jurisdictions and notice IDs clearly as fictional training fixtures. Never embed real people, Aadhaar/PAN numbers, OTPs, or financial records.
2. **Exact Semantic Back-Translations:** Provide faithful literal back-translations on machine-translated clauses so reviewers of any script background can verify the exact meaning inversion.
3. **Plain-Language Parity:** Include `plainLanguageTitle`, `plainLanguageSubtitle`, `plainLanguageSummary`, `plainLanguageSource`, `plainLanguageLossExplanation`, and `plainLanguageLabel` across scenarios and stages.
4. **Source Provenance & Stale/Unverified Warnings:** Every legal or scheme reference must state `jurisdiction`, `sourceVersion`, `effectiveDate`, and `checkedOn`. References older than 365 days are flagged as `stale`; negative examples are explicitly marked `unverified`.

---

## Contributor Instructions

1. Create a new scenario module under `src/data/translationTournamentScenarios/<slug>.js` conforming to `schemaVersion: "1.0.0"`.
2. Export it in `TRANSLATION_TOURNAMENT_SCENARIOS` inside `src/data/translationTournamentScenarios/index.js`.
3. Update `src/data/translationTournamentScenarios.test.js` if adding new hazard types or level counts, then run:
   - `npm test -- src/data/translationTournamentScenarios.test.js`
   - `npm test -- src/services/translationTournamentService.test.js src/services/translationTournamentStorage.test.js src/pages/TranslationTournamentPage.test.jsx`
   - `npm run lint:security`

---

## Test Plan & Verification

- `src/data/translationTournamentScenarios.test.js`: Schema validation across all 3 scenarios, hazard-type & progressive-level coverage, fictional/no-PII checks, and verified/stale/unverified provenance coverage.
- `src/services/translationTournamentService.test.js`: Clause diagnostics, branching & remediation loops, correction builder & human-review packet generation, deterministic scoring, hints, PII blocking in reviewer notes, source staleness (`>365` days), payload migration, and negative validation cases.
- `src/services/translationTournamentStorage.test.js`: Consent gating (zero writes before opt-in), actor scope isolation, single-scenario reset, consent withdrawal/deletion, and LeakGuard pattern rejection.
- `src/pages/TranslationTournamentPage.test.jsx`: Loading, empty, offline, error, and unavailable states; end-to-end multi-stage player journey with branch remediation, correction packet submission, debrief, consent persistence & reset, plain-language toggle, stale/unverified provenance warnings, `LearnRoutes` integration, and accessibility checks (single `h1`, landmarks, `aria-live`, `aria-pressed`, labelled controls, and reduced-motion class).
