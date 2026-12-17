# Public Digital Kiosk Usability Challenge (#3576)

An untimed, synthetic practice test-lab integrated into Civic Help Setu (`/learn/kiosk-usability` and `/learn/kiosk-usability/:slug`). Players audit fictional public kiosk screens to identify confusing labels, inaccessible controls, language barriers, and privacy risks, navigate branching resident journeys, and propose measurable usability fixes.

## Component Architecture

- **Route Registration (`src/learn/routes/kiosk-usability.js`)**: Auto-discovered by `src/learn/LearnRoutes.jsx` without modifying `src/App.jsx`.
- **Page Shell (`src/pages/KioskUsabilityChallengePage.jsx` + `.css`)**:
  - Integrates with `LanguageContext` (`t`, `isPlainLanguage`, `togglePlainLanguage`), `AccessibilityContext` (`speakText`, `stopSpeaking`, `isSpeaking`), and `NetworkContext` (`isOnline`).
  - Handles `loading`, `empty`, `offline`, `error`, and `unavailable` states.
  - Manages consent-gated local persistence, restart, resume, keyboard focus management, and `aria-live="polite"` announcements.
- **UI Components (`src/components/kioskUsability/`)**:
  - `KioskScreenSimulator.jsx`: Stage 1 interactive fictional kiosk frame & issue classifier with evidence-backed explanations and progressive hints.
  - `KioskBranchingStage.jsx`: Stage 2 multi-step branching resident journey decision tree with decision history trail and citations.
  - `KioskFixProposalStage.jsx`: Stage 3 measurable fix selector computing live Before/After metrics (`tapTargetPx`, `contrastRatio`, `readingGradeLevel`, `exposedPersonalFields`, `estimatedCompletionPct`) and rendering a simulated redesigned kiosk preview.
  - `KioskDebriefPanel.jsx`: Non-competitive debrief showing practice readiness band, rubric breakdown, measurable impact, full evidence trail, and non-determination notice.
  - `KioskProvenancePanel.jsx`: Displays `jurisdiction`, `sourceVersion`, `effectiveDate`, `lastVerified`, visible **Stale Source Warning** (>180 days or `verificationStatus: 'stale'`), **Unverified Content Flag**, and traceable citations.

## Data Model & Schemas

Scenario packs live in `src/data/kioskUsabilityScenarios/*.js` and are validated by `validateKioskScenario()` in `src/services/kioskUsabilityService.js`.

- **Required Top-Level Fields**:
  - `id`, `slug`, `schemaVersion`, `isSynthetic: true`, `available`, `difficulty`, `estimatedMinutes`
  - `title`, `plainTitle`, `subtitle`, `plainSubtitle`
  - `residentProfile` (`name`, `context`, `plainContext`, `assistiveNeeds`)
  - `kioskMeta` (`kioskId`, `locationLabel`, `taskGoal`)
  - `provenance` (`jurisdiction`, `sourceVersion`, `effectiveDate`, `lastVerified`, `verificationStatus`: `'verified' | 'stale' | 'unverified'`, `citations[]`)
  - `baselineMetrics` (`tapTargetPx`, `contrastRatio`, `readingGradeLevel`, `exposedPersonalFields`, `estimatedCompletionPct`)
  - `stages`: ordered array of 3 stages (`inspect`, `branch`, `fix`).
- **Issue Categories**: `confusing_label`, `inaccessible_control`, `language_barrier`, `privacy_risk`, `compliant`.
- **Scoring Rubric (Deterministic, 0–100)**:
  - Stage 1 (`inspect`): up to 40 pts proportional to correctly classified kiosk controls.
  - Stage 2 (`branch`): up to 40 pts summed across chosen branching nodes (capped at 40).
  - Stage 3 (`fix`): up to 20 pts for recommended fixes minus 6 pts per non-recommended decoy (floored at 0).
  - Qualitative non-competitive bands: *Kiosk Explorer* (<55), *Barrier Spotter* (55–84), *Inclusive Kiosk Architect* (85+).

## Privacy, Consent & Guardrails

- **Synthetic Data Only**: `validateKioskScenario()` rejects 12-digit Aadhaar patterns, PAN patterns, and live credential prompts (`enter your aadhaar/pan/password/pin/cvv/bank account`).
- **Consent-Gated Storage (`src/services/kioskUsabilityStorage.js`)**:
  - Registered in `STORAGE_INVENTORY_ALLOWLIST` (`src/services/sensitiveStorageGuardService.js`) under `civicbridge_kiosk_usability_v1`.
  - Default consent is `false`; nothing is written to `localStorage` until the player explicitly opts in.
  - Writes pass through `safeStorageWrite()` leak inspection and are scoped by actor ID.
  - Explicit **Restart Scenario** and **Delete Saved Data & Withdraw Consent** controls are always available.
- **Non-Determination Policy**: Scores and metrics are strictly educational usability estimates and are never legal determinations, eligibility decisions, or official risk assessments.

## Content Review & Contributor Instructions

1. Add a new scenario module under `src/data/kioskUsabilityScenarios/<slug>.js` and export it in `src/data/kioskUsabilityScenarios/index.js`.
2. Verify `isSynthetic: true`, fictional resident names/kiosk IDs, and plain-language (`plainTitle`, `plainExplanation`, `plainPrompt`) variants.
3. Provide complete `provenance` (`jurisdiction`, `sourceVersion`, `effectiveDate`, `lastVerified`, `verificationStatus`) and valid `citations` referenced by every element, branch option, and fix. Mark draft/unconfirmed notices `verificationStatus: 'unverified'`.
4. Run `npm test`, `npm run lint`, `npm run lint:security`, and `npm run build` before opening a PR.
