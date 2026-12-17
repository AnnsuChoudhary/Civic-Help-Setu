# Government Notice Deadline Planner Challenge (Issue #3579)

## Overview
The **Government Notice Deadline Planner Challenge** (`/learn/notice-deadline-planner` and `/learn/notice-deadline-planner/:slug`) is a multi-stage, untimed, branching civic learning game. Players practise reading fictional government notices, identifying trigger event dates, checking jurisdiction-specific verified rules, configuring date calculations (calendar days vs working days, holidays, excluded pause windows), making branching decisions, and preparing an evidence-cited action checklist.

**Non-Legal-Determination Guarantee:** Practice scores and calculated dates are educational exercises only and are never treated as a legal determination, eligibility decision, or official risk assessment.

---

## Component Architecture

| Layer | File | Responsibility |
| --- | --- | --- |
| Route Registry | `src/learn/routes/notice-deadline-planner.js` | Registers `/learn/notice-deadline-planner` and `:slug` under `LearnRoutes` without touching `App.jsx`. |
| Navigation & i18n | `src/components/Navbar.jsx`, `src/locales/en.json` | Adds navigation entry and localisation-ready UI strings. |
| Page Container | `src/pages/NoticeDeadlinePlannerPage.jsx` + `.css` | Renders scenario index, loading/empty/offline/error/unavailable states, stepper, plain-language mode toggle, consent-gated save/resume/delete controls. |
| Stage Views | `src/components/notice-planner/NoticeDocumentViewer.jsx` | Displays fictional notice metadata, highlighted evidence clauses, and plain-language overview. |
| Stage 2 Calculator | `src/components/notice-planner/TimelineCalculatorPanel.jsx` | Jurisdiction rule selector, verification/stale-source warnings, configurable period & holiday inputs, milestone breakdown. |
| Stage 3 Branching | `src/components/notice-planner/BranchingDecisionStage.jsx` | Multi-node branching graph with progressive hints, decision trail, and evidence/rule citations. |
| Stage 4 Checklist | `src/components/notice-planner/ActionChecklistSummary.jsx` | Dynamic branch-tailored checklist, untimed feedback summary, and `.txt` export/copy. |
| Domain Engine | `src/services/noticeDeadlinePlannerService.js` | Pure deterministic calculation, rule staleness/verification evaluator, branching DAG traversal, scoring, and schema validator. |
| Consent Storage | `src/services/noticeDeadlinePlannerStorage.js` + `sensitiveStorageGuardService.js` | Consent-gated `localStorage` persistence under allowlisted key `chs_notice_deadline_planner_progress`. |
| Scenario Packs | `src/data/noticeDeadlineScenarios/*.js` | Self-contained synthetic scenarios across Levels 1–3 (`foundation`, `intermediate`, `advanced`). |

---

## Data Model & Schemas

### Scenario Pack Shape
- `slug`: lowercase hyphenated identifier matching filename.
- `issue`: GitHub issue number (`3579`).
- `level`: `'foundation' | 'intermediate' | 'advanced'`.
- `available`: boolean (`false` triggers the Unavailable state).
- `title`, `summary`, `fictionalDisclaimer`.
- `notice`: `{ issuer, title, referenceNumber, issuedDate, serviceMode, plainLanguageSummary, clauses: [{ id, label, text, plainLanguageText }] }`.
- `rules`: array of jurisdiction rule records:
  - `id`, `title`, `jurisdiction`, `authority`, `citation`, `sourceVersion`
  - `effectiveDate` (`YYYY-MM-DD`), `lastVerifiedDate` (`YYYY-MM-DD`)
  - `verificationStatus`: `'verified' | 'stale' | 'unverified'`
  - `sourceUrl`: official `https://` `gov.in` or `nic.in` URL for verified rules
  - `countingMode`: `'calendar_days' | 'working_days'`, `defaultPeriodDays`, `excludeStartDay`, `assumptions`, `caveats`
- `interpretations`: array of Stage 1 notice-reading questions with `hints`, `clauseId`, and options carrying `isCareful`, `points`, `outcomeExplain`, `plainLanguageOutcome`, `evidenceRef`, `ruleCitation`.
- `calculationChallenge`: Stage 2 expected verified rule, event date, period, mode, holidays, excluded gap days, and deterministic `expectedDueDate`.
- `branching`: `{ startNodeId, nodes }` acyclic decision graph where every non-terminal node has >= 2 choices, progressive `hints`, `evidenceRef`, `ruleCitation`, and `addsChecklistIds`, leading to >= 2 terminal outcomes.
- `checklistTemplates`: Stage 4 items (`alwaysInclude` or unlocked by branching choices).

---

## Privacy, Consent & Security Guardrails
1. **Synthetic Only:** All scenarios use invented people, offices, and reference numbers. `validateScenarioPack` rejects prompts asking for real Aadhaar, PAN, OTPs, passwords, or bank/financial details.
2. **Consent-Gated Persistence:** Progress is kept in memory only by default. Writing to `localStorage` (`chs_notice_deadline_planner_progress`) requires explicit player consent (`consentGranted: true`) and routes through `safeStorageWrite` in `sensitiveStorageGuardService.js`.
3. **Reset & Withdrawal:** Players can restart any scenario, clear saved data, or withdraw consent and purge stored data in one click.

---

## Content Review & Verification Policy
- Every rule must display **jurisdiction**, **source version**, **effective date**, and **last verified date**.
- Rules older than **180 days** (`STALE_RULE_THRESHOLD_DAYS`) or explicitly marked `'stale'` display a high-contrast stale-source warning.
- Rules marked `'unverified'` or lacking official `https://...gov.in|nic.in` metadata are visibly flagged and **cannot** confirm a scenario deadline.
- Before merging a new scenario or rule update:
  1. Verify all `gov.in`/`nic.in` URLs and update `lastVerifiedDate` and `sourceVersion`.
  2. Run `npx vitest run src/services/noticeDeadlineScenarios.test.js` to confirm schema, DAG acyclicity, calculation consistency, and non-overclaim checks pass.

---

## Contributor Instructions: Adding a New Scenario Pack
1. Create `src/data/noticeDeadlineScenarios/<your-slug>.js` exporting a default scenario object matching the schema above.
2. Ensure all names, offices, and notices are synthetic/fictional, and include at least one verified `gov.in`/`nic.in` rule with `sourceVersion` and `effectiveDate`.
3. Run the verification suite:
   ```bash
   npx vitest run src/services/noticeDeadlinePlannerService.test.js src/services/noticeDeadlinePlannerStorage.test.js src/services/noticeDeadlineScenarios.test.js src/pages/NoticeDeadlinePlannerPage.test.jsx
   npm run lint
   npm run lint:security
   npm run build
   ```
