# Public Works Site Diary Investigator (`#3552`)

A schema-driven, untimed civic evidence-literacy experience where players compare **dated site photos**, **measurement sheets (MB / BOQ)**, **contractor daily updates**, and **citizen observations** to build an accurate chronology and flag verifiable gaps—without making unsupported allegations or collecting any real personal data.

---

## 1. Routes, Components & Architecture

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/site-diary-investigator`, `/public-works-investigator`, and `/site-diary-game` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Adds Explore drawer entry and active-route detection |
| Locales | [`src/locales/en.json`](../src/locales/en.json) | Localization keys under `nav.siteDiaryInvestigator` and `siteDiary.*` |
| Page Wrapper | [`src/pages/SiteDiaryInvestigatorPage.jsx`](../src/pages/SiteDiaryInvestigatorPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, and `useReducedMotion` |
| Stylesheet | [`src/pages/SiteDiaryInvestigatorPage.css`](../src/pages/SiteDiaryInvestigatorPage.css) | Dark/light theme tokens, visible `:focus-visible`, `prefers-reduced-motion`, and mobile `@media (max-width: 768px)` layout |
| Investigator UI | [`src/components/siteDiary/SiteDiaryInvestigator.jsx`](../src/components/siteDiary/SiteDiaryInvestigator.jsx) | Worksite selector, untimed practice mode toggle, level stepper, evidence comparison desk, keyboard chronology builder, hints, reasoning feedback, and non-inference summary |
| Badges & Edge States | [`src/components/siteDiary/SiteDiaryBadges.jsx`](../src/components/siteDiary/SiteDiaryBadges.jsx) | `SyntheticDisclaimerBanner`, `ConsentPrivacyBar`, `ProvenanceBanner`, `InvestigatorStateNotice`, and offline-safe `SyntheticPhotoIllustration` |
| Deterministic Engine | [`src/services/siteDiaryEngine.js`](../src/services/siteDiaryEngine.js) | Pure branching state machine, chronology ordering & verification, untimed hint reveals, and non-inference summaries |
| Consent Storage | [`src/services/siteDiaryStorage.js`](../src/services/siteDiaryStorage.js) | Explicit-consent `localStorage` persistence, schema/data version checks, PII rejection, reset, and delete controls |
| Reusable Schemas | [`src/data/siteDiarySchema.js`](../src/data/siteDiarySchema.js) | Version `1.0.0` validators for packs, sources, evidence items, chronology events, worksites, levels, nodes, options, hints, rubrics, and persisted progress |
| Synthetic Scenario Pack | [`src/data/siteDiaryScenarios.js`](../src/data/siteDiaryScenarios.js) | Default 4-level synthetic municipal public-works investigation pack |

---

## 2. Reusable Schemas (`schemaVersion: "1.0.0"`)

### 2.1 Scenario Pack (`validateScenarioPack`)
- `schemaVersion`: `"1.0.0"` (`SUPPORTED_SCHEMA_VERSIONS`)
- `dataVersion`: `"2026.12.1"` (`SITE_DIARY_DATA_VERSION`)
- `isSynthetic`: Must be `true`
- `scoringRubric`: Requires `timed: false`, `hintPenalty: 0`, `competitiveRanking: false`, and `nonInferencePolicy: true`
- `sources[]`, `evidenceItems[]`, `worksites[]`, `levels[]`

### 2.2 Plain-Language & Localization Text Blocks (`resolveTextVariant`)
Any descriptive field (`title`, `summary`, `prompt`, `label`, `reasoning`, `text`) supports either a string or:
```js
{
  standard: 'Standard descriptive copy.',
  plain: 'Short plain-language copy.',
  i18nKey: 'siteDiary.optionalKey',
  i18nPlainKey: 'siteDiary.optionalPlainKey',
}
```

### 2.3 Evidence Items & Chronology Events
- **Evidence Kinds (`EVIDENCE_KINDS`)**: `dated_photo`, `measurement_sheet`, `contractor_update`, `citizen_observation` (each requires `syntheticLabel: true`, ISO `date`, and valid `sourceId`).
- **Chronology Events (`validateChronologyEvent`)**: Ordered items (`expectedOrder: 1..N`) pairing `promiseClaim` against `fieldReality` and `evidenceItemId`. Users reorder them with keyboard-accessible **Up / Down** buttons.

---

## 3. Source Review, Provenance & Non-Allegation Policy

1. **Verified Records (`official_record`, `measurement_sheet`)**: Must set `official: true`, `verificationStatus: "verified"`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and `authorityName`.
2. **Unverified Material (`contractor_update`, `citizen_observation`)**: Must set `official: false` and `verificationStatus: "unverified"`. Displayed in a separate amber-bordered section (`Unverified Contractor & Citizen Observations`) and flagged `UNVERIFIED_SOURCE`.
3. **Staleness Flagging**: `evaluateSourceProvenance` flags any source whose `reviewedAt` is older than `180` days as `STALE_SOURCE`.
4. **No Unsupported Allegations**: Scenarios explicitly teach learners to record verifiable date/measurement discrepancies neutrally and request joint inspections or RTI bill-register reviews rather than making unproven accusations of fraud or bribery.

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **Zero Sensitive Personal Data**: `findSensitivePersonalData` blocks Aadhaar numbers, IFSC codes, PAN numbers, UPI handles, bank account keys, passwords, OTPs, and file uploads in both scenario packs and persisted progress.
- **Explicit Consent Storage**: Nothing is written to `localStorage` until the user ticks the consent checkbox (`grantStorageConsent`). `resetProgressOnly` clears progress while keeping consent; `deleteAllInvestigatorData` wipes both progress and consent.
- **Non-Inference Guarantee**: `getSessionProgressSummary` hard-sets `competitiveRanking: false` and `inferredEligibility / inferredCredibility / inferredLegalOutcome / inferredRisk: null`.

---

## 5. How Contributors Add New Levels or Worksites

1. **Register Sources**: Add verified or unverified source records to `SITE_DIARY_SOURCES` in `src/data/siteDiaryScenarios.js` with `jurisdiction`, `effectiveDate`, and `reviewedAt`. Never label citizen or contractor claims as verified official records.
2. **Add Worksite Config**: Add an entry to `SITE_DIARY_WORKSITES`. If official records are not yet published, set `availability: "unavailable"` with a clear `unavailableReason`.
3. **Author Evidence & Levels**: Add synthetic evidence items (`syntheticLabel: true`), optional `chronologyEvents`, branching decision `nodes` (with reachable terminal nodes), `hints`, and `evidenceSourceIds` on every option.
4. **Version & Verify**:
   - Bump `SITE_DIARY_DATA_VERSION` for scenario content updates (or `SITE_DIARY_SCHEMA_VERSION` + `SUPPORTED_SCHEMA_VERSIONS` for breaking schema changes).
   - Run:
     ```bash
     npx vitest run tests/site-diary-investigator-unit.test.js tests/site-diary-investigator-integration.test.jsx
     npm run lint:security
     npm run build
     ```
