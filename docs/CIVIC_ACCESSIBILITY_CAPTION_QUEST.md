# Civic Accessibility Caption Quest (`#3551`)

An untimed, schema-driven editing game for repairing missing accessibility information in synthetic public notices—covering **meaningful headings**, **reading order**, **alt text**, **captions and transcripts**, **plain language**, and **multilingual equivalents**, combining **deterministic automated checks** with **human review**.

---

## 1. Routes, Components & Architecture

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/accessibility-caption-quest`, `/notice-accessibility-quest`, and `/caption-quest` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Adds Explore drawer entry (`nav.captionQuest`) and active route matching |
| Page Wrapper | [`src/pages/CivicCaptionQuestPage.jsx`](../src/pages/CivicCaptionQuestPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, and `useReducedMotion` |
| Styling | [`src/pages/CivicCaptionQuestPage.css`](../src/pages/CivicCaptionQuestPage.css) | Responsive mobile/desktop layout, Civic Help Setu design tokens, visible focus rings, and `prefers-reduced-motion` |
| Quest Workspace | [`src/components/captionQuest/CivicCaptionQuest.jsx`](../src/components/captionQuest/CivicCaptionQuest.jsx) | Level stepper, untimed learning bar, progressive hints, branching repairs, evidence feedback, and non-competitive summary |
| Notice & Audit View | [`src/components/captionQuest/NoticeRepairPreview.jsx`](../src/components/captionQuest/NoticeRepairPreview.jsx) | Live synthetic notice draft preview, multilingual equivalent switcher (`en`, `hi`, `bn`, `ta`), automated check results, and human review checklist |
| Safety & State UI | [`src/components/captionQuest/CaptionQuestBadges.jsx`](../src/components/captionQuest/CaptionQuestBadges.jsx) | `QuestStateNotice` (`loading`, `empty`, `offline`, `error`, `unavailable`), `SyntheticPracticeBanner`, `NonInferenceNotice`, `ConsentPrivacyBar`, `ProvenanceBanner` |
| Deterministic Engine | [`src/services/captionQuestEngine.js`](../src/services/captionQuestEngine.js) | `runAutomatedNoticeChecks`, `applyNoticePatch`, branching state transitions, hint/human-review tracking, provenance staleness checks, and summary |
| Consent Persistence | [`src/services/captionQuestStorage.js`](../src/services/captionQuestStorage.js) | Explicit-consent `localStorage` persistence, schema/data version checks, PII rejection, `resetProgressOnly`, and `deleteAllQuestData` |
| Reusable Schemas | [`src/data/captionQuestSchema.js`](../src/data/captionQuestSchema.js) | Version `1.0.0` validators for packs, levels, nodes, notice artifacts, automated rules, options, hints, sources, and persisted progress |
| Scenario Pack | [`src/data/captionQuestScenarios.js`](../src/data/captionQuestScenarios.js) | 4-level synthetic public notice pack (`dataVersion: "2026.12.19-r1"`) + verified/stale/unverified provenance records |

---

## 2. Reusable Schemas (`schemaVersion: "1.0.0"`)

### 2.1 Scenario Pack (`validateScenarioPack`)
- `schemaVersion`: Must be in `SUPPORTED_SCHEMA_VERSIONS` (`["1.0.0"]`).
- `id`: Lowercase slug identifier.
- `dataVersion` & `reviewedAt`: Dataset release tag (e.g. `2026.12.19-r1`) and ISO review date (`YYYY-MM-DD`).
- `isSynthetic`: Must be `true`; `syntheticNotice` labels all notices, ward numbers, schedules, and helpline examples as fictional practice cases.
- `practiceMode`: Always `"untimed"` (no countdown clocks or leaderboard pressure).
- `nonInferenceNotice`: States that game scores never infer legal accessibility compliance, official notice validity, citizen eligibility, credibility, or risk.
- `sources`: Map of source records keyed by lowercase slug ID.
- `scoringRubric`: Defines `maxScorePerDecision` and non-competitive learning `bands`.
- `levels`: Ordered array covering `headings`, `reading_order`, `alt_text`, `captions`, `plain_language`, and `multilingual`.

### 2.2 Localized & Plain-Language Text Blocks
Every text property (`title`, `summary`, `prompt`, `label`, `reasoning`, `text`) supports either a string or:
```js
{
  standard: 'Standard descriptive copy.',
  plain: 'Short plain-language copy.',
  i18nKey: 'optional.locale.key'
}
```
`resolveTextVariant(block, isPlainLanguage, t)` uses `LanguageContext` keys when available and falls back to `plain` when Plain Language Mode is active.

### 2.3 Level, Node, Automated Rule, Human Check, Option & Hint Schemas
- **Level (`validateLevel`)**: `id`, `order`, `skillFocus[]` (`NOTICE_SKILL_DOMAINS`), `title`, `summary`, `entryNodeId`, and `nodes[]`. Validation ensures at least one terminal node is reachable from `entryNodeId`.
- **Node (`validateNode`)**:
  - Terminal nodes require `isTerminal: true` and `summary`.
  - Decision nodes require `prompt`, optional `noticeArtifact` (with `noticeId`, `title`, `jurisdiction`, `effectiveDate`, `blocks[]`, and `multilingualEquivalents`), optional `automatedRules[]`, optional `humanReviewChecks[]`, optional `hints[]`, and at least 2 `options[]`.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`best_practice | partial_fix | needs_human_review | barrier_remains`), `nextNodeId`, optional `appliedPatch`, `reasoning`, and non-empty `evidenceSourceIds[]`.

---

## 3. Automated Checks + Human Review Workflow

1. **Automated Checks (`runAutomatedNoticeChecks`)**: Deterministically inspect the live `noticeArtifact` for structural defects—skipped headings (`H1 → H4`), bold pseudo-headings, DOM reading-order mismatches, raw image filenames (`.png`), missing complex-map descriptions, missing speaker labels/transcripts, undefined acronyms, and missing language strings or metadata.
2. **Human Review (`humanReviewChecks`)**: Highlights what automated linters cannot verify—whether alt text names the actual step-free ramp landmark, whether ASR captions preserved exact emergency numerals (`112`, `1070`), whether decorative seals hold official metadata, and whether Hindi/Bengali/Tamil translations preserve deadlines and optionality instead of reversing meaning.

---

## 4. Authoring Workflow & How Contributors Add Levels

1. **Author Synthetic Drafts Only**: Never use real citizen documents, Aadhaar numbers, bank accounts, OTPs, or passwords. `findSensitivePersonalData` rejects sensitive patterns in packs and persisted progress.
2. **Attach Source Provenance**: Add or reuse entries in `sources` with `authority`, `jurisdiction`, `effectiveDate`, `reviewedAt`, `verificationStatus` (`verified_official` | `stale_official` | `unverified_community`), and `url`.
3. **Define Repair Patches & Rules**: Add `noticeArtifact` blocks, `automatedRules`, `humanReviewChecks`, `hints`, and branching `options` referencing valid `evidenceSourceIds`.
4. **Update `dataVersion` When Changing Structure**: Bump `dataVersion` (or `schemaVersion` for breaking schema changes) so incompatible browser saves are cleanly reset rather than crashing on resume.
5. **Validate Before Merging**:
   - Run `npm test -- tests/caption-quest-unit.test.js tests/caption-quest-integration.test.jsx`
   - Run `npm run lint` and `npm run build`

---

## 5. Source Review & Staleness Policy

`evaluateSourceProvenance(sources, referenceDate, 180)` splits sources into:
- **Verified Official Standards & Statutes**: `verificationStatus === 'verified_official'` reviewed within 180 days.
- **Stale or Unverified References (Flagged)**: Sources older than 180 days (`stale_official`) or crowdsourced/informal tips (`unverified_community`), flagged visibly in `ProvenanceBanner` and decision evidence citations.

---

## 6. Privacy, Consent & Non-Inference Guardrails

- **No Automatic Storage**: Nothing is saved to `localStorage` until the user checks the explicit consent box (`civic_caption_quest_consent_v1`).
- **Separate Controls**: **Reset Progress** restarts the quest while keeping consent; **Delete Saved Data** removes both progress and consent keys.
- **Non-Inference**: Scores measure educational notice-editing choices only and never determine legal compliance, official notice validity, benefit eligibility, or risk.
