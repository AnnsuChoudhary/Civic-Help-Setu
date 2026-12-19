# Safe Migration Planning Game (`#3553`)

A schema-driven, untimed educational migration planning game that helps citizens practise verifying work offers and contracts, checking pre-travel housing safety, completing free official registrations (such as e-Shram and ONORC portability), protecting original documents, and using verified helplines and emergency-safe exit paths—without collecting any real personal or identity data.

---

## 1. Architecture, Routes & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/safe-migration-game`, `/safe-migration-planner`, and `/migration-safety-game` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Adds Explore drawer entry and active-route state |
| Page Wrapper | [`src/pages/SafeMigrationGamePage.jsx`](../src/pages/SafeMigrationGamePage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `useReducedMotion`, and safe-exit navigation |
| Styling | [`src/pages/SafeMigrationGamePage.css`](../src/pages/SafeMigrationGamePage.css) | Responsive mobile/desktop styles, high-visibility `:focus-visible`, and `prefers-reduced-motion` support |
| Game Workspace | [`src/components/safeMigration/SafeMigrationGame.jsx`](../src/components/safeMigration/SafeMigrationGame.jsx) | Untimed level stepper, corridor selector, branching decisions, hints, reasoning & evidence feedback, completion summary |
| Safety & Edge UI | [`src/components/safeMigration/MigrationGameBadges.jsx`](../src/components/safeMigration/MigrationGameBadges.jsx) | `EmergencySafeExitBar`, `EmergencyHelplinesPanel`, `ConsentPrivacyBar`, `ProvenanceBanner`, and `GameStateNotice` (`loading`, `empty`, `offline`, `error`, `unavailable`) |
| Deterministic Engine | [`src/services/safeMigrationEngine.js`](../src/services/safeMigrationEngine.js) | Pure branching transitions, deterministic scoring, hint state, provenance/staleness checks, and non-inference summary |
| Consent Storage | [`src/services/safeMigrationStorage.js`](../src/services/safeMigrationStorage.js) | Explicit-consent `localStorage` persistence, schema/data version checks, PII rejection, reset, delete, and quick-wipe |
| Reusable Schemas | [`src/data/safeMigrationSchema.js`](../src/data/safeMigrationSchema.js) | Version `1.0.0` validators for packs, levels, nodes, options, hints, sources, corridors, and persisted progress |
| Scenario & Corridor Data | [`src/data/safeMigrationScenarios.js`](../src/data/safeMigrationScenarios.js) | Synthetic 4-level scenario pack, corridor configs, official/unverified sources, and offline helpline directory |

---

## 2. Reusable Schemas (`schemaVersion: "1.0.0"`)

### 2.1 Scenario Pack Schema (`validateScenarioPack`)
- `schemaVersion`: Must match `SUPPORTED_SCHEMA_VERSIONS` (`["1.0.0"]`).
- `id`: Lowercase slug identifier.
- `dataVersion` & `reviewedAt`: Dataset release tag (e.g. `2026.12.19-r1`) and ISO review date (`YYYY-MM-DD`).
- `isSynthetic`: Must be `true`; `syntheticNotice` must explicitly label all personas, offers, contractors, and housing examples as fictional practice cases.
- `nonInferenceNotice`: States that game scores never infer legal eligibility, job credibility, migrant status, or real-world risk.
- `sources`: Map of source records keyed by lowercase slug ID.
- `corridorRules`: Map of configurable corridor objects keyed by `IN-XX` or `IN-XX-TO-YY`.
- `scoringRubric`: Defines `maxScorePerDecision` and non-competitive learning `bands`.
- `levels`: Ordered array covering `work_contract_checks`, `housing_safety`, `official_registration_docs`, and `helplines_safe_exit`.

### 2.2 Localized & Plain-Language Text Blocks
Text properties (`title`, `summary`, `prompt`, `label`, `reasoning`, `text`) accept either a non-empty string or:
```js
{
  standard: 'Standard descriptive copy.',
  plain: 'Short plain-language copy.',
  i18nKey: 'optional.locale.key'
}
```
`resolveTextVariant(block, isPlainLanguage, t)` uses `LanguageContext` keys when present and selects `plain` when Plain Language Mode is active.

### 2.3 Level, Node, Option & Hint Schemas
- **Level (`validateLevel`)**: `id`, `order`, `domain` (`LEVEL_DOMAINS`), `title`, `summary`, `entryNodeId`, and `nodes[]`. Validation checks that at least one terminal node is reachable from `entryNodeId`.
- **Node (`validateNode`)**: Terminal nodes require `isTerminal: true` and `summary`. Decision nodes require `prompt`, optional `verifiedRequirementSummary`, optional `userReportedSummary`, optional `hints[]`, and at least 2 `options[]`.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`safe_verified | partial_caution | risk_warning | safe_exit_activated`), `nextNodeId` (node ID or `null`), `reasoning`, and non-empty `evidenceSourceIds[]`.
- **Hint (`validateHint`)**: `id` and `text` block; revealing hints never deducts points.

### 2.4 Configurable Corridor Schema (`validateCorridorConfig`)
- `corridorCode`, `corridorLabel`, and `availability` (`"available" | "unavailable"`).
- When `"available"`: requires `effectiveDate`, `authorityName`, and non-empty `verifiedSourceIds[]`.
- When `"unavailable"`: requires `unavailableReason` so the UI displays an explicit unavailable-content notice without guessing state rules.

---

## 3. Source Review, Provenance & Staleness Policy

1. **Verified Official Sources (`sourceType: "verified_requirement"`)**: Must have `official: true`, `verificationStatus: "verified"`, an `https://` official portal URL, `jurisdiction`, `effectiveDate`, and `reviewedAt`.
2. **User-Reported Field Observations (`sourceType: "user_reported_experience"`)**: Must have `official: false` and `verificationStatus: "unverified"`. Rendered in a separate amber-bordered section (`User-Reported Experiences (Unverified)`) and flagged `UNVERIFIED_SOURCE`.
3. **Staleness Detection**: `evaluateSourceProvenance` flags any source whose `reviewedAt` is older than `180` days relative to the evaluation date as `STALE_SOURCE` in `ProvenanceBanner` and inline evidence cards.

---

## 4. Privacy, Consent, Non-Inference & Emergency-Safe Exit

- **Zero Sensitive Personal Data**: `findSensitivePersonalData` blocks Aadhaar numbers, IFSC codes, PAN numbers, OTPs, UPI handles, and sensitive keys (`aadhaar`, `bankAccount`, `ifsc`, `password`, `otp`, `fileData`, etc.) in both scenario authoring and `localStorage` persistence. No password, Aadhaar, bank, OTP, or file-upload form inputs exist.
- **Explicit Consent Persistence**: Progress is never persisted until the user ticks the consent checkbox (`grantStorageConsent`). `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads safely. Users can reset progress (`resetProgressOnly`) or wipe all data and revoke consent (`deleteAllGameData`).
- **Emergency-Safe Exit Paths**:
  - `EmergencySafeExitBar` stays visible across all states (`loading`, `error`, `empty`, `offline`, active play).
  - **Safety Plan & Helplines** opens an offline-ready checklist and toll-free directory (`112`, `14434`, `15100`, `181`, `1098`, `1930`) with `Escape` key support.
  - **Quick Safe Exit** leaves immediately to `/services`; **Exit & Clear Device Data** wipes local progress and consent before exiting.
- **Non-Inference Guarantee**: `getSessionSummary` hard-sets `competitiveRanking: false` and `inferredEligibility / inferredCredibility / inferredLegalOutcome / inferredRisk: null`.

---

## 5. Contributor Workflow: Adding Levels or Corridors

1. **Add or verify sources** in `SAFE_MIGRATION_SOURCES` (`src/data/safeMigrationScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`. Never tag community observations as `verified_requirement`.
2. **Add or update a corridor** in `CORRIDOR_RULE_CONFIGS` (`IN-XX-TO-YY`). If official verification is not yet complete, set `availability: "unavailable"` and provide a clear `unavailableReason`.
3. **Author a level or node** using fictional case numbers (`Case #MIG-SYN-...`), both `standard` and `plain` text variants, untimed `hints`, and `evidenceSourceIds` on every option.
4. **Update versioning & run checks**:
   - Bump `SAFE_MIGRATION_DATA_VERSION` when changing scenario or corridor content; bump `SAFE_MIGRATION_SCHEMA_VERSION` + `SUPPORTED_SCHEMA_VERSIONS` for breaking schema changes.
   - Run `npx vitest run tests/safe-migration-game-unit.test.js tests/safe-migration-game-integration.test.jsx` to verify schema validity, deterministic branching/scoring, PII rejection, provenance flagging, edge states, and accessibility checks.
