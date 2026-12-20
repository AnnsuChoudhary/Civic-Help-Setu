# Municipal Contract Monitor: Detect Delays and Scope Changes (`#3547`)

An untimed, schema-driven educational simulation comparing synthetic municipal project estimates, milestones, change orders, site reports, and payment releases. Players flag anomalies and compile a neutral, evidence-backed follow-up brief grounded in dated official procurement references.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/municipal-contract-monitor`, `/contract-monitor`, and `/contract-anomaly-simulator` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Municipal Contract Monitor`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/MunicipalContractMonitorPage.jsx`](../src/pages/MunicipalContractMonitorPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/MunicipalContractMonitorPage.css`](../src/pages/MunicipalContractMonitorPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Simulator UI | [`src/components/contractMonitor/MunicipalContractMonitor.jsx`](../src/components/contractMonitor/MunicipalContractMonitor.jsx) | Entry briefing, scenario/mode controls, consent persistence, 5-dimension parity dashboard, multi-stage branching, hints, reasoning & evidence feedback, debrief & neutral follow-up brief |
| Contract Dossier UI | [`src/components/contractMonitor/ContractComparisonLedger.jsx`](../src/components/contractMonitor/ContractComparisonLedger.jsx) | Accessible tabbed ledger comparing Estimates (BOQ), Milestones, Change Orders, Site Reports, Payment Releases, and interactive Anomaly Flagging |
| Badges & Edge States | [`src/components/contractMonitor/ContractMonitorBadges.jsx`](../src/components/contractMonitor/ContractMonitorBadges.jsx) | Synthetic & non-inference banners, modeling assumptions table, source provenance cards, loading/empty/offline/error/unavailable states |
| Simulation Engine | [`src/services/municipalContractEngine.js`](../src/services/municipalContractEngine.js) | Deterministic 5-dimension scoring, parity snapshot, stage restart, hint tracking, anomaly flagging, provenance audit, neutral follow-up brief synthesis |
| Consent Storage | [`src/services/municipalContractStorage.js`](../src/services/municipalContractStorage.js) | Explicit-consent persistence scoped to guest or signed-in `getCurrentActor()?.id`, schema/data-version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/municipalContractSchema.js`](../src/data/municipalContractSchema.js) | Validators, contract ledger checks, PII pattern detection, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/municipalContractScenarios.js`](../src/data/municipalContractScenarios.js) | Synthetic municipal contract dossiers, modeling assumptions, 4 multi-stage levels (8 decisions), dated official, stale & unverified sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.municipalContractMonitor` and `contractMonitor.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/municipalContractSchema.js`)

### 2.1 Pack & Assumptions
- `CONTRACT_MONITOR_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `nonForecastNotice`, non-empty `sources`, non-empty `assumptions`, non-empty `scenarios` (with at least one `availability: 'available'` scenario), and non-empty `levels`.
- Every assumption (`validateAssumptionRecord`) must set `isForecast: false` and document `id`, `parameter`, `assumedValue`, `unit`, and `rationale` so thresholds are presented as educational review triggers rather than legal determinations.

### 2.2 Scenario Config & Contract Ledger (`validateScenarioConfig`, `validateContractLedger`)
- Requires `synthetic: true` and `availability` (`"available" | "unavailable"`).
- `"available"` scenarios specify `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `contractCode`, `contractorAlias` (fictional), `sanctionedBudgetLabel`, `baselineMetrics` (0–100 across `estimateAlignment`, `milestoneAccuracy`, `scopeDiscipline`, `paymentIntegrity`, `evidenceNeutrality`), `verifiedSourceIds[]`, and a full `contractLedger` containing:
  - `estimates[]`: `{ id, item, sanctionedInr, billedOrQuotedInr, variancePct, status }`
  - `milestones[]`: `{ id, title, plannedDate, actualOrProjected, delayDays, status }`
  - `changeOrders[]`: `{ id, description, costDeltaInr, timeDeltaDays, approvalStatus }`
  - `siteReports[]`: `{ id, reportDate, inspectorRole, finding, verificationState }`
  - `paymentReleases[]`: `{ id, billLabel, milestoneRef, amountInr, releaseDate, auditNote }`
  - `anomalySignals[]`: `{ id, category, artifactRef, title, summary }`
- `"unavailable"` scenarios require `unavailableReason` and render an explicit unavailable-content notice instead of fabricating missing records.

### 2.3 Levels, Nodes, Options & Hints
- **Level (`validateLevel`)**: `id`, positive `order`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]`. Validation ensures every level reaches a terminal state from `entryNodeId`.
- **Decision Node**: `prompt`, optional `hints[]` (zero-penalty in both modes), and `options[]` (`>= 2` options with **exactly 1** `isPreferred: true`).
- **Option (`validateOption`)**: `id`, `label`, `reasoning`, `preferredEvidence`, `isPreferred`, `scoreDelta`, `outcomeKind` (`strong_evidence | needs_verification | unverified_premise`), `dimensionDeltas`, and `nextNodeId`.

### 2.4 Persisted Progress & Privacy Guard (`validatePersistedProgress`)
- `findSensitivePersonalData` recursively rejects Aadhaar numbers, PANs, IFSC codes, UPI IDs, passwords, OTPs, and sensitive keys across packs and saved state.
- `validatePersistedProgress` verifies `schemaVersion`, `dataVersion`, `flaggedAnomalyIds[]`, bounded `metrics`, and structural integrity; version mismatches clear incompatible snapshots safely.

---

## 3. Content Authoring Workflow (Adding New Levels or Scenarios)

1. **Author Synthetic Data Only**: Create fictional municipal contracts in `src/data/municipalContractScenarios.js` with `synthetic: true` and fictional contractor aliases. Never embed real personal data, Aadhaar, bank details, or private grievance files.
2. **Provide Standard + Plain Text Blocks**: Supply `{ standard, plain, i18nKey? }` objects for prompts, objectives, labels, reasoning, and `preferredEvidence`. Add any new localisation keys to `src/locales/en.json`.
3. **Add a New Level**:
   - Assign a unique `id`, sequential `order`, and valid `domain` (`estimates_baseline`, `milestones_site_reports`, `change_orders_payments`, `evidence_followup`).
   - Define `entryNodeId`, decision nodes (each with `>= 2` options and `1` preferred option), and a terminal node (`isTerminal: true`).
4. **Update `MUNICIPAL_CONTRACT_DATA_VERSION`**: Bump `MUNICIPAL_CONTRACT_DATA_VERSION` whenever scenarios or stage scoring change so incompatible saved sessions do not resume into mismatched nodes.
5. **Run Validation & Tests**:
   ```bash
   npx vitest run tests/municipal-contract-unit.test.js tests/municipal-contract-integration.test.jsx
   ```

---

## 4. Source-Review Process & Freshness Policy

- Every source in `pack.sources` must declare `authority`, `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `sourceType` (`verified_official | unverified_community`), and `verificationStatus` (`verified | unverified`).
- Official sources require a `url` and `lastVerifiedAt`.
- `evaluateSourceProvenance(source, referenceDate, 180)` flags sources as:
  - `VERIFIED`: Official, verified, and reviewed within `staleAfterDays` (default 180 days).
  - `STALE`: Previously verified official source whose `lastVerifiedAt` exceeds `staleAfterDays`.
  - `UNVERIFIED`: Community/informal claims or entries missing official verification; visually flagged and excluded from official citations in the generated follow-up brief.
- **Educational & Neutrality Guarantee**: Gameplay scores and follow-up briefs are educational only, use neutral record-verification phrasing (`nonDefamatory: true`), and never infer legal eligibility, guilt, credibility, or entitlement.
