# Civic Supply Chain Resilience Game: Keep Essential Services Running (#3556)

Untimed, synthetic civic systems simulation for managing **potable water, essential medicine cold-chain buffers, and sanitation consumables** during disruptions—modeling **inventory reserves, weighted distribution equity, rumor/stale-ledger screening, and multi-department escalation** using 100% fictional data and **zero clinical recommendations**.

> **Non-Clinical & Non-Determination Policy:** Every ward, depot, clinic, stock number, and bulletin is **100% synthetic**. This simulation models **supply-chain logistics only** (never clinical diagnosis, treatment, or drug dosing). Practice indicators are strictly educational and **never** infer scheme eligibility, credibility, legal outcomes, or official risk.

---

## 1. Architecture, Routes & Components

- **Route Registration:** [supply-chain-resilience-game.js](../src/learn/routes/supply-chain-resilience-game.js), auto-discovered by [LearnRoutes.jsx](../src/learn/LearnRoutes.jsx) without modifying `App.jsx`:
  - `/learn/supply-chain-resilience-game` — Level catalog, plain-language toggle, consent controls, offline fallback status, loading/empty/error states
  - `/learn/supply-chain-resilience-game/:scenarioId` — 4-stage interactive simulation runner + unavailable-content handling
- **Navigation & i18n:** Linked in [Navbar.jsx](../src/components/Navbar.jsx) with active-route matching and localisation keys in [en.json](../src/locales/en.json).
- **Reusable Scenarios (`src/data/supplyChainResilienceScenarios/`):**
  - `schemas.js` — Schema constants (`DATA_SCHEMA_VERSION = '1.0.0'`, `STALE_SOURCE_DAYS = 180`), stage order, signal classifications, and field specification
  - `level1-water-chlorination-outage.js` — Level 1 (`water`): Suryapur feeder line break (potable water tankers & residual chlorine safety checks)
  - `level2-medicine-cold-chain-buffer.js` — Level 2 (`medicine`): Meera Nagar power cut & landslide (passive cold-box holdover & essential kit routing—strictly non-clinical)
  - `level3-sanitation-compound-disruption.js` — Level 3 (`sanitation`): Kaveri Basin waterlogging (accessible toilets, dignity/hygiene kits, desludging spares, safe water packs)
  - `index.js` — Exports `SUPPLY_CHAIN_SCENARIOS`, `SUPPLY_CHAIN_SCENARIO_BY_ID`, `SUPPLY_CHAIN_LEVEL_CATALOG`, `loadSupplyChainScenarios`, `findSupplyChainScenario`
- **Pure Engine (`src/services/supplyChainResilienceService.js`):**
  - `validateScenario` / `validateAllScenarios` / `migrateScenarioSchema` (`0.9.0` → `1.0.0`)
  - `evaluateSourceFreshness` / `summarizeSourceHealth` (flags `verified === false` and `> 180` days stale)
  - `detectSensitiveInput` (blocks Aadhaar, ABHA, PAN, OTP/PIN, passwords, bank/UPI/IFSC, JWT/private keys)
  - `evaluateSignalsStage`, `normalizeAllocations`, `computeInventoryAndEquityMetrics`, `evaluateDistributionStage`, `resolveActiveBranch`, `evaluateBranchChoice`, `evaluateCoordinationChecklist`, `computeSupplyChainDebrief`
- **Consent-Gated Storage (`src/services/supplyChainResilienceStorage.js`):**
  - Allowlisted key `chs_supply_chain_resilience_progress` registered in [sensitiveStorageGuardService.js](../src/services/sensitiveStorageGuardService.js) (`consentRequired: true`).
  - Zero `localStorage` writes before explicit consent; supports resume, per-level restart, schema/corrupt-JSON recovery, and full deletion on consent withdrawal.
- **UI Components (`src/pages/SupplyChainResilienceGamePage.jsx`, `SupplyChainResilienceGamePage.css`, `src/components/supplyChainResilience/`):**
  - `SupplyChainInventoryStage` (Stage 1: depot snapshot & signal/rumor audit)
  - `SupplyChainDistributionStage` (Stage 2: interactive zone allocation steppers, live reserve/equity KPIs & escalation protocol)
  - `SupplyChainBranchingStage` (Stage 3: priority-matched disruption twist, non-clinical/zero-PII safeguards & PII-guarded reflection note)
  - `SupplyChainDebriefPanel` (Stage 4: untimed non-competitive pillar breakdown, decision evidence trace & provenance)
  - `SupplyChainProvenancePanel` (jurisdiction, effective date, last verified date, stale & unverified flags)

---

## 2. Reusable Scenario, Level, Hint & Scoring Schema (`schemaVersion: "1.0.0"`)

| Field | Type | Validation & Versioning Rules |
| --- | --- | --- |
| `id`, `slug` | `string` | Unique scenario identifier & URL-safe slug |
| `schemaVersion` | `string` | Must be in `SUPPORTED_SCHEMA_VERSIONS` (`['1.0.0']`); `migrateScenarioSchema` upgrades `'0.9.0'` |
| `level`, `domain` | `number`, `string` | Positive integer level (`1..3+`) and `'water' \| 'medicine' \| 'sanitation'` |
| `synthetic`, `dataSourceMode` | `boolean`, `string` | Must be `true` and `'simulated_offline_fallback'` |
| `jurisdiction`, `effectiveDate`, `lastVerifiedOn` | `string` | Non-empty jurisdiction & valid `YYYY-MM-DD` ISO dates |
| `inventoryProfile` | `object` | Positive `availableUnits`, `minimumSafeReserveUnits >= 1`, `baselineDailyDemandUnits > 0` |
| `demandZones` | `Array<DemandZone>` | `>= 2` fictional zones with `requiredUnits`, `equityWeight`, `minimumFloorUnits` |
| `ruleSources` | `Array<RuleSource>` | `>= 2` sources with `authority`, `jurisdiction`, `effectiveDate`, `lastVerifiedOn`, boolean `verified` |
| `supplySignals` | `Array<SupplySignal>` | `>= 3` signals (`verified_shortage \| unverified_rumor \| stale_ledger`) referencing `ruleSourceId` |
| `escalationProtocols` | `Array<EscalationProtocol>` | `>= 3` protocols with `reserveUnlockUnits >= 0`, `leadTimeHours`, at least one `isRecommended: true` |
| `branchRules` | `Array<BranchRule>` | `>= 2` strictly increasing `priority` rules ending with `{ type: 'default' }` |
| `coordinationChecklist` | `Array<ChecklistItem>` | `>= 3` pre-dispatch non-clinical & zero-PII safeguards |
| `hints` | `object` | Non-empty hint arrays for `inventory`, `distribution`, `branching`, `debrief` |
| `scoringWeights` | `object` | `inventoryResilience`, `distributionEquity`, `escalationTiming`, `signalVerification` summing to `100` |

---

## 3. Contributor Authoring & Source Review Workflow

1. **Create a Scenario Module:** Copy a level file in `src/data/supplyChainResilienceScenarios/` and assign a unique `id`, `slug`, `level`, `domain`, and `schemaVersion: '1.0.0'`.
2. **Register in Catalog:** Add the new scenario to `SUPPLY_CHAIN_SCENARIOS` in `src/data/supplyChainResilienceScenarios/index.js`.
3. **Source & Safety Review Checklist:**
   - Verify `synthetic: true` and fictional zone/authority names; never collect Aadhaar, ABHA, bank/UPI details, passwords, or OTPs.
   - Ensure medicine/health levels strictly model **supply-chain logistics & cold-chain buffers**—never include clinical recommendations, diagnoses, or drug dosages.
   - Provide `jurisdiction`, `effectiveDate`, `lastVerifiedOn`, and `sourceVersion` on all `ruleSources`; mark unofficial claims `verified: false` with `unverifiedReason`, and verify currency against the 180-day `STALE_SOURCE_DAYS` threshold.
   - Include `plain*` equivalents (`plainTitle`, `plainSummary`, `plainHeadline`, `plainReasoning`, `plainLabel`) for plain-language & localisation readiness.
4. **Accessibility Review:** Maintain a single `<h1>`, keyboard-navigable stage tabs (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `aria-live="polite"` announcements, `>=44px` touch targets, `:focus-visible` outlines, and `useReducedMotion()` / `prefers-reduced-motion` support.
5. **Verify Before Opening a PR:** Run the test, lint, security, contract, and build checks below.

---

## 4. Verification Commands

```bash
npx vitest run \
  src/data/supplyChainResilienceScenarios.test.js \
  src/services/supplyChainResilienceService.test.js \
  src/services/supplyChainResilienceStorage.test.js \
  src/pages/SupplyChainResilienceGamePage.test.jsx \
  src/learn/LearnRoutes.test.jsx \
  src/components/Navbar.test.jsx \
  src/services/sensitiveStorageGuardService.test.js

npx eslint \
  src/learn/routes/supply-chain-resilience-game.js \
  src/data/supplyChainResilienceScenarios \
  src/data/supplyChainResilienceScenarios.test.js \
  src/services/supplyChainResilienceService.js \
  src/services/supplyChainResilienceService.test.js \
  src/services/supplyChainResilienceStorage.js \
  src/services/supplyChainResilienceStorage.test.js \
  src/services/sensitiveStorageGuardService.js \
  src/components/supplyChainResilience \
  src/components/Navbar.jsx \
  src/pages/SupplyChainResilienceGamePage.jsx \
  src/pages/SupplyChainResilienceGamePage.test.jsx

npm run lint:security
npm run contracts:check
npm run build
```
