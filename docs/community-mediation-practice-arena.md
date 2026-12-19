# Community Mediation Practice Arena: Reach a Documented Local Agreement (#3560)

## Overview

The **Community Mediation Practice Arena** is an untimed, non-competitive civic learning experience mounted at `/learn/community-mediation-arena` and `/learn/community-mediation-arena/:slug`. Learners facilitate structured fictional local disputes across three escalating levels—practicing **ground rules**, **equitable turn-taking**, **accessibility accommodations**, **power-imbalance safeguards**, and drafting a **non-binding documented local agreement summary**.

All residents, vendors, housing societies, wards, and case codes (`SYN-MED-*`) are **100% synthetic practice fixtures** (`NOT_LIVE_NOTICE`). Practice scores and draft agreements never constitute legal advice, court orders, scheme eligibility decisions, witness credibility scores, or personal risk assessments (`EDUCATIONAL_DISCLAIMER` / `NON_INFERENCE_NOTICE`).

---

## Routes, Components & Services

- **Auto-Discovered Route (`src/learn/routes/community-mediation-arena.js`):** Discovered by `src/learn/LearnRoutes.jsx` without modifying `src/App.jsx`.
- **Navigation & Localisation:** Registered in `src/components/Navbar.jsx` (prefix active-route matching + drawer link) with keys under `nav.communityMediationArena` and `communityMediationArena.*` in `src/locales/en.json`.

| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Schemas & Validators | `src/data/communityMediationScenarios/schemas.js` | Reusable `MEDIATION_LEVELS`, `SCORING_DIMENSIONS`, `DEFAULT_SCORING_RUBRIC`, `HINT_SCHEMA_TIERS`, `validateScenario`, `validateScoringRubric`, `validateHint`, `validateLevelMetadata`. |
| Level Fixtures | `src/data/communityMediationScenarios/*.js` | Level 1 (Shared Water Tap), Level 2 (Footpath Vendor & Wheelchair Access), Level 3 (RWA Caregiver Shift, Lift Access & Informal Levy), exported from `index.js`. |
| Mediation Engine | `src/services/communityMediationService.js` | Deterministic session creation, ground-rule/accessibility/safeguard toggles, speaker turn rotation, tiered hints, branching decisions with reasoning & evidence, rubric scoring, non-binding summary builder, PII note sanitizer (`sanitizeMediationNote`), source freshness/unverified checks, and `migrateProgressPayload`. |
| Storage | `src/services/communityMediationStorage.js` | Consent-gated (OFF by default), actor-scoped `localStorage` persistence under allowlisted key `civicbridge_community_mediation_v1` in `src/services/sensitiveStorageGuardService.js`. |
| UI Components | `src/components/communityMediation/` | `MediationSetupPanel.jsx`, `MediationStageCard.jsx`, `MediationAgreementSummary.jsx`, `MediationProvenancePanel.jsx`. |
| Page & Styles | `src/pages/CommunityMediationArenaPage.jsx`, `CommunityMediationArenaPage.css` | Index and workspace handling loading, empty, offline, error, and unavailable-content states; plain-language toggle; reduced-motion support; keyboard focus management; mobile responsive layout. |

---

## Reusable Schemas (`schemaVersion: "1.0.0"`)

### 1. Scenario & Level Schema
- **Identifiers & Versioning:** `id`, `slug`, `issue` (`3560`), `schemaVersion` (`"1.0.0"`), `dataVersion` (`"2026.12.1"`), `status` (`"active" | "unavailable" | "archived"`).
- **Level Metadata:** `level` (`"level1" | "level2" | "level3"`), `levelNumber` (`1 | 2 | 3`), `difficultyLabel`, `plainLanguageDifficultyLabel`, `estimatedMinutes`, `untimed: true`.
- **Non-Inference Flags (Enforced):** `claimsLegalDetermination: false`, `claimsEligibilityDecision: false`, `isCredibilityScore: false`, `isRiskAssessment: false`.
- **Synthetic Profile:** `fictionalProfile: { caseCode: "SYN-MED-*", venue, locality, syntheticNotice }`.
- **Provenance:** `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `references[]`.
- **Mediation Dossier Arrays:** `parties[]`, `groundRules[]`, `accessibilityAccommodations[]`, `powerImbalanceSafeguards[]`, `agreementTemplate`.

### 2. Hint Schema
Each stage's `hints[]` entries conform to:
```json
{
  "id": "string",
  "tier": "nudge | process_evidence | safeguard_checklist",
  "text": "Standard facilitation hint",
  "plainLanguageText": "Simple-word hint",
  "evidenceCue": "Dossier or rule reference"
}
```

### 3. Scoring Rubric Schema (`DEFAULT_SCORING_RUBRIC`)
Scores are computed deterministically across four 25-point dimensions (100 total), mapped to **non-competitive bands** (`process-steward`, `reflective-facilitator`, `guided-learner`):
- `groundRulesAndTurnTaking` (max 25)
- `accessibilityInclusion` (max 25)
- `powerImbalanceSafeguards` (max 25)
- `nonBindingClarity` (max 25)

Every stage option carries `rubricImpact`, `reasoning`, `plainLanguageReasoning`, `evidencePoints[]`, `plainLanguageEvidencePoints[]`, and `citationIds[]` so learners see the exact reasoning and evidence behind every point awarded.

### 4. Progress & Data Versioning (`migrateProgressPayload`)
Persisted snapshots store `schemaVersion` and `dataVersion`. `migrateProgressPayload(raw, scenario)` upgrades older `0.x` payloads safely, filters stale stage/clause/rule IDs against the current scenario graph, normalizes `turnIndex`, and re-sanitizes notes.

---

## Authoring Workflow & Source Review Policy

1. **Synthetic Content Only:** Author characters, wards, societies, and case codes (`SYN-MED-*`) purely as fictional examples. Never request or store Aadhaar, PAN, bank details, passwords, OTPs, or private documents.
2. **Plain-Language Parity:** Every scenario metadata field, party description, ground rule, accommodation, safeguard, hint, stage prompt, option, reasoning, and agreement clause must provide both standard and `plainLanguage*` variants.
3. **Source Provenance Review:** Every reference in `references[]` must specify `jurisdiction`, `sourceVersion`, `effectiveDate`, `checkedOn`, `verificationStatus` (`'verified' | 'stale' | 'unverified'`), and `url`.
   - References older than `STALE_REFERENCE_DAYS` (`180` days) or marked `'stale'` / `'unverified'` automatically display warning pills and a `role="alert"` banner in `MediationProvenancePanel`.
4. **Non-Binding & Non-Inference Check:** Confirm `agreementTemplate.nonBindingNotice` clearly marks the output non-binding, includes balanced vs. improper-clause safeguards, and lists statutory referral channels (e.g., DLSA Mediation Centre, Town Vending Committee, Cooperative Registrar).

---

## How Contributors Add a New Level

1. Create `src/data/communityMediationScenarios/<slug>.js` matching `schemas.js`.
2. Ensure every stage graph (`startStageId` -> `stages`) is acyclic and reaches a `terminal` stage.
3. Register the export in `src/data/communityMediationScenarios/index.js`.
4. Run the verification suite before opening a PR:
   ```bash
   npx vitest run src/data/communityMediationScenarios.test.js src/services/communityMediationService.test.js src/services/communityMediationStorage.test.js src/pages/CommunityMediationArenaPage.test.jsx src/learn/LearnRoutes.test.jsx src/components/Navbar.test.jsx src/services/sensitiveStorageGuardService.test.js src/utils/translationCoverage.test.js
   npx eslint src/data/communityMediationScenarios src/data/communityMediationScenarios.test.js src/services/communityMediationService.js src/services/communityMediationService.test.js src/services/communityMediationStorage.js src/services/communityMediationStorage.test.js src/services/sensitiveStorageGuardService.js src/components/communityMediation src/pages/CommunityMediationArenaPage.jsx src/pages/CommunityMediationArenaPage.test.jsx src/learn/routes/community-mediation-arena.js src/components/Navbar.jsx
   npm run lint:security
   npm run build
   ```
