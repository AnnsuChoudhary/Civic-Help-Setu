# Street Vendor Livelihood Simulator (`#3543`)

An untimed, schema-driven educational scenario game helping street vendors, community organizers, and civic learners practice navigating **vendor certificates (CoV)**, **vending zones**, **permit renewals & Section 19 seizure safeguards**, **Section 18 relocation notices**, and **livelihood impacts**—with interactive **evidence gathering**, **stakeholder dialogue**, and configurable **State/ULB source packs**.

> **Relationship to existing `#892` Workspace:** This educational simulator complements [`StreetVendorWorkspace`](../src/pages/StreetVendorWorkspace.jsx) (`/street-vendor-workspace`) without duplicating or altering its statutory grievance drafting tools.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/street-vendor-simulator`, `/street-vendor-livelihood-simulator`, and `/vendor-permits-simulator` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Street Vendor Livelihood Simulator`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/StreetVendorSimulatorPage.jsx`](../src/pages/StreetVendorSimulatorPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/StreetVendorSimulatorPage.css`](../src/pages/StreetVendorSimulatorPage.css) | Responsive desktop/mobile grids, `:focus-visible` outlines, theme variables, and `prefers-reduced-motion` |
| Simulator UI | [`src/components/vendorSimulator/StreetVendorSimulator.jsx`](../src/components/vendorSimulator/StreetVendorSimulator.jsx) | Entry briefing, State/ULB selector, untimed Practice/Self-Check modes, 5-dimension dashboard, Case Evidence Locker, Stakeholder Dialogue, keyboard-navigable decisions, reasoning & preferred-answer evidence, debrief |
| Badges & Edge States | [`src/components/vendorSimulator/VendorSimulatorBadges.jsx`](../src/components/vendorSimulator/VendorSimulatorBadges.jsx) | Synthetic & non-inference banners, dated official & flagged source cards, loading/empty/offline/error/unavailable-ULB states |
| Simulation Engine | [`src/services/streetVendorSimulatorEngine.js`](../src/services/streetVendorSimulatorEngine.js) | Deterministic 5-dimension scoring, evidence & dialogue tracking, stage restart, zero-penalty hints, provenance audit, educational debrief summary |
| Consent Storage | [`src/services/streetVendorSimulatorStorage.js`](../src/services/streetVendorSimulatorStorage.js) | Explicit-consent persistence scoped to `guest` or `user:<actorId>` via `getCurrentActor()`, schema/data version checks, PII rejection, reset & wipe |
| Data Schema | [`src/data/streetVendorSimulatorSchema.js`](../src/data/streetVendorSimulatorSchema.js) | Validators, PII pattern detection, provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/streetVendorSimulatorScenarios.js`](../src/data/streetVendorSimulatorScenarios.js) | Fictional State/ULB configurations (`ULB-DEL-01`, `ULB-MH-02`, `ULB-KA-03`, `ULB-PEND-04`), evidence items, stakeholder dialogues, 4 multi-stage levels (8 decisions), dated & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.streetVendorSimulator` and `vendorSim.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/streetVendorSimulatorSchema.js`)

### 2.1 Pack & State/ULB Configuration (`validateScenarioPack`, `validateStateUlbConfig`)
- `VENDOR_SIM_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `disclaimerNotice`, non-empty `sources`, `evidenceItems`, `dialogues`, `ulbConfigs` (with at least one `availability: 'available'` config), and `levels`.
- Every `StateUlbConfig` requires `synthetic: true`, `stateCode`, `stateName`, `ulbName`, and `availability` (`"available" | "unavailable"`).
  - `"available"` configs define `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `ruleHighlights`, `baselineMetrics` (`0–100` across `permitCompliance`, `livelihoodStability`, `publicSpaceHarmony`, `evictionProtection`, `incomeContinuity`), and `verifiedSourceIds[]`.
  - `"unavailable"` configs require `unavailableReason` and render an explicit unavailable-content panel instead of fabricating local rules.

### 2.2 Evidence Items & Stakeholder Dialogues
- **Evidence Item (`validateEvidenceItem`)**: `id`, `category` (`survey_slip | certificate | zone_map | fee_receipt | notice | seizure_memo | scheme_brief | livelihood_ledger`), `synthetic: true`, `title`, `summary`, `clueHighlight`, and optional `linkedSourceId`.
- **Stakeholder Dialogue (`validateDialogueLine`)**: `id`, `speakerRole` (`tvc_member | ulb_officer | vendor_union | rwa_commuter`), fictional `speakerName`, `stance`, `line`, and `takeaway`.

### 2.3 Levels, Decision Nodes, Options & Hints
- **Level (`validateLevel`)**: `id`, `order >= 1`, `domain` (`STAGE_DOMAINS`), `title`, `objective`, `entryNodeId`, and `nodes[]` with verified reachability to a terminal or `nextNodeId: null` exit.
- **Decision Node (`validateNode`)**: `title`, `prompt`, optional `evidenceIds[]`, `dialogueIds[]`, `hints[]` (zero penalty), at least 2 `options[]`, valid `preferredOptionId`, and `preferredEvidenceSummary`.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`optimal_balance | tradeoff_caution | livelihood_strain`), `metricDeltas` across all 5 dimensions, `reasoning`, `nextNodeId`, and `evidenceSourceIds[]`.
- **Localisation & Plain Language**: All text fields accept strings or `{ standard, plain, i18nKey }`, resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must set `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official government URL.
2. **Unverified Inputs (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Automatically flagged as `UNVERIFIED_SOURCE` and isolated under *Stale or Unverified References (Flagged)*.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` exceeds `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Contributor Source Review**: Before merging content updates, verify official government URLs, confirm `effectiveDate` and `jurisdiction`, update `reviewedAt` to the verification date, and bump `STREET_VENDOR_SIM_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **Zero Sensitive Personal Data**: No Aadhaar, PAN, IFSC, bank account, OTP, password, or document upload inputs exist. `findSensitivePersonalData` blocks sensitive keys and value patterns in scenario packs and persisted snapshots.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is `true`. Storage keys are scoped by `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`).
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` cleanly rejects mismatched `schemaVersion` or `dataVersion` payloads (`schema_mismatch` / `data_version_mismatch`). Players can restart a single stage, reset saved progress, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Levels or State/ULB Configs

1. **Add or verify sources** in `STREET_VENDOR_SOURCES` (`src/data/streetVendorSimulatorScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add a State/ULB configuration** in `STATE_ULB_CONFIGS` using a fictional ward ID (`ULB-<STATE>-<NUM>`) and `synthetic: true`. Use `availability: "unavailable"` with an `unavailableReason` while local bye-laws await verification.
3. **Add synthetic evidence items & stakeholder dialogues** under `STREET_VENDOR_EVIDENCE_ITEMS` and `STREET_VENDOR_DIALOGUES` with `{ standard, plain }` copy.
4. **Author a level or decision node** under `STREET_VENDOR_LEVELS` with `preferredOptionId`, `preferredEvidenceSummary`, `metricDeltas`, and `evidenceSourceIds`.
5. **Bump `STREET_VENDOR_SIM_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/street-vendor-simulator-unit.test.js tests/street-vendor-simulator-integration.test.jsx
   ```
