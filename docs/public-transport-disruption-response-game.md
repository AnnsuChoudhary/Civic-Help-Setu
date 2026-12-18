# Public Transport Disruption Response Game: Reroute Vulnerable Passengers (#3561)

Untimed, synthetic civic practice simulation for rerouting vulnerable public transport passengers during **fictional service disruptions** across **step-free accessible alternatives, fare/concession protections, and missed-connection safeguards**—with **offline fallback** and a clear distinction between **simulated and live information**.

> **Simulation & Non-Determination Policy:** Every corridor, alert, passenger profile, and fare figure is **100% synthetic**. Practice indicators and debrief feedback are educational only and **never** infer legal eligibility, credibility, legal outcomes, or official safety risk.

---

## 1. Architecture & Route Integration

- **Route Registration:** [transit-disruption-game.js](../src/learn/routes/transit-disruption-game.js), auto-discovered by [LearnRoutes.jsx](../src/learn/LearnRoutes.jsx) at:
  - `/learn/transit-disruption-game` (Level catalog, consent controls, offline fallback status)
  - `/learn/transit-disruption-game/:scenarioId` (4-stage interactive simulation runner)
- **Navigation & i18n:** Linked in [Navbar.jsx](../src/components/Navbar.jsx) with active-route matching and English keys in [en.json](../src/locales/en.json).
- **Scenarios (`src/data/transitDisruptionScenarios/`):**
  - `level1-metro-lift-outage.js` — Level 1: Suryapur Metro lift outage (wheelchair & low-vision riders)
  - `level2-monsoon-bus-diversion.js` — Level 2: Nandini Nagar monsoon bus diversion (pregnant & deaf riders, last-mile feeder hold)
  - `level3-suburban-rail-surge-disruption.js` — Level 3: Kaveri suburban rail signal failure (electric wheelchair escort parity & anti-surge vouchers)
  - `index.js` — Exports `TRANSIT_DISRUPTION_SCENARIOS`, `TRANSIT_SCENARIO_BY_ID`, `TRANSIT_LEVEL_CATALOG`, `loadTransitDisruptionScenarios`, `findTransitDisruptionScenario`
- **Pure Engine (`src/services/transitDisruptionGameService.js`):**
  - `validateScenario` / `validateAllScenarios` / `migrateScenarioSchema`
  - `evaluateSourceFreshness` / `summarizeSourceHealth` (`STALE_SOURCE_DAYS = 180`, `verified === false` flagging)
  - `detectSensitiveInput` (blocks Aadhaar, PAN, OTP/PIN, passwords, bank/UPI/card numbers, JWT/keys)
  - `evaluateAlertsStage`, `computeFareAndConnectionImpact`, `evaluateRerouteStage`, `resolveActiveBranch`, `evaluateBranchChoice`, `evaluateCoordinationChecklist`, `computeTransitDebrief`
- **Consent-Gated Storage (`src/services/transitDisruptionStorage.js`):**
  - Allowlisted key `chs_transit_disruption_game_progress` registered in [sensitiveStorageGuardService.js](../src/services/sensitiveStorageGuardService.js) (`consentRequired: true`).
  - Zero `localStorage` writes before explicit opt-in; supports resume, per-scenario restart, corrupted/unsupported-version recovery, and full deletion/consent withdrawal (`clearAllTransitProgress`).
- **UI Components (`src/pages/TransitDisruptionGamePage.jsx`, `TransitDisruptionGamePage.css`, `src/components/transitDisruption/`):**
  - `TransitAlertsStage`, `TransitReroutePlannerStage`, `TransitBranchingStage`, `TransitDebriefPanel`, `TransitProvenancePanel`.

---

## 2. Reusable Scenario, Level, Hint & Scoring Schema (`schemaVersion: "1.0.0"`)

| Field | Type | Validation & Versioning Rules |
| --- | --- | --- |
| `id`, `slug` | `string` | Unique scenario identifier & URL slug |
| `schemaVersion` | `string` | Must be in `SUPPORTED_SCHEMA_VERSIONS` (`['1.0.0']`) |
| `level`, `levelLabel`, `plainLevelLabel` | `number`, `string` | Positive integer level (`1..3`) & standard/plain labels |
| `synthetic` | `boolean` | Must equal `true` |
| `fictionalNetwork`, `dataSourceMode` | `string` | Clearly fictional agency & `'simulated_offline_fallback'` |
| `jurisdiction`, `sourceVersion`, `effectiveDate`, `lastVerifiedOn` | `string` | Non-empty provenance & `YYYY-MM-DD` ISO dates |
| `passengerProfiles` | `Array<PassengerProfile>` | >=1 fictional vulnerable commuter with walk, budget & buffer limits |
| `ruleSources` | `Array<RuleSource>` | >=2 sources with `jurisdiction`, `effectiveDate`, `lastVerifiedOn`, boolean `verified` |
| `serviceAlerts` | `Array<ServiceAlert>` | >=3 alerts with `expectedClassification`, `reasoning`, and valid `ruleSourceId` |
| `routeOptions` | `Array<RouteOption>` | >=3 options with `stepFreeAccessible`, numeric `fareInr`, `reasoning`, and `isRecommended` |
| `backupContingencies` | `Array<BackupContingency>` | >=2 backup plans modeling time and fare impact |
| `branchRules` | `Array<BranchRule>` | >=2 rules sorted by ascending `priority`, including `condition: { type: 'default' }` |
| `coordinationChecklist` | `Array<ChecklistItem>` | >=3 pre-dispatch accessibility & zero-PII confirmations |
| `hints` | `object` | Non-empty arrays for `alerts`, `reroute`, `branching`, `debrief` |
| `scoringWeights` | `object` | `accessibility`, `connections`, `fareProtection`, `alertVerification` summing to `100` |

---

## 3. Contributor Authoring & Source Review Workflow

1. **Create a Scenario Module:** Copy an existing module in `src/data/transitDisruptionScenarios/` and assign a unique `id`, `slug`, `schemaVersion: '1.0.0'`, and `level`.
2. **Register in Catalog:** Add the scenario to `TRANSIT_DISRUPTION_SCENARIOS` in `src/data/transitDisruptionScenarios/index.js` (and add a level descriptor to `TRANSIT_LEVEL_CATALOG` if introducing Level 4+).
3. **Source Review Checklist:**
   - Ensure `synthetic: true` and fictional agency/commuter names; never connect live transit APIs or request Aadhaar, bank/UPI details, passwords, or OTPs.
   - Include `jurisdiction`, `effectiveDate`, `lastVerifiedOn`, and `sourceVersion` on every `ruleSources` entry.
   - Mark unofficial/rumor items `verified: false` with `unverifiedReason`, and verify dates against the 180-day `STALE_SOURCE_DAYS` threshold.
   - Provide `plainTitle`, `plainSummary`, `plainReasoning`, and `plainLabel` strings for plain-language and localisation readiness.
4. **Accessibility Review:** Keep single `<h1>`, `aria-live="polite"` status announcements, keyboard-operable controls (`ArrowLeft`/`ArrowRight` stepper), `>=44px` touch targets, visible `:focus-visible` outlines, and `useReducedMotion()` / `prefers-reduced-motion` support.
5. **Validate & Test:** Run the verification suite below before opening a PR.

---

## 4. Verification Commands

```bash
npx vitest run \
  src/data/transitDisruptionScenarios.test.js \
  src/services/transitDisruptionGameService.test.js \
  src/services/transitDisruptionStorage.test.js \
  src/pages/TransitDisruptionGamePage.test.jsx \
  src/learn/LearnRoutes.test.jsx \
  src/components/Navbar.test.jsx \
  src/services/sensitiveStorageGuardService.test.js

npx eslint \
  src/learn/routes/transit-disruption-game.js \
  src/data/transitDisruptionScenarios \
  src/data/transitDisruptionScenarios.test.js \
  src/services/transitDisruptionGameService.js \
  src/services/transitDisruptionGameService.test.js \
  src/services/transitDisruptionStorage.js \
  src/services/transitDisruptionStorage.test.js \
  src/services/sensitiveStorageGuardService.js \
  src/components/transitDisruption \
  src/components/Navbar.jsx \
  src/pages/TransitDisruptionGamePage.jsx \
  src/pages/TransitDisruptionGamePage.test.jsx

npm run lint:security
npm run contracts:check
npm run build
```
