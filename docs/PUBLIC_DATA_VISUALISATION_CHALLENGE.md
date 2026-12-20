# Public Data Visualisation Challenge (`#3549`)

An untimed, schema-driven interactive learning experience where players choose chart types, axis scales, population denominators, subgroup disaggregations, and missing-data caveats for synthetic civic datasets—detecting misleading axes and aggregation bias while scoring both **interpretability** and **statistical honesty**.

---

## 1. Routes, Components & Architecture

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/public-data-viz-challenge`, `/data-visualisation-challenge`, and `/data-viz-challenge` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Adds Explore drawer entry (`nav.dataVizChallenge`) with `BarChart2` icon and active route matching |
| Page Wrapper | [`src/pages/PublicDataVizChallengePage.jsx`](../src/pages/PublicDataVizChallengePage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, and `useReducedMotion` |
| Styling | [`src/pages/PublicDataVizChallengePage.css`](../src/pages/PublicDataVizChallengePage.css) | Responsive mobile/desktop layout, Civic Help Setu design tokens, visible focus outlines, and `prefers-reduced-motion` |
| Challenge Workspace | [`src/components/dataVizChallenge/PublicDataVizChallenge.jsx`](../src/components/dataVizChallenge/PublicDataVizChallenge.jsx) | Level stepper, untimed learning bar, dual score readout, detection cues, progressive hints, branching choices, reasoning feedback, and non-competitive summary |
| Chart & Audit View | [`src/components/dataVizChallenge/VizChartPreview.jsx`](../src/components/dataVizChallenge/VizChartPreview.jsx) | Live SVG chart renderer (`bar`, `dot`, `grouped_bar`, `pie`, `line`, `dual_axis`), active caveats, accessible data table fallback, and automated statistical honesty audit |
| Safety & State UI | [`src/components/dataVizChallenge/DataVizBadges.jsx`](../src/components/dataVizChallenge/DataVizBadges.jsx) | `ChallengeStateNotice` (`loading`, `empty`, `offline`, `error`, `unavailable`), `SyntheticPracticeBanner`, `NonInferenceNotice`, `ConsentPrivacyBar`, `ProvenanceBanner` |
| Deterministic Engine | [`src/services/dataVizChallengeEngine.js`](../src/services/dataVizChallengeEngine.js) | `applyVizPatch`, `runAutomatedHonestyAudit`, `computeLevelMaxScores`, branching transitions, hint/detection tracking, provenance staleness checks, and summary |
| Consent Persistence | [`src/services/dataVizChallengeStorage.js`](../src/services/dataVizChallengeStorage.js) | Explicit-consent `localStorage` persistence, schema/data version checks, PII rejection, `resetProgressOnly`, and `deleteAllChallengeData` |
| Reusable Schemas | [`src/data/dataVizChallengeSchema.js`](../src/data/dataVizChallengeSchema.js) | Version `1.0.0` validators for packs, levels, datasets, `vizSpec`, detection cues, options, hints, sources, and persisted progress |
| Scenario Pack | [`src/data/dataVizChallengeScenarios.js`](../src/data/dataVizChallengeScenarios.js) | 4-level synthetic civic datasets (`dataVersion: "2026.12.19-r1"`) + verified/stale/unverified provenance records |

---

## 2. Reusable Schemas (`schemaVersion: "1.0.0"`)

### 2.1 Scenario Pack (`validateScenarioPack`)
- `schemaVersion`: Must be in `SUPPORTED_SCHEMA_VERSIONS` (`["1.0.0"]`).
- `id`: Lowercase slug identifier.
- `dataVersion` & `reviewedAt`: Dataset release tag (e.g. `2026.12.19-r1`) and ISO review date (`YYYY-MM-DD`).
- `isSynthetic`: Must be `true`; `syntheticNotice` clearly labels all wards, clinics, counts, and sensor series as fictional practice data.
- `practiceMode`: Must be `"untimed"` (no timers or leaderboards).
- `nonInferenceNotice`: States that scores measure educational visual-literacy choices only and never infer scheme eligibility, credibility, legal outcomes, or risk.
- `sources`: Map of provenance records keyed by lowercase slug ID.
- `scoringRubric`: Defines `maxInterpretabilityPerDecision`, `maxHonestyPerDecision`, and non-competitive learning `bands`.
- `levels`: Ordered array covering `chart_and_scale`, `denominator_normalisation`, `aggregation_bias`, and `caveats_and_uncertainty`.

### 2.2 Localized & Plain-Language Text Blocks
Every text block supports either a plain string or:
```js
{
  standard: 'Standard statistical explanation.',
  plain: 'Short plain-language explanation.',
  i18nKey: 'optional.locale.key'
}
```
`resolveTextVariant(block, isPlainLanguage, t)` uses `LanguageContext` keys when present and switches to `plain` when Plain Language Mode is active.

### 2.3 Dataset, Chart Spec, Node & Option Schemas
- **Dataset (`validateDataset`)**: `datasetId`, `title`, `jurisdiction`, `effectiveDate`, `isSynthetic: true`, `columns[]`, and `rows[]`.
- **VizSpec (`validateVizSpec`)**: `chartType` (`bar | grouped_bar | dot | line | pie | dual_axis`), `scaleMode` (`zero_baseline | truncated_axis | dual_axis_unaligned`), `yAxisMin`, `yAxisMax`, `denominatorMode`, `aggregationMode`, `caveats[]`, and `misleadingFlags[]`.
- **Option (`validateOption`)**: `id`, `label`, `interpretabilityPoints`, `honestyPoints`, `points` (validated to equal `interpretabilityPoints + honestyPoints`), `outcomeKind` (`honest_story | partial_clarity | misleading_visual | remediated`), `nextNodeId`, optional `appliedVizPatch`, `reasoning`, `readerImpact`, and non-empty `evidenceSourceIds[]`.
- **Level (`validateLevel`)**: Validates `entryNodeId`, node graph integrity, and BFS reachability of at least one terminal node.

---

## 3. Authoring Workflow & How Contributors Add Levels

1. **Create Synthetic Civic Datasets Only**: Never include real citizen records, Aadhaar numbers, PANs, bank details, OTPs, or passwords. `findSensitivePersonalData` automatically rejects sensitive patterns in scenario packs and persisted progress.
2. **Register Provenance Sources**: Add or reuse entries in `sources` with `authority`, `jurisdiction`, `effectiveDate`, `reviewedAt`, `verificationStatus` (`verified_official` | `stale_official` | `unverified_community`), and `https://` URL.
3. **Define Chart Specs & Misleading Flags**: Add a `dataset`, `initialVizSpec`, optional `detectionChecks` (for spotting misleading cues), `hints`, and branching `options` with `appliedVizPatch`, `interpretabilityPoints`, `honestyPoints`, `reasoning`, `readerImpact`, and `evidenceSourceIds`.
4. **Update `dataVersion` on Structural Edits**: Bump `dataVersion` (or `schemaVersion` for breaking schema changes) so incompatible browser saves reset safely instead of crashing on resume.
5. **Verify Before Opening a PR**:
   - `npm test -- tests/data-viz-challenge-unit.test.js tests/data-viz-challenge-integration.test.jsx`
   - `npm run lint` and `npm run lint:security`
   - `npm run build`

---

## 4. Source Review & Staleness Policy

`evaluateSourceProvenance(sources, referenceDate, 180)` separates sources into:
- **Verified Official Data Standards & Laws**: `verificationStatus === 'verified_official'` reviewed within 180 days.
- **Stale or Unverified References (Flagged)**: Sources older than 180 days (`stale_official`) or informal/community posts (`unverified_community`), visibly flagged in both `ProvenanceBanner` and individual decision evidence citations.

---

## 5. Privacy, Consent & Non-Inference Guardrails

- **Explicit Consent Required**: Nothing is written to `localStorage` until the user checks the consent checkbox (`civic_data_viz_challenge_consent_v1`).
- **Separate Controls**: **Reset Progress** resets the session to Level 1 while preserving consent; **Delete Saved Data** removes both progress and consent keys.
- **Non-Inference**: Practice scores evaluate visual-storytelling decisions only and never infer benefit eligibility, official credibility, compliance, or risk.
