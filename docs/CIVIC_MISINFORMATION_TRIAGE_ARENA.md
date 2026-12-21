# Civic Misinformation Triage Arena: Verify Before You Share (`#3535`)

A timed (non-punitive) and optional untimed practice game where players classify fictional viral civic messages, inspect sources, effective dates, and missing context, and select safe verification steps—without political persuasion or real personal data.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/misinformation-triage-arena`, `/civic-misinformation-triage`, and `/verify-before-you-share` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Misinformation Triage Arena`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/MisinformationTriageArenaPage.jsx`](../src/pages/MisinformationTriageArenaPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/MisinformationTriageArenaPage.css`](../src/pages/MisinformationTriageArenaPage.css) | Responsive desktop/mobile layouts, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Arena UI | [`src/components/misinformationTriage/MisinformationTriageArena.jsx`](../src/components/misinformationTriage/MisinformationTriageArena.jsx) | Entry briefing, timed vs practice mode toggle, viral message card with clue inspection, zero-penalty hints, immediate evidence feedback, 4 habits dashboard, debrief |
| Badges & Edge States | [`src/components/misinformationTriage/MisinformationTriageBadges.jsx`](../src/components/misinformationTriage/MisinformationTriageBadges.jsx) | Fictional/synthetic & non-inference banners, dated official vs flagged provenance panels, loading/empty/offline/error/unavailable states |
| Triage Engine | [`src/services/misinformationTriageEngine.js`](../src/services/misinformationTriageEngine.js) | Deterministic scoring, soft non-punitive timer (`tickTimer`), clue/hint tracking, stage restart, mode switching, debrief summary |
| Consent Storage | [`src/services/misinformationTriageStorage.js`](../src/services/misinformationTriageStorage.js) | Explicit-consent persistence scoped to `guest` or `user:<actorId>`, schema/data version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/misinformationTriageSchema.js`](../src/data/misinformationTriageSchema.js) | Validators, PII pattern detection, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/misinformationTriageScenarios.js`](../src/data/misinformationTriageScenarios.js) | Fictional viral message packs, 4 multi-stage levels (8 decisions), dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.misinformationTriage` and `triageArena.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/misinformationTriageSchema.js`)

### 2.1 Pack & Guardrails
- `TRIAGE_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` enforces:
  - `syntheticOnly: true` and `requiresRealPersonalData: false`
  - `nonPartisanNotice` and `nonInferenceNotice`
  - Zero PII matches via `findSensitivePersonalData(pack)` (blocks Aadhaar, PAN, IFSC, UPI IDs, OTPs, passwords, bank numbers)
  - Non-empty `sources`, `scenarios` (at least one `availability: 'available'`), and `levels`

### 2.2 Scenario Config (`validateScenarioConfig`)
- Requires `synthetic: true`, `requiresRealPersonalData: false`, and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), and `baselineMetrics` (`0–100` for `sourceCheck`, `dateContext`, `uncertaintyClarity`, `safeSharing`).
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content notice rather than fabricating missing rules.

### 2.3 Levels, Viral Message Cards, Clues & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation checks that a terminal or `nextNodeId: null` exit path is reachable from `entryNodeId`.
- **Node (`validateNode`)**: `prompt`, `viralMessage` (requiring `isFictional: true`, `messageText`, and inspectable `clues[]`), optional `hints[]` (`penaltyPoints: 0`), at least 2 `options[]`, `preferredOptionId`, and `preferredEvidenceSummary`.
- **Option (`validateOption`)**: `id`, `label`, `outcomeKind` (`verified_match` | `cautious_partial` | `unverified_risk`), non-negative `points`, `reasoning`, `uncertaintyNote`, `metricDeltas`, `evidenceSourceIds[]`, and `nextNodeId`.

### 2.4 Timed (Non-Punitive) vs Practice Mode
- `TRIAGE_MODES.TIMED_TRIAGE`: 90-second soft timer per stage (`DEFAULT_STAGE_SECONDS = 90`). Reaching `0:00` sets `softTimerExpired: true` with `timerPenaltyPoints: 0` and leaves every option interactive.
- `TRIAGE_MODES.PRACTICE_UNTIMED`: disables the stage timer completely. Players can toggle between modes anytime during entry or gameplay.

---

## 3. Content Authoring & Source-Review Workflow

1. **Draft Fictional Scenario Content**:
   - Use explicitly fictional municipalities, wards, and URLs (e.g., `Suryapur`, `Naya Nagar Ward 12`, `bit-demo-...info`).
   - Provide both standard text (`title`, `prompt`, `messageText`, `label`, `reasoning`) and plain-language equivalents (`plainTitle`, `plainPrompt`, `plainMessageText`, `plainLabel`, `plainReasoning`).
   - Avoid political persuasion, candidate/party references, or partisan framing; focus strictly on source quality, effective dates, context completeness, and uncertainty clarity.
2. **Attach Dated Sources & Run Source Review**:
   - Register every referenced official pattern in `TRIAGE_SCENARIO_PACK.sources` with `sourceType`, `verificationStatus`, `jurisdiction`, `effectiveDate`, `lastReviewedDate`, and `staleAfterDays` (default `180`).
   - Any source older than `staleAfterDays` is automatically flagged `STALE_SOURCE`; unverified social forwards must use `sourceType: 'unverified_community'` and `verificationStatus: 'unverified'` (`UNVERIFIED_SOURCE`).
3. **Add a New Level**:
   - Append a new entry to `TRIAGE_SCENARIO_PACK.levels` with the next unique `order` integer and a valid `domain` from `STAGE_DOMAINS`.
   - Include at least 2 nodes with inspectable `clues[]`, zero-penalty `hints[]`, `preferredOptionId`, `preferredEvidenceSummary`, and a reachable `nextNodeId: null` exit.
   - Add stage title keys (`stage<N>Title` and `stage<N>Title_plain`) to `src/locales/en.json` and run `npm test` to validate schema, reachability, and zero PII.

---

## 4. Verification & Test Plan

- **Unit Tests** (`tests/misinformation-triage-unit.test.js`): schema validation, PII detection, provenance freshness & stale/unverified flags, deterministic branching, soft non-punitive timer, stage restart, full completion debrief, and consent-gated storage + version mismatch handling.
- **Integration & Accessibility Tests** (`tests/misinformation-triage-integration.test.jsx`): entry/playing/debrief rendering, loading/error/empty/offline/unavailable states, plain-language copy, ARIA/keyboard/reduced-motion attributes, and Navbar/App/CSS integration.
