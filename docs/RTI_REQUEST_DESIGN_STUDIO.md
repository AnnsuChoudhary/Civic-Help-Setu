# RTI Request Design Studio (`#3550`)

An untimed, schema-driven civic learning puzzle that teaches citizens how to frame **narrow, record-seeking Right to Information (RTI) requests**, identify the **likely record custodian (PIO)**, protect personal privacy through **Section 10 severability**, inspect bulky files under **Section 2(j)**, and avoid asking authorities to invent explanations or opinions.

---

## 1. Routes, Components & Architecture

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/rti-request-design-studio`, `/rti-design-studio`, and `/rti-studio` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Adds Explore drawer entry (`nav.rtiDesignStudio`) and active route matching |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | Provides `nav.rtiDesignStudio` and `rtiStudio.*` standard & plain-language strings |
| Page Wrapper | [`src/pages/RtiRequestDesignStudioPage.jsx`](../src/pages/RtiRequestDesignStudioPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, and `useReducedMotion` |
| Styling | [`src/pages/RtiRequestDesignStudioPage.css`](../src/pages/RtiRequestDesignStudioPage.css) | Responsive mobile/desktop grid, Civic Help Setu tokens, `:focus-visible` outlines, and `prefers-reduced-motion` |
| Studio Workspace | [`src/components/rtiStudio/RtiRequestDesignStudio.jsx`](../src/components/rtiStudio/RtiRequestDesignStudio.jsx) | Level stepper, untimed learning bar, progressive hints, branching options, evidence feedback, and non-competitive summary |
| Live Draft & Clues | [`src/components/rtiStudio/RtiDraftPreview.jsx`](../src/components/rtiStudio/RtiDraftPreview.jsx) | Live synthetic RTI draft preview, deterministic readiness checks, and interactive Department File-Room Clues |
| Safety & State UI | [`src/components/rtiStudio/RtiStudioBadges.jsx`](../src/components/rtiStudio/RtiStudioBadges.jsx) | `StudioStateNotice` (`loading`, `empty`, `offline`, `error`, `unavailable`), `SyntheticPracticeBanner`, `NonInferenceNotice`, `ConsentPrivacyBar`, `ProvenanceBanner` |
| Deterministic Engine | [`src/services/rtiStudioEngine.js`](../src/services/rtiStudioEngine.js) | Pure branching state transitions, draft patch merging, hint/clue tracking, provenance evaluation, and learning summary |
| Consent Persistence | [`src/services/rtiStudioStorage.js`](../src/services/rtiStudioStorage.js) | Explicit-consent `localStorage` persistence, schema/data version checks, PII rejection, `resetProgressOnly`, and `deleteAllStudioData` |
| Reusable Schemas | [`src/data/rtiStudioSchema.js`](../src/data/rtiStudioSchema.js) | Version `1.0.0` validators for packs, levels, nodes, options, hints, sources, PII checks, and persisted progress |
| Scenario Pack | [`src/data/rtiStudioScenarios.js`](../src/data/rtiStudioScenarios.js) | 4-level synthetic RTI pack (`dataVersion: "2026.12.19-r1"`) + verified official, stale (`>180d`), and unverified provenance records |

---

## 2. Reusable Schemas (`schemaVersion: "1.0.0"`)

### 2.1 Scenario Pack (`validateScenarioPack`)
- `schemaVersion`: Must match `SUPPORTED_RTI_SCHEMA_VERSIONS` (`["1.0.0"]`).
- `id`: Lowercase slug identifier.
- `dataVersion` & `reviewedAt`: Dataset release tag (e.g., `2026.12.19-r1`) and ISO review date (`YYYY-MM-DD`).
- `isSynthetic`: Must be `true`; `syntheticNotice` clearly labels all departments, wards, registers, and work orders as fictional practice data.
- `practiceMode`: Always `"untimed"` (no countdown clocks or competitive leaderboards).
- `nonInferenceNotice`: Explicitly states that practice scores never infer real RTI approval, citizen eligibility, credibility, or legal outcomes.
- `sources`: Map of legal/guidance source records keyed by lowercase slug ID.
- `scoringRubric`: Defines `maxScorePerDecision` and non-competitive learning `bands`.
- `levels`: Ordered array covering `record_framing`, `scope_narrowing`, `custodian_routing`, and `severability_and_inspection`.

### 2.2 Localised & Plain-Language Text Blocks
Every text property (`title`, `summary`, `prompt`, `rawCitizenQuery`, `label`, `reasoning`, `evidence`, `text`) supports either a plain string or:
```js
{
  standard: 'Standard descriptive copy.',
  plain: 'Short plain-language copy.',
  i18nKey: 'optional.locale.key'
}
```
`resolveTextVariant(value, { plainLanguage, t })` resolves the `i18nKey` (with `_plain` suffix in Plain Language mode) via `LanguageContext.t`, falling back cleanly to `plain` or `standard`.

### 2.3 Branching Graph & Draft Patch Integrity
- Every level declares `startNodeId`, `maxScore`, `initialDraft`, and a keyed `nodes` map.
- Every option in `node.options` specifies `outcomeType`, integer `scoreDelta`, `reasoning`, `evidence`, `sourceIds`, optional `draftPatch`, and either `nextNodeId` or `completesLevel: true`.
- `validateLevel` verifies that `startNodeId` exists, no option loops to its own `node.id`, and every `nextNodeId` targets a valid node in `level.nodes`.
- `validateScenarioPack` verifies every `sourceId` exists in `pack.sources` and scans the entire pack with `findSensitivePersonalData` to reject Aadhaar-like numbers, PAN, IFSC, OTPs, or passwords.

---

## 3. Source Review & Staleness Policy

`classifySourceRecord(source, referenceDate)` categorises every provenance record into:
1. **Verified Official** (`isUnverified: false` and `reviewedAt` within `180` days of `referenceDate`): displays jurisdiction, effective date, last reviewed date, and external official link (paused automatically when offline).
2. **Stale (>180 days)** (`reviewedAt` older than `180` days): automatically moved into the **Stale or Unverified References (Flagged)** section with a visible callout banner.
3. **Unverified Material** (`isUnverified: true`): explicitly flagged as unverified commentary/guidance so contributors and learners never mistake unreviewed advice for official law.

---

## 4. Authoring Workflow: How Contributors Add New Levels

1. **Keep Scenarios Fictional**: Invent clearly fictional civic departments, shop codes, and work orders. Never request or embed real Aadhaar, PAN, bank account, IFSC, OTP, or password values.
2. **Author Verified Sources First**: Add any statutory sections or circulars to `sources` in `src/data/rtiStudioScenarios.js` with accurate `jurisdiction`, `effectiveDate`, `reviewedAt`, `url` (`https://...`), and `isUnverified` flag.
3. **Add the Level Object**: Append a new level to `RTI_STUDIO_SCENARIO_PACK.levels` using an allowed `skillTag` (`record_framing`, `scope_narrowing`, `custodian_routing`, `severability_and_inspection`), `initialDraft`, and branching `nodes` (with at least 2 options and 1 hint per node, plus `clues` for the file-room inspector).
4. **Provide Plain-Language & i18n Copy**: Supply `{ standard, plain }` text blocks and optional keys in `src/locales/en.json`.
5. **Bump `dataVersion`**: Increment `dataVersion` (e.g., `2026.12.20-r1`) whenever level structure or node IDs change so stale persisted sessions are invalidated safely on resume.
6. **Verify with Tests**: Run `npx vitest run tests/rti-design-studio-unit.test.js tests/rti-design-studio-integration.test.jsx` to verify schema validity, graph reachability, PII absence, deterministic scoring, and accessibility checks.
