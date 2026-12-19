# Public Asset Ownership Mystery: Reconcile Land, Building and Maintenance Records (#3573)

## Overview

The **Public Asset Ownership Mystery** is an untimed, non-competitive record-linkage learning module mounted under `/learn/public-asset-mystery` and `/learn/public-asset-mystery/:slug`. Players inspect fictional **land deeds**, **building asset cards**, **handover notes**, and **maintenance registers** to diagnose identifier aliases, missing provenance, stale sketches, and conflicting custody records—and practice choosing a **responsible referral** rather than making premature ownership claims.

- **Synthetic fixtures only:** All wards, survey numbers, parcel IDs, deeds, handover memos, and maintenance ledgers are fictional training fixtures. The experience never requests real identity documents (Aadhaar/PAN), credentials, OTPs, or financial details.
- **Educational non-determination:** Practice points measure record-linkage reasoning only. Never treat scores, diagnostics, or scenario outcomes as a legal determination, title adjudication, eligibility decision, or risk assessment.

---

## Architecture

### Route & Navigation Integration
- **Route registry:** `src/learn/routes/public-asset-mystery.js` — automatically discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')` without modifying `src/App.jsx`.
- **Navigation:** `src/components/Navbar.jsx` links to `/learn/public-asset-mystery` with active-route matching and localisation key `nav.publicAssetMystery` in `src/locales/en.json`.

### Modules
| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Engine | `src/services/publicAssetMysteryService.js` | Deterministic linkage diagnostics (`computeLinkageDiagnostics`, `evaluateRecordPairLink`), branching transitions (`applyStageDecision`, `advanceStage`, `goToPreviousStage`), corroboration & unsafe-claim guard evaluation (`evaluateCorroborationStage`), progressive hints, source staleness checks (`summarizeSourceHealth`), scratchpad PII sanitization (`sanitizeFieldNote`), snapshot migration, and schema validation (`validateScenario`). |
| Storage | `src/services/publicAssetMysteryStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_public_asset_mystery_v1` in `src/services/sensitiveStorageGuardService.js`, with per-scenario reset and full deletion controls. |
| Scenarios | `src/data/publicAssetScenarios/*.js` | Reusable data-driven synthetic levels (`ward-community-hall-deed-split.js`, `dispensary-annex-handover-gap.js`, `heritage-market-easement-conflict.js`) exported from `index.js`. |
| UI Components | `src/components/publicAssetMystery/` | `RecordLinkageBoard.jsx`, `MysteryBranchingStage.jsx`, `MysteryDebriefPanel.jsx`, `SourceProvenancePanel.jsx`. |
| Page & Styles | `src/pages/PublicAssetMysteryPage.jsx`, `PublicAssetMysteryPage.css` | Index + scenario views, loading/empty/offline/error/unavailable states, plain-language toggle, reduced-motion, keyboard/focus management, and mobile-responsive layout using Civic Help Setu CSS variables. |

---

## Data Models & Schemas

### Scenario Schema (`schemaVersion: "1.0.0"`)
- `slug`, `schemaVersion`, `dataVersion`
- `domain` (`'land_building' | 'handover_maintenance' | 'multi_agency_easement'`), `level` (`'foundational' | 'intermediate' | 'advanced'`), `levelNumber`
- `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`
- `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`
- `summary`, `plainLanguageSummary`, `problemStatement`, `plainLanguageProblemStatement`
- `records[]`: Array containing at least `land_deed`, `building_card`, `handover_note`, and `maintenance_register` entries with `id`, `recordType`, `title`, `authority`, `sourceVersion`, `effectiveDate`, `verificationStatus` (`'verified' | 'stale' | 'unverified'`), `custodian`, `parcelId`, `buildingId`, `addressOrZone`, `areaSqM`, `statedOwner`, `handoverRef`, and `provenanceNote`.
- `linkageFields[]`: Cross-record comparison matrix rows (`key`, `label`, `status`: `'aligned' | 'alias_variant' | 'conflict' | 'missing_provenance'`, `uncertaintyImpact`, `summary`).
- `stages[]`: Ordered main stages (`linkage_audit`, `provenance_audit`, `corroboration_checklist`, `responsible_referral`) plus optional branch-only remediation stages (`isBranchOnly: true`) with deterministic `options[].nextStageId` routing (targeting another stage ID or `'debrief'`), `hints[]`, `outcomeTitle`, `explanation`, `citation`, optional `corroborationChecklist[]`, and optional `unsafeClaimsGuard[]`.
- `debrief`: `{ summary, plainLanguageSummary, conflictsReconciled[], plainLanguageConflictsReconciled[], responsibleReferralChecklist[], safeTakeaways[], plainLanguageSafeTakeaways[] }`
- `officialReferences[]`: `{ id, title, sourceVersion, jurisdiction, effectiveDate, checkedOn, verificationStatus: 'verified' | 'stale' | 'unverified', url, note, plainLanguageNote }`

---

## Consent-Gated Storage & Privacy Safeguards
- **Opt-in only:** Nothing is written to `localStorage` until the player clicks **Enable Local Progress Saving** (`setAssetMysteryConsent(true)`).
- **Allowlisted key:** Registered as `civicbridge_public_asset_mystery_v1` in `src/services/sensitiveStorageGuardService.js` (`consentRequired: true`) and enforced by `safeStorageWrite` LeakGuard.
- **Actor isolation & deletion:** Progress snapshots are scoped by `actorId` (`guest` or authenticated user ID). Players can reset any single mystery, withdraw consent, or delete all saved progress at any time.
- **Scratchpad PII blocking:** `sanitizeFieldNote` rejects Aadhaar-like 12-digit IDs, PAN numbers, JWT tokens, OTPs, UPI/IFSC/passcode patterns, and strips angle brackets.

---

## Content Review, Source Staleness & Contributor Instructions
1. Every scenario and reference must declare `jurisdiction`, `sourceVersion`, and `effectiveDate` (`YYYY-MM-DD`).
2. References with `verificationStatus: 'stale'` or `checkedOn` older than **365 days** (`STALE_THRESHOLD_DAYS`) trigger a visible **Stale-Source Warning**.
3. Unverified flyers, rumors, or unsigned memos included as negative examples must use `verificationStatus: 'unverified'` and are visibly badged **`UNVERIFIED CONTENT`**.
4. **Adding a new mystery level:**
   - Create a new scenario module in `src/data/publicAssetScenarios/<slug>.js` matching the schema above (with plain-language fields, fictional notices, and all 4 record types).
   - Export it in `PUBLIC_ASSET_SCENARIOS` inside `src/data/publicAssetScenarios/index.js`.
   - Run `npm test -- src/data/publicAssetScenarios.test.js` to validate schema integrity, branching targets, and provenance badges.

---

## Test Plan & Verification
- `src/data/publicAssetScenarios.test.js`: Schema validation across all scenarios, domain & progressive level coverage, fictional/no-PII notices, and verified/stale/unverified provenance statuses.
- `src/services/publicAssetMysteryService.test.js`: Deterministic linkage diagnostics, pairwise record comparison, branching transitions & remediation loops, corroboration checklist & unsafe-guard scoring, progressive hints, PII scratchpad blocking, source staleness (`>365` days), and payload migration.
- `src/services/publicAssetMysteryStorage.test.js`: Consent gating (no writes before opt-in), actor scope isolation, single-scenario reset, consent withdrawal/deletion, and LeakGuard rejection.
- `src/pages/PublicAssetMysteryPage.test.jsx`: Loading, empty, offline, error, and unavailable states; end-to-end multi-stage player journey with branch remediation, pairwise comparison, consent persistence & reset, plain-language mode, stale/unverified warnings, and accessibility assertions (single `h1`, landmark roles, `aria-live`, `aria-pressed`, labelled controls, and reduced-motion class).
