# Civic Ethics Dilemma Simulator (#3559)

An interactive, untimed, non-competitive learning module under `/learn/civic-ethics-dilemma-simulator` that helps citizens and civic staff practice balancing **transparency**, **privacy & dignity**, **public interest**, and **harm prevention** using synthetic branching scenarios and redaction/minimisation decisions.

## Routes & Architecture

Registered automatically via `src/learn/routes/civic-ethics-dilemma-simulator.js` (no edits to `src/App.jsx` or `src/components/Navbar.jsx`):

- `/learn/civic-ethics-dilemma-simulator` — Scenario index with search, topic filter, consent-gated persistence controls, and offline/loading/empty/error states.
- `/learn/civic-ethics-dilemma-simulator/:slug` — Branching simulator runner with progressive hints, field-level redaction/minimisation decisions, source provenance panel, and reflective debrief.

### Key Files

| Layer | Path | Purpose |
| --- | --- | --- |
| Route | `src/learn/routes/civic-ethics-dilemma-simulator.js` | Lazy route registration under `/learn/*` |
| Data | `src/data/civicEthicsScenarios/*.js` | Reusable schema metadata and 3 synthetic levels |
| Engine | `src/services/civicEthicsService.js` | Validation, deterministic branching, scoring, hints, staleness checks, migration |
| Storage | `src/services/civicEthicsStorage.js` | Explicit-consent, actor-scoped `localStorage` persistence (`civicbridge_ethics_dilemma_v1`) |
| UI | `src/pages/CivicEthicsDilemmaSimulatorPage.jsx` + `.css` | Responsive, accessible index and runner |
| Components | `src/components/civicEthics/*.jsx` | Provenance, redaction/minimisation, and debrief panels |
| Storage Guard | `src/services/sensitiveStorageGuardService.js` | Allowlist entry for `civicbridge_ethics_dilemma_v1` |

## Scenario Schema (v1)

Every scenario in `src/data/civicEthicsScenarios/` must pass `validateScenario(scenario)`:

- `schemaVersion`: must equal `1` (`ETHICS_SCHEMA_VERSION`).
- `id`, `slug`, `level`, `domain`, `difficulty`, `title`, `summary`, `plainSummary`.
- `synthetic`: must be `true` with `syntheticNotice`. Never request Aadhaar, bank details, passwords, OTPs, or real personal documents.
- `jurisdiction`, `effectiveDate`: displayed in both the index and provenance panel.
- `sources[]`: each item requires `id`, `title`, `authority`, `jurisdiction`, `effectiveDate`, `lastReviewedDate`, `url`, `verificationStatus` (`verified` | `stale` | `unverified`), and `note`.
- `startNodeId`, `nodes[]`:
  - `type: 'branch'`: requires `hints[]` and at least 2 `options[]`, each with `nextNodeId` (another node ID or `'debrief'`), `scores` (`0–3` per principle), `rationale`, `evidence`, and `sourceIds[]`.
  - `type: 'redaction'`: requires `hints[]`, `nextNodeId`, and `fields[]`. Each field evaluates all 4 actions (`publish`, `redact`, `aggregate`, `pseudonymize`) with `scores` and `rationale`.

## Adding a New Level

1. Create `src/data/civicEthicsScenarios/<your-slug>.js` following the v1 schema above with synthetic data only.
2. Import and append it to `ETHICS_SCENARIOS` in `src/data/civicEthicsScenarios/index.js`.
3. Verify every source citation has an accurate `jurisdiction`, `effectiveDate`, `lastReviewedDate`, and `verificationStatus`. Mark unverified drafts explicitly as `unverified`.
4. Run the test suite to validate schema integrity, references, and UI flows.

## Source Review & Data Safety Policy

- Sources with `verificationStatus: 'stale'`, `verificationStatus: 'unverified'`, or `lastReviewedDate` older than 365 days are flagged automatically in the UI.
- Simulator scores are strictly educational and non-competitive; they must never be used to infer eligibility, credibility, legal outcomes, or real-world risk.
- Local progress is stored only after explicit opt-in consent and can be reset per level or purged completely at any time.

## Verification

```bash
npx vitest run src/data/civicEthicsScenarios.test.js src/services/civicEthicsService.test.js src/services/civicEthicsStorage.test.js src/pages/CivicEthicsDilemmaSimulatorPage.test.jsx src/learn/LearnRoutes.test.jsx
npx eslint src/learn/routes/civic-ethics-dilemma-simulator.js src/data/civicEthicsScenarios src/services/civicEthicsService.js src/services/civicEthicsStorage.js src/components/civicEthics src/pages/CivicEthicsDilemmaSimulatorPage.jsx
```
