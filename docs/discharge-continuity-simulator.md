# Public Hospital Discharge Continuity Simulator

## Overview
The **Public Hospital Discharge Continuity Simulator** (`/learn/discharge-continuity-simulator`) is an untimed, non-competitive civic-learning game that helps citizens and attendants practise coordinating the **non-clinical civic side of hospital discharge**:

1. **Accessible transport** (step-free ramps, 102/108 referral vehicles, wheelchair bays).
2. **Follow-up appointment logistics** (ground-floor OPD slots, CHC/eSanjeevani assisted tele-follow-up).
3. **Public entitlements** (AB-PMJAY cashless clearance, Ayushman Mitra tickets, transit concession slips, NPHCE priority cards).
4. **Document handoffs** (signed discharge summaries, NMC Rule 1.3.2 72h/24h record access, non-detention over billing disputes, voluntary ABHA consent).

> **Strict Clinical & Legal Boundaries**
> - **Never** diagnoses conditions, interprets test results, recommends medicines/dosages, or evaluates medical discharge fitness or LAMA decisions.
> - **Never** treats game scores or readiness indicators as a legal determination, scheme eligibility decision, or clinical/administrative risk assessment.
> - Uses **100% synthetic/fictional** patients, attendants, hospitals, and wards by default and blocks real identity numbers, credentials, OTPs, and financial details.

---

## Component & Module Architecture

- **Route Registration**: [`src/learn/routes/discharge-continuity-simulator.js`](../src/learn/routes/discharge-continuity-simulator.js) registers `/learn/discharge-continuity-simulator` and `/learn/discharge-continuity-simulator/:slug` via `LearnRoutes.jsx` without modifying `src/App.jsx`.
- **Navigation & Localization**:
  - [`src/components/Navbar.jsx`](../src/components/Navbar.jsx) exposes the navigation link and active state detection.
  - [`src/locales/en.json`](../src/locales/en.json) holds localisation-ready interface strings under `nav.dischargeContinuitySimulator` and `dischargeContinuitySimulator.*`.
- **Scenario Data Catalog (`src/data/dischargeContinuityScenarios/`)**:
  - `index.js`: `DISCHARGE_CONTINUITY_SCENARIOS` and `DISCHARGE_SCENARIO_LEVELS` (`foundational`, `intermediate`, `advanced`).
  - `kaveri-ward-transit-handoff.js` (Foundational)
  - `rampur-pmjay-entitlement-continuity.js` (Intermediate)
  - `janakpur-elder-caregiver-coordination.js` (Advanced)
- **Domain Service (`src/services/dischargeContinuitySimulatorService.js`)**:
  - Deterministic state transitions (`createSessionState`, `setAuditAnswer`, `submitAuditStage`, `applyBranchDecision`, `advanceStage`, `revealHint`, `restartSession`).
  - Deterministic non-competitive readiness metrics (`computeProgressMetrics`, `scoreAuditStage`).
  - Schema validation (`validateScenarioSchema`) and source provenance health checks (`inspectSourceHealth`, `summarizeSourceHealth` with `MAX_SOURCE_AGE_DAYS = 90` stale detection and `unverified` flagging).
  - Sensitive input blocker (`detectProhibitedPersonalInput` blocking Aadhaar, ABHA, PAN, OTPs, passwords, bank/UPI identifiers).
- **Consent-Gated Storage (`src/services/dischargeContinuityStorage.js`)**:
  - Registered key `civicbridge_discharge_continuity_sim_v1` in [`src/services/sensitiveStorageGuardService.js`](../src/services/sensitiveStorageGuardService.js) with `consentRequired: true`.
  - No writes occur unless explicit consent is granted; supports per-scenario `resetDischargeSimProgress` and full `clearAllDischargeSimProgress`.
- **UI Components (`src/components/dischargeSimulator/` & `src/pages/DischargeContinuitySimulatorPage.jsx`)**:
  - `CoordinationChecklistStage.jsx`: Stage 1 accessible desk-routing audit with hints and rule citations.
  - `BranchingHandoffStage.jsx`: Stage 2 multi-step branching decisions with recovery nodes and evidence citations.
  - `ContinuityDebriefPanel.jsx`: Stage 3 non-competitive readiness meters, outcome trail, checklist reminders, and PII-guarded reflection note.
  - `SourceProvenancePanel.jsx`: Jurisdiction, version, effective date, last verified date, stale-source warnings, unverified-content badges, and offline link status.
  - `DischargeContinuitySimulatorPage.jsx` + `.css`: Responsive index & play views supporting loading, empty, offline, error, and unavailable states, plain-language toggle, keyboard focus management, `aria-live` status updates, and `prefers-reduced-motion`.

---

## Scenario Data Schema

Every scenario object must satisfy `validateScenarioSchema(scenario)`:

- `id`, `slug`, `title`, `plainTitle`, `summary`, `plainSummary`, `level`, `jurisdiction`, `sourceVersion`, `effectiveDate`
- `fictional: true` and `fictionalNotice`
- `syntheticPatientProfile`: `{ attendantAlias, patientAlias, facilityName, wardLabel, mobilityNeed, entitlementContext, clinicalClearanceNote, containsRealPii: false }`
- `sources[]`: `{ id, title, authority, jurisdiction, sourceVersion, effectiveDate, lastVerified, url, regulationRef, verificationStatus: 'verified' | 'unverified', unverifiedReason?, plainSummary? }`
- `stages[]`:
  1. `type: 'coordination_audit'` with `targets[]`, `items[]` (`domain`, `recommendedTarget`, `explanation`, `sourceIds[]`), `hint`, `plainHint`
  2. `type: 'branching'` with `entryNodeId` and `nodes` map; each option has `nextNodeId` (`string | null`), `outcomeTitle`, `outcomeExplanation`, `readinessDelta`, `outcomeTone`, `sourceIds[]`, `evidenceRule`
  3. `type: 'debrief'` with `checklistReminders[]`

---

## Content Review & Contributor Checklist

When adding or updating scenarios:

1. **Zero clinical advice**: Ensure the prompt explicitly notes treating clinicians already approved discharge; never ask players to diagnose, dose medicines, or assess medical stability.
2. **Synthetic-only data**: Use clearly fictional names, wards, and facilities (`containsRealPii: false`, `fictional: true`).
3. **Provenance metadata**: Include `jurisdiction`, `sourceVersion`, `effectiveDate`, and `lastVerified` (`YYYY-MM-DD`) on every source. Sources older than 90 days automatically render a **Stale Source Warning**; illustrative or non-authoritative notes must use `verificationStatus: 'unverified'` with an `unverifiedReason`.
4. **Plain-language parity**: Provide `plainTitle`, `plainSummary`, `plainPrompt`, `plainHint`, and `plainLabel` strings alongside standard text.
5. **Tests required**: Run:
   - `npx vitest run src/data/dischargeContinuityScenarios.test.js src/services/dischargeContinuitySimulatorService.test.js src/services/dischargeContinuityStorage.test.js src/pages/DischargeContinuitySimulatorPage.test.jsx`
   - `npx vitest run src/learn/LearnRoutes.test.jsx src/components/Navbar.test.jsx src/utils/translationCoverage.test.js src/services/sensitiveStorageGuardService.test.js`
   - `npm run lint` and `npm run build`
