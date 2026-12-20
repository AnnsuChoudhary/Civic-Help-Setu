# Community Volunteer Dispatch Simulation (#3577)

## Overview

The **Community Volunteer Dispatch Simulation** is an untimed, non-competitive learning simulation mounted under `/learn/volunteer-dispatch` and `/learn/volunteer-dispatch/:slug`. Players practise allocating fictional community volunteers across non-emergency civic drives while balancing:

- **Skill & language matching**
- **Granular opt-in volunteer consent** (and mid-drive withdrawal without penalty)
- **Safeguarding boundaries** (youth supervision, paired doorstep outreach, zero custody of IDs/OTPs/financials)
- **Workload fairness & shift-hour caps**
- **Pseudonymous, rule-cited audit trails**

> **Synthetic Practice & Non-Determination Policy:** All volunteers, wards, shifts, and drive logs are fictional. Game scores are educational reflections only and must never be treated as a legal determination, background clearance, volunteer eligibility decision, or safeguarding risk assessment.

---

## Architecture

### Route & Navigation Integration
- **Route registry:** `src/learn/routes/volunteer-dispatch.js` — auto-discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')` without modifying `src/App.jsx`.
- **Navigation:** `src/components/Navbar.jsx` links to `/learn/volunteer-dispatch` with active-route matching and localisation key `nav.volunteerDispatch` in `src/locales/en.json`.

### Modules
| Layer | File | Responsibility |
| :--- | :--- | :--- |
| Engine | `src/services/volunteerDispatchSimulationService.js` | Deterministic allocation checks (`evaluateTaskAssignment`, `evaluateDispatchAllocation`), workload & fairness math (`computeVolunteerWorkloads`, `computeFairnessMetrics`), branching transitions, tiered hints, audit trail recording, stale/unverified source checks, schema validation, reflection note sanitization, and save-state migration. |
| Storage | `src/services/volunteerDispatchStorage.js` | Consent-gated, actor-scoped `localStorage` persistence via `safeStorageWrite` under allowlisted key `civicbridge_volunteer_dispatch_v1` in `src/services/sensitiveStorageGuardService.js`. |
| Scenarios | `src/data/volunteerDispatchScenarios/*.js` | Reusable synthetic civic drive packs (`ward-ration-helpdesk-drive.js`, `senior-health-outreach-camp.js`, `neighbourhood-park-accessibility-audit.js`) exported from `index.js`. |
| UI Components | `src/components/volunteerDispatch/` | `DispatchRosterPanel.jsx`, `DispatchAllocationStage.jsx`, `DispatchDecisionStage.jsx`, `DispatchDebriefPanel.jsx`, `DispatchProvenancePanel.jsx`. |
| Page & Styles | `src/pages/VolunteerDispatchSimulationPage.jsx`, `VolunteerDispatchSimulationPage.css` | Index + scenario views, loading/empty/offline/error/unavailable states, plain-language toggle, reduced-motion support, focus management, and responsive tables. |

---

## Data Models & Schemas

### Scenario Schema (`schemaVersion: "1.0.0"`)
- `slug`, `schemaVersion`, `dataVersion`, `level` (`'foundational' | 'intermediate' | 'advanced'`), `levelNumber`
- `title`, `plainLanguageTitle`, `subtitle`, `plainLanguageSubtitle`, `summary`, `plainLanguageSummary`
- `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `fictionalNotice`, `plainLanguageFictionalNotice`
- `volunteers[]`: `{ id, name, ageBand, skills[], languages[], consentScopes[], safeguardingStatus, assignedHoursBeforeDrive, maxShiftHours, pairedBuddyAvailable, accessibilityNotes, plainLanguageBio }`
- `tasks[]`: `{ id, title, description, plainLanguageDescription, requiredSkills[], preferredLanguage, requiredConsentScope, requiredConsentLabel, safeguardingRule, restrictMinors, estimatedHours, localNeedPriority, ruleCitation, safeguardingCitation, consentRuleCitation }`
- `stages[]`:
  - `allocation` stage: `{ id, type: 'allocation', title, prompt, cleanNextStageId, remediationNextStageId, hints[] }`
  - `decision` stage: `{ id, type: 'decision', title, prompt, ruleRef, hints[], options: [{ id, label, plainLanguageLabel, isBestPractice, points, ruleRef, rationale, plainLanguageRationale, evidenceCitation, nextStageId }] }`
- `debrief`: `{ summary, plainLanguageSummary, keyTakeaways[], plainLanguageKeyTakeaways[], nonDeterminationNote }`
- `officialReferences[]`: `{ id, title, sourceVersion, jurisdiction, effectiveDate, checkedOn, verificationStatus: 'verified' | 'stale' | 'unverified', url, note, plainLanguageNote }`

---

## Content Review & Safety Guardrails
1. **No PII or real credentials:** Scenarios are fictional and must never prompt for Aadhaar, PAN, passwords, OTPs, or financial details. `validateScenario` rejects forbidden input or legal-determination phrasing.
2. **Storage consent & LeakGuard:** Nothing is stored in `localStorage` without explicit player opt-in. `safeStorageWrite` and `sanitizeReflectionNote` block 12-digit ID-like numbers and control characters.
3. **Provenance & stale-source warnings:** References older than `STALE_REFERENCE_DAYS` (`180` days) or flagged `stale` / `unverified` automatically render warning badges and alert banners in `DispatchProvenancePanel`.

---

## Contributor Instructions (Adding a Scenario)
1. Create a new scenario module in `src/data/volunteerDispatchScenarios/<your-slug>.js` following `ward-ration-helpdesk-drive.js`.
2. Export it in `src/data/volunteerDispatchScenarios/index.js`.
3. Include full `plainLanguage*` fields, synthetic notices, rule citations, and reference metadata (`jurisdiction`, `sourceVersion`, `effectiveDate`, `checkedOn`, `verificationStatus`).
4. Run all tests, lint, security lint, and build checks:
   ```bash
   npx vitest run src/data/volunteerDispatchScenarios.test.js src/services/volunteerDispatchSimulationService.test.js src/services/volunteerDispatchStorage.test.js src/pages/VolunteerDispatchSimulationPage.test.jsx src/components/Navbar.test.jsx src/services/sensitiveStorageGuardService.test.js src/utils/translationCoverage.test.js
   npm run lint
   npm run lint:security
   npm run build
   ```
