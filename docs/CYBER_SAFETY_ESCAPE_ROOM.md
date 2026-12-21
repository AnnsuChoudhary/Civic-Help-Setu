# Civic Cyber-Safety Escape Room: Defend a Fictional Service Account (`#3539`)

A responsive, untimed, schema-driven multi-room educational escape room helping citizens practice defending a fictional civic service account against phishing, OTP theft, fake portals, impersonation, and unsafe reporting—using read-only mock screens only, with zero collection of real passwords, OTPs, Aadhaar, or bank details.

---

## 1. Routes, Architecture & Components

| Layer | Path | Responsibility |
| --- | --- | --- |
| Routes | [`src/App.jsx`](../src/App.jsx) | Registers `/cyber-safety-escape-room`, `/defend-service-account`, and `/cyber-escape-room` |
| Navigation | [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) | Explore drawer link (`Cyber-Safety Escape Room`) and `isNavActive` matching for alias routes |
| Page Wrapper | [`src/pages/CyberSafetyEscapeRoomPage.jsx`](../src/pages/CyberSafetyEscapeRoomPage.jsx) | Integrates `StandardPageHeader`, `LanguageContext`, `NetworkContext`, `AuthContext`, and `useReducedMotion` |
| Styling | [`src/pages/CyberSafetyEscapeRoomPage.css`](../src/pages/CyberSafetyEscapeRoomPage.css) | Responsive mobile/desktop grids, `:focus-visible` outlines, theme tokens, and `prefers-reduced-motion` |
| Escape Room UI | [`src/components/cyberEscape/CyberEscapeRoom.jsx`](../src/components/cyberEscape/CyberEscapeRoom.jsx) | Entry briefing, scenario & mode selection (Practice vs Guided), 5-room stepper, defense posture dashboard, branching choices, hints, immediate reasoning & evidence, debrief |
| Mock Screen Renderer | [`src/components/cyberEscape/CyberMockScreen.jsx`](../src/components/cyberEscape/CyberMockScreen.jsx) | Read-only renderer for `mock_sms`, `mock_portal`, `mock_call_transcript`, `mock_chat`, and `mock_report_checklist` with optional clue inspection and zero credential inputs |
| Badges & Edge States | [`src/components/cyberEscape/CyberEscapeBadges.jsx`](../src/components/cyberEscape/CyberEscapeBadges.jsx) | Synthetic & non-inference banners, dated source cards, loading/empty/offline/error/unavailable states |
| Gameplay Engine | [`src/services/cyberSafetyEngine.js`](../src/services/cyberSafetyEngine.js) | Deterministic scoring, 5-dimension defense tracking, clue & hint tracking, room restart, provenance audit, educational debrief summary |
| Consent Storage | [`src/services/cyberSafetyStorage.js`](../src/services/cyberSafetyStorage.js) | Explicit-consent persistence scoped to `guest` or `user:<actorId>` via `getCurrentActor()`, schema/data-version mismatch handling, PII rejection, reset & revoke |
| Data Schema | [`src/data/cyberSafetySchema.js`](../src/data/cyberSafetySchema.js) | Validators (`validateScenarioPack`, `validateRoom`, `validateMockScreen`), PII pattern guard (`findSensitivePersonalData`), provenance freshness evaluator, plain-language & i18n text resolver |
| Scenario Pack | [`src/data/cyberSafetyScenarios.js`](../src/data/cyberSafetyScenarios.js) | Fictional account scenarios (`ACCT-CITIZEN-SYNTH-01`, `ACCT-SENIOR-SYNTH-02`, unavailable `ACCT-REGIONAL-DRAFT-03`), 5 rooms (10 nodes), mock screens, dated official & flagged sources |
| Localisation | [`src/locales/en.json`](../src/locales/en.json) | `nav.cyberSafetyEscapeRoom` and `cyberEscape.*` standard + `_plain` keys |

---

## 2. Data Schemas (`src/data/cyberSafetySchema.js`)

### 2.1 Pack & Scenario Config
- `CYBER_ESCAPE_SCHEMA_VERSION = '1.0.0'` (`SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']`).
- `validateScenarioPack(pack)` requires `syntheticOnly: true`, `educationalNotice`, non-empty `sources`, non-empty `scenarios` (with at least one `availability: 'available'` scenario), and non-empty `rooms`.
- `validateScenarioConfig` requires `synthetic: true`, `fictionalAccountAlias`, and `availability` (`"available" | "unavailable"`). `"available"` scenarios include `jurisdiction`, `effectiveDate` (`YYYY-MM-DD`), `baselineMetrics` (`0–100` for `phishingDefense`, `otpHygiene`, `urlVerification`, `impersonationResistance`, `safeReporting`), and `verifiedSourceIds[]`. `"unavailable"` scenarios require `unavailableReason`.

### 2.2 Rooms, Mock Screens, Nodes, Options & Hints
- **Room (`validateRoom`)**: `id`, positive `order`, `domain` (`phishing | otp_theft | fake_portals | impersonation | safe_reporting`), `title`, `objective`, `entryNodeId`, and `nodes[]` with at least one reachable `nextNodeId: null` exit path.
- **Mock Screen (`validateMockScreen`)**: `kind` (`mock_sms | mock_portal | mock_call_transcript | mock_chat | mock_report_checklist`), `syntheticOnly: true`, `collectsPersonalData: false`, `title`, `headerLine`, `lines[]`, and optional `clues[]`.
- **Decision Node (`validateNode`)**: `prompt`, optional `mockScreen`, optional `hints[]` (zero penalty), at least 2 `options[]`, `preferredOptionId`, and `preferredEvidenceSummary`.
- **Option (`validateOption`)**: `id`, `label`, non-negative `points`, `outcomeKind` (`safe_containment | caution_exposure | compromise_risk`), `metricDeltas` across all 5 defense dimensions, `reasoning`, `nextNodeId`, and non-empty `evidenceSourceIds[]`.
- **Localisation & Plain Language**: Text fields support strings or `{ standard, plain, i18nKey }` resolved via `resolveTextVariant(block, isPlainLanguage, t)`.

---

## 3. Source-Review & Provenance Process

1. **Verified Official References (`sourceType: "verified_official"`)**: Must set `official: true`, `verificationStatus: "verified"`, `authorityName`, `jurisdiction`, `effectiveDate`, `reviewedAt`, and an `https://` official portal URL (`cybercrime.gov.in`, `cert-in.org.in`, `sancharsaathi.gov.in`, `rbi.org.in`).
2. **Unverified Content (`sourceType: "unverified_community"`)**: Must set `official: false` and `verificationStatus: "unverified"`. Rendered under *Stale or Unverified References (Flagged)* with `UNVERIFIED_SOURCE`.
3. **Staleness Policy**: `evaluateSourceProvenance` flags any source whose `reviewedAt` exceeds `DEFAULT_STALE_AFTER_DAYS` (`180` days) relative to the evaluation date as `STALE_SOURCE`.
4. **Authoring & Review Workflow**: Reviewers verify official URLs, confirm `jurisdiction` and `effectiveDate`, update `reviewedAt`, ensure zero PII/credential patterns via `validateScenarioPack`, and bump `CYBER_SAFETY_DATA_VERSION` (`2026.12.1`).

---

## 4. Privacy, Consent & Non-Inference Guarantees

- **Zero Credential or PII Collection**: No `<input type="password">`, `<input type="file">`, Aadhaar, PAN, IFSC, bank account, or OTP inputs exist anywhere in the escape room. `findSensitivePersonalData` blocks sensitive keys and patterns in both authored scenarios and persisted state.
- **Explicit Consent Persistence**: `saveProgressWithConsent` refuses writes unless `readStorageConsent` is true. Storage keys are scoped to `guest` or `user:<actorId>` via `getCurrentActor()` (`src/services/accessControl.js`).
- **Version-Safe Resume & Reset**: `loadProgressIfConsented` rejects mismatched `schemaVersion` or `dataVersion` payloads cleanly (`schema_mismatch` / `data_version_mismatch`). Users can restart a single room, reset saved progress, or delete all saved data and revoke consent.
- **Educational Non-Inference**: `getDebriefSummary` hard-sets `educationalOnly: true`, `competitiveRanking: false`, and `inferredEligibility / inferredRisk / inferredCredibility / inferredEntitlement: null`.

---

## 5. How Contributors Can Add New Rooms or Scenarios

1. **Add or verify sources** in `CYBER_SAFETY_SOURCES` (`src/data/cyberSafetyScenarios.js`) with `jurisdiction`, `effectiveDate`, `reviewedAt`, and accurate `sourceType`.
2. **Add a scenario** under `CYBER_SAFETY_SCENARIOS` using a `SYNTH-*` alias and `synthetic: true`. Use `availability: "unavailable"` with `unavailableReason` while official regional references are under review.
3. **Author a room or node** with `{ standard, plain }` text blocks, a read-only `mockScreen` (`syntheticOnly: true`, `collectsPersonalData: false`), `preferredOptionId`, `preferredEvidenceSummary`, `metricDeltas`, and `evidenceSourceIds`.
4. **Bump `CYBER_SAFETY_DATA_VERSION`** and run the test suite:
   ```bash
   npx vitest run tests/cyber-safety-unit.test.js tests/cyber-safety-integration.test.jsx
   ```
