# Community Budget Assembly Game: Build a Participatory Ward Budget (#3565)

An untimed, accessible, multi-round participatory budgeting practice game where players scrutinise fictional ward proposals, balance cost estimates and equity impact within limited funds, handle branching ward-sabha trade-offs, cast a non-identifying anonymous practice ballot, and inspect a transparent decision log.

> **Practice & Non-Determination Notice:** This module uses **100% synthetic scenarios**. Practice scores, equity metrics, and simulated ballot receipts are educational feedback only and are **never** a legal determination, scheme eligibility decision, or official municipal/engineering risk assessment.

---

## 1. Architecture Overview

### Route & Navigation Integration
- Registered via `src/learn/routes/community-budget-assembly.js`, auto-loaded by `src/learn/LearnRoutes.jsx` under `/learn/community-budget-assembly` and `/learn/community-budget-assembly/:scenarioId` without modifying `src/App.jsx`.
- Linked in `src/components/Navbar.jsx` (`nav.communityBudgetGame`) with active-route matching.

### Component & Module Map
- **Data Scenarios (`src/data/communityBudgetScenarios/`):**
  - `amritpur-ward-4-assembly.js` (Level 1: Foundation Assembly — ₹30 Lakh pool, 5 proposals)
  - `shastri-basti-equity-assembly.js` (Level 2: Equity & School Access — ₹28 Lakh pool, 5 proposals)
  - `lohia-nagar-tight-funds.js` (Level 3: Tight-Funds Trade-Offs — ₹22 Lakh pool, 6 proposals)
  - `index.js` (`COMMUNITY_BUDGET_SCENARIOS`, `SCENARIO_BY_ID`, `LEVEL_DEFINITIONS`, `PROPOSAL_CATEGORY_LABELS`)
- **Pure Game Engine (`src/services/communityBudgetGameService.js`):**
  - `validateScenario` / `validateAllScenarios`: schema, synthetic flag, overclaim guardrails, PII leak prevention, and rule provenance checks.
  - `computeProposalEquityScore` / `computeReferenceAllocation`: deterministic weighted equity scoring (`underservedReach` 35%, `accessibilityImpact` 30%, `publicSafetyNeed` 20%, `evidenceReliability` 15%).
  - `evaluateScrutinyRound`: Round 1 classification evaluation with rule citations.
  - `computeBudgetAllocation` / `moveProposalRank`: budget ceiling tracking, equity reach, unverified/stale flagging, and keyboard priority reordering.
  - `resolveActiveBranch` / `evaluateBranchDecision`: deterministic Round 3 ward-sabha branching based on Round 2 funding decisions.
  - `generateAnonymousBallotReceipt` / `evaluateAnonymousBallot`: ephemeral non-identifying practice ballot slip (`ANON-SLIP-XXXXXXXX`) with zero identity linkage + PII/credential input scanner (`detectSensitiveInput`).
  - `buildTransparentDecisionLog` / `computeCompleteDebrief`: full round-by-round transparent decision log citing evidence IDs and rule versions.
  - `evaluateSourceFreshness`: flags unverified sources or references older than `180` days (`STALE_SOURCE_DAYS`).
  - `createGameTranslator` / `selectPlainOrStandard`: localisation-ready catalog with English fallback and Plain Language Mode.
- **Consent-Gated Storage (`src/services/communityBudgetStorage.js`):**
  - Allowlisted key `chs_community_budget_game_progress` registered in `src/services/sensitiveStorageGuardService.js` (`consentRequired: true`).
  - Zero `localStorage` writes occur until explicit consent is granted.
  - Supports per-scenario reset (`resetScenarioProgress`) and full deletion + consent revocation (`revokeConsentAndDeleteProgress`).
- **UI Page & Components (`src/pages/CommunityBudgetGamePage.jsx` + `src/components/communityBudget/`):**
  - `BudgetScrutinyStage`: Round 1 proposal cost & evidence scrutiny.
  - `BudgetAllocationStage`: Round 2 keyboard-accessible ranking (`Move up`, `Move down`, rank `<select>`) and limited-funds selection.
  - `BudgetBranchStage`: Round 3 deterministic branching assembly trade-off.
  - `AnonymousBallotStage`: Round 4 non-identifying anonymous ballot simulation, reason tags, PII-guarded rationale, and live decision-log preview.
  - `BudgetDebriefPanel`: Round 5 untimed, non-competitive reflection debrief and full Transparent Decision Log.
  - `BudgetProvenancePanel`: Jurisdiction, `sourceVersion`, `effectiveDate`, `lastVerifiedOn`, stale (>180d) warnings, and unverified content flags.

---

## 2. Data Model & Schema

Each scenario module must export an object satisfying `validateScenario(scenario)`:

| Field | Type | Rules |
| --- | --- | --- |
| `id`, `slug` | `string` | Unique identifier and URL slug |
| `level`, `levelLabel` | `number`, `string` | Positive integer level and display badge |
| `synthetic` | `boolean` | Must be `true` |
| `fictionalWard`, `jurisdiction` | `string` | Clearly fictional ward name and practice jurisdiction |
| `budgetLakhs` | `number` | Positive ward budget ceiling |
| `ruleSources` | `Array<RuleSource>` | Requires `id`, `title`, `jurisdiction`, `sourceVersion`, `effectiveDate` (`YYYY-MM-DD`), `lastVerifiedOn` (`YYYY-MM-DD`), `verified` (`boolean`) |
| `proposals` | `Array<Proposal>` | At least 4 proposals across valid categories; `underservedReach`, `accessibilityImpact`, `publicSafetyNeed` in `1..5`; positive `estimatedCostLakhs` & `beneficiaryHouseholds`; valid `ruleSourceId` |
| `scrutinyItems` | `Array<ScrutinyItem>` | At least 3 items; `expectedClassification` in `eligible_verified \| needs_verification \| stale_cost_estimate`; valid `proposalId` & `ruleSourceId` |
| `branchRules` | `Array<BranchRule>` | At least 2 rules including a `condition: { type: 'default' }` fallback and cited `options` |
| `reasonTags`, `hints` | `Array`, `object` | Decision-log reason tags and stage-keyed hint arrays |

---

## 3. Content Review & Safety Checklist

Before adding or modifying a scenario:
1. **Synthetic Only:** Use invented ward names, proposals, and rounded budgets. Never request or embed Aadhaar, PAN, OTPs, passwords, or bank/UPI details.
2. **Non-Determination Framing:** Keep clear educational disclaimers; never frame scores as legal eligibility or official municipal approval.
3. **Traceable Provenance:** Populate `jurisdiction`, `sourceVersion`, `effectiveDate`, and `lastVerifiedOn` for every rule source. Set `verified: false` and `staleNote` for any unverified or >180-day reference.
4. **Plain Language:** Supply `plainTitle`, `plainSummary`, `plainPrompt`, and `plainDetail` alongside standard text.
5. **Accessibility:** Keep all actions keyboard-operable (never drag-only), preserve a single `<h1>`, move focus to `#cb-stage-heading` on stage transitions, include `aria-live` announcements, and honour `prefers-reduced-motion`.

---

## 4. Running Tests

```bash
npx vitest run \
  src/data/communityBudgetScenarios.test.js \
  src/services/communityBudgetGameService.test.js \
  src/services/communityBudgetStorage.test.js \
  src/pages/CommunityBudgetGamePage.test.jsx
```
