# Public RTI Deadline, Transfer & First-Appeal Preparation Engine (#3809)

A jurisdiction-aware civic workflow for identifying competent Public Authorities (CPIO/SPIO/PIO/FAA/CIC/SIC), evaluating Section 6(3) transfers, Section 7(1)/7(3) response and additional-fee stages, and Section 19(1) First Appeal preparation, with focused Section 2(f) draft questions, appeal readiness checklists, private user-entered milestones with downloadable chronologies, separated community observations, and a human review queue with immutable audit history.

## Routes & Key Files

- **Routes**: `/rti-preparation-engine`, `/rti-first-appeal`, `/rti-workflow` (registered in `src/App.jsx` and `src/utils/diagnostics.js`)
- **Data, Fixtures & Multilingual Content**: `src/data/rtiPreparationEngineData.js`
- **Domain Service & Audit Store**: `src/services/rtiPreparationEngineService.js`
- **Consent-Gated Local Storage**: `src/services/rtiPreparationEngineStorage.js` (allowlisted as `chs_rti_prep_engine_v1` in `src/services/sensitiveStorageGuardService.js`)
- **Workspace UI & Styles**: `src/pages/RtiPreparationEnginePage.jsx`, `src/pages/RtiPreparationEnginePage.css`
- **Tests**:
  - `src/services/rtiPreparationEngineService.test.js`
  - `src/services/rtiPreparationEngineStorage.test.js`
  - `src/pages/RtiPreparationEnginePage.test.jsx`

## Data Model & Authoritative Guardrails

1. **Explicit Authority, Geography, Service Category & Effective Period**
   - Every official rule and directory record explicitly models `authority` (`authorityType`, `name`, `code`, `statutoryMandate`, `filingChannel`, `helpline`, and `pioDesignation` / `faaDesignation`), `geography` (`jurisdictionLevel`, `jurisdictionCode`, `state`, `district`, `localBody`), `serviceCategory`, and `effectivePeriod` (`publicationDate`, `effectiveFrom`, `effectiveTo`, `lastVerifiedAt`, `supersededBy`, `supersedes`).
   - Official source URLs are validated with `safeHttpUrl()` (`http:` / `https:` only, no embedded credentials).
2. **Strict Non-Inference Rule**
   - `evaluateRecordAuthoritativeStatus()` and `evaluateRtiWorkflowStage()` never infer eligibility (e.g., Section 7(5) BPL fee exemption or 48-hour Life & Liberty urgency), deadlines, fee amounts, or legal outcomes when a source is `STALE` (> 90 days since `lastVerifiedAt`), `CONFLICTING`, `INCOMPLETE`, `UNVERIFIED`, `HISTORICAL`, `SUPERSEDED`, `FUTURE_EFFECTIVE`, or absent for the selected state/authority scope.
   - Missing, unverified, or conflicting values explicitly display `UNKNOWN`, `UNAVAILABLE`, or `CONFLICTING` and never fall back to a guessed default.
3. **Focused Draft Questions & First-Appeal Preparation**
   - `buildFocusedRtiDraft()` generates specific Section 2(f) record questions avoiding open-ended "why" queries, and `buildFirstAppealPreparation()` pairs the Section 19(1) appeal readiness checklist with non-official preparation drafts.
4. **Official Records vs. Community Observations**
   - Community observations carry `recordKind: 'COMMUNITY_OBSERVATION'` and are never returned by `queryOfficialRtiRules()` or `queryOfficialAuthorities()`, nor allowed to override statutory timelines or fees.
   - Newly submitted user observations default to `visibility: 'PRIVATE'` and remain private unless explicitly shared (`SHARED_PENDING_MODERATION`) and approved by a moderator (`MODERATED_PUBLIC`).
5. **Human Review Queue & Audit History**
   - Supports `CORRECTION`, `CONFLICT`, `OUTDATED_ENTRY`, and `DUPLICATE_REPORT` queue items with duplicate detection on pending reports, role-gated resolution (`reviewer`, `moderator`, `archivist`, `admin`), mandatory written rationale, target metadata updates, and an immutable timestamped `auditHistory`.
6. **Privacy & Zero-Credential Enforcement**
   - `validateNoCredentialsOrSensitivePII()` rejects Aadhaar, PAN, Voter ID, Passport, phone numbers, email addresses, IFSC codes, passwords, OTPs, and bearer/JWT tokens across draft inputs, milestones, observations, and review queue submissions.
   - Browser persistence requires explicit opt-in consent and supports full purge on consent withdrawal.
7. **Accessibility, Multilingual & Low-Bandwidth Mode**
   - Supports English (`en`), Hindi (`hi`), Bengali (`bn`), and Tamil (`ta`), plain-language toggle, keyboard tab navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), screen-reader labels, ARIA live announcements, and a text-first Low-Bandwidth Mode that works offline with cached fixtures.

## Verification

```bash
npx vitest run src/services/rtiPreparationEngineService.test.js src/services/rtiPreparationEngineStorage.test.js src/pages/RtiPreparationEnginePage.test.jsx
npx eslint src/data/rtiPreparationEngineData.js src/services/rtiPreparationEngineService.js src/services/rtiPreparationEngineStorage.js src/pages/RtiPreparationEnginePage.jsx
npx eslint -c eslint.security.config.js --max-warnings 0 src/data/rtiPreparationEngineData.js src/services/rtiPreparationEngineService.js src/services/rtiPreparationEngineStorage.js src/pages/RtiPreparationEnginePage.jsx
npm run contracts:check
npm run build
```
