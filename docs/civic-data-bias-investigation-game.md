# Civic Data Bias Investigation Game: Find Who Is Underrepresented (#3578)

## Overview

The **Civic Data Bias Investigation Game** is an untimed, non-competitive data-literacy experience mounted under `/learn/bias-investigation` and `/learn/bias-investigation/:slug`. Players inspect synthetic municipal service usage datasets, quantify subgroup underrepresentation, diagnose **sampling**, **coverage**, and **proxy** bias, test competing explanations, and document analytical limitations.

- **Synthetic data only:** All wards, household counts, service registers, and agency memos are fictional. The game never asks for Aadhaar, PAN, passwords, OTPs, bank details, or personal documents.
- **Educational non-determination:** Game scores measure data-literacy reasoning practice only. Never treat scores or exercises as a legal determination, scheme eligibility decision, or risk assessment.

---

## Architecture

### Route & Navigation Integration
- **Route registry:** `src/learn/routes/bias-investigation.js` — automatically loaded by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')` without modifying `src/App.jsx`.
- **Navigation:** `src/components/Navbar.jsx` links to `/learn/bias-investigation` with active-route matching and localisation key `nav.biasInvestigation` in `src/locales/en.json`.

### Modules
| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Engine | `src/services/civicBiasInvestigationService.js` | Deterministic subgroup disparity math (`computeSubgroupDisparities`), stage branching, alternative hypothesis evaluation, limitation checklist scoring, tiered hints, source staleness checks, note sanitization, schema validation, and save-state migration. |
| Storage | `src/services/civicBiasStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_bias_investigation_v1` in `src/services/sensitiveStorageGuardService.js`. |
| Scenarios | `src/data/civicBiasScenarios/*.js` | Reusable data-driven synthetic levels (`digital-kiosk-ration-feedback.js`, `mobile-clinic-ward-coverage.js`, `utility-arrears-priority-proxy.js`) exported from `index.js`. |
| UI Components | `src/components/biasGame/` | `DatasetExplorer.jsx`, `BiasBranchingStage.jsx`, `BiasInvestigationDebrief.jsx`, `SourceProvenancePanel.jsx`. |
| Page & Styles | `src/pages/CivicDataBiasGamePage.jsx`, `CivicDataBiasGamePage.css` | Index + scenario views, loading/empty/offline/error/unavailable states, plain-language toggle, reduced-motion, focus management, and mobile-responsive tables. |

---

## Data Models & Schemas

### Scenario Schema (`schemaVersion: "1.0.0"`)
- `slug`, `schemaVersion`, `dataVersion`
- `level` (`'foundational' | 'intermediate' | 'advanced'`), `levelNumber`
- `primaryBiasType` (`'sampling' | 'coverage' | 'proxy'`)
- `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`
- `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`
- `summary`, `plainLanguageSummary`, `problemStatement`
- `datasets[]`: Synthetic service tables with `id`, `collectionChannel`, `sampleSize`, `populationDenominator`, `provenanceStatus` (`'synthetic_primary' | 'synthetic_comparison' | 'synthetic_context'`), and `rows[]` (`observedSharePct`, `populationSharePct`, `serviceUsageCount`, `denominatorCount`, `accessChannelNote`).
- `stages[]`: Ordered stages (`subgroup_audit`, `bias_diagnosis`, optional `remedial_check`, `alternative_explanation`, `limitations_documentation`) with deterministic `options[].nextStageId` branching, `hints[]`, optional `alternativeHypotheses[]`, and optional `limitationChecklist[]`.
- `debrief`: `{ summary, plainLanguageSummary, whoIsUnderrepresented[], plainLanguageWhoIsUnderrepresented[], biasMechanismExplanation, plainLanguageBiasMechanismExplanation, safePolicyTakeaways[] }`.
- `officialReferences[]`: `{ id, title, sourceVersion, jurisdiction, effectiveDate, checkedOn, verificationStatus: 'verified' | 'stale' | 'unverified', url, note, plainLanguageNote }`.

---

## Consent-Gated Storage & Privacy Safeguards
- **Opt-in only:** Nothing is written to `localStorage` until the player clicks **Enable Progress Saving** / **Save Progress (Consent)**.
- **Reset & purge:** Players can restart/reset individual scenarios or withdraw consent and delete all saved data at any time.
- **LeakGuard & note sanitization:** Every write passes through `safeStorageWrite` (`civicbridge_bias_investigation_v1` in `sensitiveStorageGuardService.js`). `sanitizeAnalystNote` strips HTML angle brackets and clears notes matching Aadhaar, PAN, JWT, or credential patterns.

---

## Content Review & Source Staleness Policy
1. Every scenario must state its **jurisdiction** (explicitly fictional/synthetic), **sourceVersion**, and **effectiveDate**.
2. `verified` external references must use `https://` on official `.gov.in` / `.nic.in` / `india.gov.in` / `rbi.org.in` domains.
3. References older than `STALE_REFERENCE_DAYS` (`180` days) or flagged `stale` / `unverified` automatically render warning badges and alert banners via `SourceProvenancePanel`.
4. `validateScenario` rejects any legal/eligibility over-claims or sensitive credential input prompts.

---

## Adding New Levels (Contributor Guide)
1. Add a new scenario file under `src/data/civicBiasScenarios/<your-slug>.js` following an existing level such as `digital-kiosk-ration-feedback.js`.
2. Register the new scenario in `src/data/civicBiasScenarios/index.js`.
3. Provide complete `plainLanguage*` fields for every title, summary, dataset, row label, stage prompt, option, hint, hypothesis, and limitation item.
4. Run validation, unit, integration, accessibility, and security checks:
   ```bash
   npx vitest run src/data/civicBiasScenarios.test.js src/services/civicBiasInvestigationService.test.js src/services/civicBiasStorage.test.js src/pages/CivicDataBiasGamePage.test.jsx
   npm run lint
   npm run lint:security
   ```
