# Public Hearing Notice & Citizen Objection Submission Readiness Hub (#3811)

A jurisdiction-aware civic readiness hub for inspecting official public hearing notices, verifying publication/effective/verification dates, tracking amendment history, drafting grounded citizen objections, logging masked proofs of submission, managing private case milestones with downloadable chronologies, and reviewing community corrections and conflicts.

## Routes & Key Files

- **Routes**: `/public-hearing-objection-hub`, `/objection-readiness-hub` (registered in `src/App.jsx`)
- **Data, Fixtures & Multilingual Content**: `src/data/publicHearingObjectionData.js`
- **Domain Service & Audit Store**: `src/services/publicHearingObjectionService.js`
- **Consent-Gated Local Storage**: `src/services/publicHearingObjectionStorage.js` (allowlisted as `chs_public_hearing_objection_v1` in `src/services/sensitiveStorageGuardService.js`)
- **Workspace UI & Styles**: `src/pages/PublicHearingObjectionHubPage.jsx`, `src/pages/PublicHearingObjectionHubPage.css`
- **Tests**:
  - `src/services/publicHearingObjectionService.test.js`
  - `src/services/publicHearingObjectionStorage.test.js`
  - `src/pages/PublicHearingObjectionHubPage.test.jsx`

## Data Model & Authoritative Guardrails

1. **Explicit Authority, Geography, Service Category & Effective Period**
   - Every official notice explicitly models `authority` (`name`, `level`, `department`, `statutoryMandate`, `submissionChannel`), `geography` (`jurisdictionLevel`, `jurisdictionCode`, `state`, `district`, `localBody`), `serviceCategory`, and `effectivePeriod` (`publicationDate`, `effectiveFrom`, `effectiveTo`, `objectionDeadline`, `lastVerifiedAt`).
   - Official source URLs are validated with `safeHttpUrl()` (`http:` / `https:` only, no embedded credentials).
2. **Non-Inference Rule**
   - `evaluateNoticeAuthoritativeStatus()` never infers eligibility, deadlines, statutory fees, or legal outcomes when a notice is `STALE` (> 90 days since `lastVerifiedAt`), `CONFLICTING`, `INCOMPLETE`, `UNVERIFIED`, or `HISTORICAL`/`SUPERSEDED`. Missing or unconfirmed items explicitly display `UNKNOWN` or `UNAVAILABLE`.
3. **Official Records vs. Community Observations**
   - Community observations carry `recordKind: 'COMMUNITY_OBSERVATION'` and are never returned by `queryOfficialNotices()` or allowed to override official deadlines/venues.
   - All newly created user observations default to `visibility: 'PRIVATE'` and are only submitted to `SHARED_PENDING_MODERATION` when explicitly shared by the creator. Public display requires moderator approval (`MODERATED_PUBLIC`).
4. **Human Review Queue & Audit History**
   - Supports `CORRECTION`, `CONFLICT`, `OUTDATED_ENTRY`, and `DUPLICATE_REPORT` queue items with deduplication of identical pending reports, role-gated resolution (`reviewer`, `moderator`, `archivist`, `admin`), mandatory written rationale, and an immutable timestamped `auditHistory`.
5. **Privacy & Zero-Credential Enforcement**
   - `validateNoCredentialsOrSensitivePII()` rejects Aadhaar, PAN, Voter ID, Passport, phone numbers, email addresses, IFSC codes, passwords, OTPs, and bearer/JWT tokens across drafts, submission proofs, milestones, observations, and review queue submissions.
   - Browser persistence requires explicit opt-in consent and supports full purge on consent withdrawal.
6. **Accessibility, Multilingual & Low-Bandwidth Mode**
   - Supports English (`en`), Hindi (`hi`), Bengali (`bn`), and Tamil (`ta`), plain-language toggle, keyboard tab navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), ARIA live announcements, screen-reader labels, and a text-first Low-Bandwidth Mode that works offline with cached fixtures.

## Verification

```bash
npx vitest run src/services/publicHearingObjectionService.test.js src/services/publicHearingObjectionStorage.test.js src/pages/PublicHearingObjectionHubPage.test.jsx
npm run lint
npm run lint:security
npm run contracts:check
npm run build
```
