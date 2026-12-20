# Civic Rights Escape Room: Identify the Correct Institution & Remedy (#3568)

## Overview

The **Civic Rights Escape Room** is an untimed, non-competitive branching educational simulation mounted at `/learn/civic-rights-escape-room` and `/learn/civic-rights-escape-room/:slug`. Players inspect fictional civic case dossiers across four high-difficulty domains—**Service Denial**, **Records Access**, **Consumer Disputes**, and **Local Infrastructure**—and distinguish competent statutory authorities, escalation ladders, and remedies using verified statutory citations.

All characters, wards, case numbers (`SYN-*`), slips, and invoices are **100% synthetic practice fixtures** (`NOT_LIVE_NOTICE`). Escape room scores and completion paths are strictly educational and never constitute a legal determination, scheme eligibility decision, or official risk assessment (`EDUCATIONAL_DISCLAIMER`).

---

## Component & Module Architecture

- **Routing (`src/learn/routes/civic-rights-escape-room.js`):** Auto-discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')`, avoiding edits to `src/App.jsx`.
- **Navigation & Localisation:** `src/components/Navbar.jsx` registers `/learn/civic-rights-escape-room` with prefix active-route matching and localisation keys under `nav.civicRightsEscapeRoom` and `escapeRoom.*` in `src/locales/en.json`.

| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Engine | `src/services/civicRightsEscapeService.js` | Scenario schema & DAG validation (`validateScenario`), deterministic state transitions (`inspectClue`, `revealHint`, `applyBranchChoice`, `advanceStage`, `restartScenario`), non-competitive mastery calculation (`computeMasterySummary`), PII-safe reflection note sanitization (`sanitizeEscapeNote`), source freshness & unverified checks (`isReferenceStale`, `isReferenceUnverified`, `summarizeSourceHealth`), plain-text export (`buildPracticeSummaryText`), and progress migration (`migrateProgressPayload`). |
| Storage | `src/services/civicRightsEscapeStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_rights_escape_v1` in `src/services/sensitiveStorageGuardService.js`. |
| Scenarios | `src/data/civicRightsEscapeScenarios/*.js` | Reusable data-driven fictional escape rooms across all four required domains, exported from `index.js`. |
| UI Components | `src/components/escapeRoom/` | `EscapeEvidenceLocker.jsx` (fictional case profile + inspectable clue cards), `EscapeStageCard.jsx` (branching doors/detours, tiered hints, citations, focus management), `EscapeDebriefPanel.jsx` (non-competitive reflection summary, decision trail, PII-guarded study notes, copyable summary), `EscapeSourceProvenancePanel.jsx` (jurisdiction, version, effective date, stale/unverified `role="alert"` warnings). |
| Page & Styles | `src/pages/CivicRightsEscapeRoomPage.jsx`, `CivicRightsEscapeRoomPage.css` | Index and room workspace supporting loading, empty, offline, error, and unavailable states, explicit storage consent & reset/delete controls, plain-language toggle, and reduced-motion support. |

---

## Data Models & Schemas (`schemaVersion: "1.0.0"`)

Each scenario module in `src/data/civicRightsEscapeScenarios/<slug>.js` conforms to:

- **Top-Level Metadata:**
  - `id`, `slug`, `issue`, `schemaVersion`, `dataVersion`, `status` (`'active' | 'unavailable' | 'archived'`)
  - `domain` (`'service_denial' | 'records_access' | 'consumer_disputes' | 'local_infrastructure'`), `domainLabel`, `plainLanguageDomainLabel`
  - `level`, `difficultyLabel`, `estimatedMinutes`
  - `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`, `summary`, `plainLanguageSummary`
  - `fictionalProfile`: `{ caseCode, residentName, locality, syntheticNotice }`
  - `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`, `educationalDisclaimer`
- **Evidence Clues (`clues[]`):**
  - `{ id, title, plainLanguageTitle, tag, summary, plainLanguageSummary, redFlag }`
- **Verified References (`references[]`):**
  - `{ id, title, authority, citation, jurisdiction, sourceVersion, effectiveDate, checkedOn, verificationStatus ('verified' | 'stale' | 'unverified'), url }`
- **Branching Stage Graph (`startStageId` + `stages{}`):**
  - Stage: `{ id, stepNumber, totalMainSteps, kind ('decision' | 'detour' | 'terminal'), title, plainLanguageTitle, prompt, plainLanguagePrompt, recommendedClueIds[], hints[], plainLanguageHints[], options[] }`
  - Option: `{ id, label, plainLanguageLabel, isOptimal, nextStageId, citationIds[], explanation, plainLanguageExplanation }`

`validateScenario(scenario)` enforces required metadata, plain-language parity, non-legal-determination boundaries, valid reference IDs on every option, and an acyclic directed graph (DAG) reaching at least one `terminal` stage from `startStageId`.

---

## Privacy, Consent & Security Controls

1. **Zero Real Identity / Financial Prompts:** Scenarios never ask for real Aadhaar, PAN, phone numbers, credentials, OTPs, or financial details.
2. **PII Note Guard (`sanitizeEscapeNote`):** Optional player reflection notes reject 12-digit Aadhaar patterns, PAN patterns, 13–19 digit card/account sequences, OTP/PIN/CVV/password keywords, JWT tokens, and raw base64 document strings.
3. **Explicit Consent Storage:** Saving progress is **disabled by default**. Storage writes under `civicbridge_rights_escape_v1` succeed only when the actor grants explicit consent, routed through `safeStorageWrite` (`sensitiveStorageGuardService.js`). Per-room reset and global consent withdrawal/deletion controls are always available.

---

## Content Review & Source Verification Policy

1. Every legal/scheme reference must display `jurisdiction`, `sourceVersion`, `effectiveDate`, and `checkedOn`.
2. References older than `STALE_REFERENCE_DAYS` (`180` days) or flagged `verificationStatus: 'stale'` / `'unverified'` automatically trigger visible badges and a `role="alert"` warning banner in `EscapeSourceProvenancePanel`.
3. Content reviewers must verify that no scenario implies guaranteed outcomes, legal advice, or eligibility rulings.

---

## Contributor Instructions (Adding a New Escape Room)

1. Create a scenario module in `src/data/civicRightsEscapeScenarios/<slug>.js` matching `schemaVersion: "1.0.0"`, with complete `plainLanguage*` text, fictional `SYN-*` identifiers, and acyclic branching stages.
2. Export and add it to `CIVIC_RIGHTS_ESCAPE_SCENARIOS` in `src/data/civicRightsEscapeScenarios/index.js`.
3. Run the verification suite before opening a PR:
   ```bash
   npx vitest run src/data/civicRightsEscapeScenarios.test.js src/services/civicRightsEscapeService.test.js src/services/civicRightsEscapeStorage.test.js src/pages/CivicRightsEscapeRoomPage.test.jsx src/learn/LearnRoutes.test.jsx src/components/Navbar.test.jsx src/services/sensitiveStorageGuardService.test.js src/utils/translationCoverage.test.js
   npx eslint src/data/civicRightsEscapeScenarios src/data/civicRightsEscapeScenarios.test.js src/services/civicRightsEscapeService.js src/services/civicRightsEscapeService.test.js src/services/civicRightsEscapeStorage.js src/services/civicRightsEscapeStorage.test.js src/services/sensitiveStorageGuardService.js src/components/escapeRoom src/pages/CivicRightsEscapeRoomPage.jsx src/pages/CivicRightsEscapeRoomPage.test.jsx src/learn/routes/civic-rights-escape-room.js src/components/Navbar.jsx
   npm run lint:security
   npm run build
   ```
