# Legal Services Authority Eligibility & Free-Legal-Aid Case Progress Guide (#3810)

A jurisdiction-aware civic workflow for inspecting official Legal Services Authority (NALSA, SLSA, DLSA, TLSC, HCLSC, SCLSC) eligibility categories, state income ceilings, DLSA/SLSA/TLSC office directories, plain-language application checklists, private case milestones with downloadable chronologies, separated community observations, and a human review queue with audit history.

## Routes & Key Files

- **Routes**: `/legal-aid-guide`, `/legal-services-authority`, `/free-legal-aid` (registered in `src/App.jsx` and `src/utils/diagnostics.js`)
- **Data, Fixtures & Multilingual Content**: `src/data/legalServicesAuthorityData.js`
- **Domain Service & Audit Store**: `src/services/legalServicesAuthorityService.js`
- **Consent-Gated Local Storage**: `src/services/legalServicesAuthorityStorage.js` (allowlisted as `chs_legal_aid_guide_v1` in `src/services/sensitiveStorageGuardService.js`)
- **Workspace UI & Styles**: `src/pages/LegalServicesAuthorityPage.jsx`, `src/pages/LegalServicesAuthorityPage.css`
- **Tests**:
  - `src/services/legalServicesAuthorityService.test.js`
  - `src/services/legalServicesAuthorityStorage.test.js`
  - `src/pages/LegalServicesAuthorityPage.test.jsx`

## Data Model & Authoritative Guardrails

1. **Explicit Authority, Geography, Service Category & Effective Period**
   - Every official rule and directory record explicitly models `authority` (`authorityType`, `name`, `code`, `statutoryMandate`, `officeLevel`, `applicationChannel`, `helpline`), `geography` (`jurisdictionLevel`, `jurisdictionCode`, `state`, `district`, `taluk`), `serviceCategory`, and `effectivePeriod` (`publicationDate`, `effectiveFrom`, `effectiveTo`, `lastVerifiedAt`, `supersededBy`, `supersedes`).
   - Official source URLs are validated with `safeHttpUrl()` (`http:` / `https:` only, no embedded credentials).
2. **Non-Inference Rule**
   - `evaluateRecordAuthoritativeStatus()` and `assessLegalAidEligibility()` never infer eligibility, deadlines, amounts, or legal outcomes when a record is `STALE` (> 90 days since `lastVerifiedAt`), `CONFLICTING`, `INCOMPLETE`, `UNVERIFIED`, `HISTORICAL`, `SUPERSEDED`, `FUTURE_EFFECTIVE`, or missing for the selected state.
   - Missing or unconfirmed values explicitly display `UNKNOWN`, `UNAVAILABLE`, or `CONFLICTING`.
3. **Official Records vs. Community Observations**
   - Community observations carry `recordKind: 'COMMUNITY_OBSERVATION'` and are never returned by `queryOfficialRules()` or `queryOfficialDirectory()`, nor allowed to override official eligibility rules or office details.
   - Newly submitted user observations default to `visibility: 'PRIVATE'` and remain private unless explicitly shared (`SHARED_PENDING_MODERATION`) and approved by a moderator (`MODERATED_PUBLIC`).
4. **Human Review Queue & Audit History**
   - Supports `CORRECTION`, `CONFLICT`, `OUTDATED_ENTRY`, and `DUPLICATE_REPORT` queue items with duplicate detection on pending reports, role-gated resolution (`reviewer`, `moderator`, `archivist`, `admin`), mandatory written rationale, automatic target verification updates, and an immutable timestamped `auditHistory`.
5. **Privacy & Zero-Credential Enforcement**
   - `validateNoCredentialsOrSensitivePII()` rejects Aadhaar, PAN, Voter ID, Passport, phone numbers, email addresses, IFSC codes, passwords, OTPs, and bearer/JWT tokens across milestones, observations, and review queue submissions.
   - Browser persistence requires explicit opt-in consent and supports full purge on consent withdrawal.
6. **Accessibility, Multilingual & Low-Bandwidth Mode**
   - Supports English (`en`), Hindi (`hi`), Bengali (`bn`), and Tamil (`ta`), plain-language toggle, keyboard tab navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), screen-reader labels, ARIA live announcements, and a text-first Low-Bandwidth Mode that works offline with cached fixtures.

## Verification

```bash
npx vitest run src/services/legalServicesAuthorityService.test.js src/services/legalServicesAuthorityStorage.test.js src/pages/LegalServicesAuthorityPage.test.jsx
npm run lint
npm run lint:security
npm run contracts:check
npm run build
```
