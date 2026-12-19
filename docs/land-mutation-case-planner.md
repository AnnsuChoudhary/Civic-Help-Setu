# Land Mutation Delay & Revenue Record Correction Case Planner (#3808)

A state-aware civic workflow for distinguishing land mutation, cadastral map correction, and civil title disputes; separating Central, State, and Local revenue rules with dated official sources; generating pathway document checklists and printable case summaries; tracking application references, notices, responses, and appeal milestones manually; and managing source-expiry warnings and a human verification queue.

## Routes & Key Files

- **Routes**: `/land-mutation-planner`, `/mutation-case-planner`, `/revenue-record-correction` (registered in `src/App.jsx` and `src/utils/diagnostics.js`)
- **Data, Multilingual Copy & Edge-Case Fixtures**: `src/data/landMutationCaseData.js`
- **Domain Service & Audit Store**: `src/services/landMutationCaseService.js`
- **Consent-Gated Local Storage**: `src/services/landMutationCaseStorage.js` (allowlisted as `chs_land_mutation_planner_v1` in `src/services/sensitiveStorageGuardService.js`)
- **Workspace UI & Print/Low-Bandwidth Styles**: `src/pages/LandMutationCasePlannerPage.jsx`, `src/pages/LandMutationCasePlannerPage.css`
- **Tests**:
  - `src/services/landMutationCaseService.test.js`
  - `src/services/landMutationCaseStorage.test.js`
  - `src/pages/LandMutationCasePlannerPage.test.jsx`

## Architecture & Authoritative Guardrails

1. **Three-Tier Rule Separation (`CENTRAL`, `STATE`, `LOCAL`)**
   - `buildLayeredCasePlan()` strictly separates Central jurisprudence/guidelines (`RULE_SCOPE_TIER.CENTRAL`), State Land Revenue Codes (`RULE_SCOPE_TIER.STATE`), and District/Tehsil Local Procedures (`RULE_SCOPE_TIER.LOCAL`).
   - Every rule carries `authority`, `geography`, `effectivePeriod` (`effectiveDate`, `lastVerifiedAt`, `expiresAt`, `supersededBy`, `supersedes`), and `officialSource` (`citation`, `publisher`, `url`, `linkHealth`).
2. **Dated Official-Source & Non-Inference Rule**
   - `evaluateRuleAuthoritativeStatus()` and `projectSafeRuleView()` verify `safeHttpUrl(url)`, `effectiveDate`, `lastVerifiedAt`, `STALE_VERIFICATION_DAYS` (90 days), `linkHealth`, `lifecycleStatus`, and `conflictsWith`.
   - No eligibility, statutory deadline, fee, or appeal window is exposed when a rule is `STALE`, `STALE_LINK`, `CONFLICTING`, `INCOMPLETE`, `UNVERIFIED`, `CHANGED_SUPERSEDED`, or missing for the selected state. Unverified fields explicitly show `UNAVAILABLE` / `UNKNOWN` and set `humanVerificationRequired = true`.
3. **Mutation vs. Map Correction vs. Title Dispute**
   - `classifyLandCase()` distinguishes `UNDISPUTED_MUTATION`, `CONTESTED_MUTATION`, `MAP_CORRECTION` (Naksha / FMB / Tippan), and `TITLE_DISPUTE` (Civil Court / DLSA referral), paired with a persistent banner stating that this tool provides **informational guidance only** — not official portal submission or legal advice.
4. **Manual Case Tracking, Printable Summaries & Human Review Queue**
   - Users can log masked application references, notices, responses, hearing/appeal milestones, and private local notes, then print or download `.md` / `.json` summaries.
   - The Human Review Queue supports `CORRECTION`, `CONFLICT`, `STALE_SOURCE`, `BROKEN_LINK`, and `MISSING_RULE` reports with duplicate detection, role-gated resolution (`reviewer`, `moderator`, `archivist`, `admin`), mandatory written rationale, and immutable `auditHistory`.
5. **Privacy, Accessibility & Low-Bandwidth Support**
   - `validateNoCredentialsOrSensitivePII()` blocks OTPs, passwords, PINs, Aadhaar, PAN, Voter ID, Passport, phone numbers, email addresses, IFSC codes, and JWT/bearer tokens.
   - Browser persistence requires explicit opt-in consent and supports full purge on withdrawal.
   - Supports `en`, `hi`, `bn`, and `ta`, Plain-Language Mode, keyboard tab navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), print CSS, and a text-first Low-Bandwidth Mode that works offline with cached fixtures.

## Maintainer Verification

```bash
npx vitest run src/services/landMutationCaseService.test.js src/services/landMutationCaseStorage.test.js src/pages/LandMutationCasePlannerPage.test.jsx
npm run lint:security
npm run contracts:check
npm run build
```
