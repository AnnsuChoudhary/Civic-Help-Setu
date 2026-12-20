# Civic Emergency Communication Relay Game (#3566)

Untimed, synthetic civic practice simulation for delivering **multilingual, accessible emergency alerts** across **SMS, audio, public signage, and community networks**—testing reach, clarity, timing, and misinformation resilience **without issuing real alerts**.

> **Simulation & Non-Determination Notice:** All communities, incidents, and message previews are **100% synthetic**. Practice scores and debrief explanations are educational feedback only and are **never** a legal determination, scheme eligibility decision, or official emergency risk assessment.

---

## 1. Architecture Overview

### Route & Navigation Integration
- Registered via [emergency-communication-relay.js](../src/learn/routes/emergency-communication-relay.js), auto-discovered by [LearnRoutes.jsx](../src/learn/LearnRoutes.jsx) at:
  - `/learn/emergency-communication-relay` (scenario index)
  - `/learn/emergency-communication-relay/:scenarioId` (4-stage simulation runner)
- Linked in [Navbar.jsx](../src/components/Navbar.jsx) with active-route matching and translation keys in [en.json](../src/locales/en.json).

### Module Map
- **Data Scenarios (`src/data/emergencyRelayScenarios/`):**
  - `kamla-nagar-monsoon-flash-flood.js` (Level 1 · Foundation Relay)
  - `meera-basti-heatwave-power-cut.js` (Level 2 · Accessibility & Power-Outage Relay)
  - `surya-ghat-chemical-smoke-rumor.js` (Level 3 · Misinformation Resilience & Compound Relay)
  - `index.js` (`EMERGENCY_RELAY_SCENARIOS`, `SCENARIO_BY_ID`, `RELAY_CHANNELS`, `LEVEL_DEFINITIONS`, `loadEmergencyRelayScenarios`, `findEmergencyRelayScenario`)
- **Pure Game Engine (`src/services/emergencyRelayGameService.js`):**
  - `validateScenario` / `validateAllScenarios`: enforces `synthetic: true`, fictional community/jurisdiction provenance, 4-channel parity (`sms`, `audio`, `signage`, `community_network`), branch fallback (`default`), per-stage hints, and anti-overclaim/no-PII checks.
  - `evaluateSourceFreshness`: flags `verified === false` (`isUnverified`) and records older than `180` days (`STALE_SOURCE_DAYS`).
  - `detectSensitiveInput`: blocks Aadhaar-like numbers, PAN, OTPs/PINs, passwords, UPI/card numbers, and JWTs in optional player reflection notes.
  - `evaluateTriageStage`, `evaluateChannelPlan`, `resolveActiveBranch`, `evaluateBranchChoice`, `evaluateSafetyChecklist`, and `computeRelayDebrief`.
  - `selectPlainOrStandard` and `createRelayTranslator` for plain-language and localisation support.
- **Consent-Gated Storage (`src/services/emergencyRelayStorage.js`):**
  - Allowlisted key `chs_emergency_relay_game_progress` registered in `src/services/sensitiveStorageGuardService.js` (`consentRequired: true`).
  - Zero `localStorage` writes occur until explicit consent is granted; supports resume, reset, corrupted-state recovery, and full deletion/consent withdrawal (`clearRelayProgress`).
- **UI Page & Components (`src/pages/EmergencyRelayGamePage.jsx`, `EmergencyRelayGamePage.css`, `src/components/emergencyRelay/`):**
  - `RelayTriageStage`: Stage 1 message/rumor triage with unverified & stale badges.
  - `RelayChannelPlannerStage`: Stage 2 channel toggles, language variants, accessibility adaptations, release timing, and `SIMULATION PREVIEW (NOT TRANSMITTED)` box.
  - `RelayBranchingStage`: Stage 3 deterministic field consequence branch, non-PII safety checklist, and guarded reflection note.
  - `RelayDebriefPanel`: Stage 4 untimed non-competitive debrief across Reach, Clarity, Timing, and Misinformation Resilience with cited evidence & rule sources.
  - `RelayProvenancePanel`: Jurisdiction, `sourceVersion`, `effectiveDate`, `lastVerifiedOn`, unverified badges, and stale-source warnings.

---

## 2. Data Model & Schema

Each scenario module must export an object passing `validateScenario(scenario)`:

| Field | Type | Validation Rules |
| --- | --- | --- |
| `id`, `slug` | `string` | Unique identifier and URL slug |
| `level`, `levelLabel` | `number`, `string` | Positive integer level (`1..3`) and display label |
| `synthetic` | `boolean` | Must be `true` |
| `fictionalCommunity`, `jurisdiction`, `sourceVersion` | `string` | Non-empty fictional community & reference metadata |
| `effectiveDate`, `lastVerifiedOn` | `YYYY-MM-DD` | Valid ISO calendar dates |
| `ruleSources` | `Array<RuleSource>` | Each requires `id`, `title`, `jurisdiction`, `sourceVersion`, `effectiveDate`, `lastVerifiedOn`, `verified` (`boolean`) |
| `triageItems` | `Array<TriageItem>` | At least 3 items; `expectedClassification` in `verified_official \| unverified_rumor \| stale_bulletin`; valid `ruleSourceId` |
| `channelPlanConfig` | `object` | Must configure all 4 channels (`sms`, `audio`, `signage`, `community_network`), each with >=2 `recommendedLanguages`, >=2 `accessibilityOptions`, valid `ruleSourceId`, plus >=2 `timingWindows` |
| `branchRules` | `Array<BranchRule>` | At least 2 rules sorted by `priority`, including a `condition: { type: 'default' }` fallback and >=2 `options` each |
| `safetyChecklist` | `Array<ChecklistItem>` | Pre-release anti-scam & simulation-marker confirmations |
| `hints` | `object` | Non-empty hint arrays for `triage`, `channels`, `branching`, and `debrief` |

---

## 3. Content Review & Safety Checklist

Before adding or updating a scenario:
1. **Synthetic Only & No Real Alerts:** Use clearly fictional communities and keep `SIMULATION ONLY` markers visible. Never integrate live SMS, siren, or push dispatch.
2. **Zero PII / Credentials:** Never ask players for real names, Aadhaar, PAN, OTPs, passwords, or bank/UPI details.
3. **Non-Determination Framing:** Keep scores as educational simulation indicators (`Reach`, `Clarity`, `Timing`, `Misinformation Resilience`); never present them as legal determinations, eligibility decisions, or official risk assessments.
4. **Traceable Provenance:** Populate `jurisdiction`, `sourceVersion`, `effectiveDate`, and `lastVerifiedOn` for every rule source. Set `verified: false` for rumors/unverified forwards and include `staleNote` for records >180 days old.
5. **Plain Language & Accessibility:** Provide `plainTitle`, `plainSummary`, `plainText`, `plainLabel`, and `plainExplanation` strings. Keep controls keyboard-operable, maintain a single `<h1>`, expose `aria-live="polite"` updates, use `>=44px` touch targets, and honour `prefers-reduced-motion`.

---

## 4. Running Tests & Verification

```bash
npx vitest run \
  src/data/emergencyRelayScenarios.test.js \
  src/services/emergencyRelayGameService.test.js \
  src/services/emergencyRelayStorage.test.js \
  src/pages/EmergencyRelayGamePage.test.jsx \
  src/learn/LearnRoutes.test.jsx \
  src/components/Navbar.test.jsx \
  src/services/sensitiveStorageGuardService.test.js
```

Run lint, security lint, and production build checks:

```bash
npx eslint \
  src/learn/routes/emergency-communication-relay.js \
  src/data/emergencyRelayScenarios \
  src/services/emergencyRelayGameService.js \
  src/services/emergencyRelayStorage.js \
  src/services/sensitiveStorageGuardService.js \
  src/components/emergencyRelay \
  src/components/Navbar.jsx \
  src/pages/EmergencyRelayGamePage.jsx
npm run lint:security
npm run build
```
