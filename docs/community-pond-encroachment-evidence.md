# Community Pond Encroachment Complaint Evidence & Restoration Follow-Up (#6088)

## Overview
Provides a resident-facing, independent civic-information workspace to organize public pond records, authority-specific evidence checklists, dated factual observations, freshness warnings, and a redacted printable follow-up summary. Civic Help Setu does **not** impersonate a government authority, file complaints, display live case status, issue legal determinations, or guarantee restoration outcomes.

## Non-Duplication & Integration with Existing Workspaces
Before building this feature, existing waterbody and encroachment modules were reviewed:
- `/waterbody-restoration` (`WaterbodyRestorationWorkspace.jsx`, #1442): restoration work-plan milestones (`inlet_cleanup`, `desilting`, `water_testing`, `boundary_protection`), plus embedded `LakeReview` (#6248) and `WetlandReview` (#3845).
- `/waterbody-safety-directory` (`WaterbodySafetyDirectoryWorkspace.jsx`, #4903): recreation safety notices and seasonal access restrictions.
- `src/data/international-support/issue-5227-urban-lake-encroachment-monitor.js` (#5227): urban lake encroachment guidance module.
- `src/services/encroachmentInspectionEvidenceService.js` (#2786): pure inspection-side CV metadata engine with no citizen UI.

This workspace adds the distinct **community pond encroachment complaint evidence packet & follow-up chronology** flow and links directly to `/waterbody-restoration`, `/waterbody-safety-directory`, `/grievance-department-routing`, and `/rti-draft` rather than duplicating them.

## Architecture
- **Data Model & Synthetic Fixtures**: `src/data/communityPondEncroachmentData.js`
  - Jurisdiction tiers: `national`, `state`, `district`, `municipal`, `agency`
  - Authoritative national root portals only (`pgportal.gov.in`, `rtionline.gov.in`, `moef.gov.in`, `jalshakti-dowr.gov.in`, `wetlandsofindia.org`, `cpcb.nic.in`, `greentribunal.gov.in`).
  - Illustrative local examples carry `isSynthetic: true` and `watermark: 'SYNTH-CIVIC-SETU-v1'`.
- **Pure Domain Engine**: `src/services/communityPondEncroachmentService.js`
  - Reuses `sanitizePlainText`, `safeHttpUrl` (`src/utils/safeContent.js`), `minimizeForExternal` (`src/utils/dataMinimization.js`), and `requirePermission` (`src/services/accessControl.js`).
  - Validates source URLs (blocks non-HTTP(S), URL shorteners, IP literals), dates, required provenance fields, and rejects prohibited PII/credentials, exact GPS coordinates, guaranteed-outcome claims, and unsupported health claims.
  - Evaluates freshness against a 90-day staleness threshold (`verified`, `stale`, `expired`, `conflicting`, `incomplete`, `unavailable`, `superseded`, `unverified`).
  - Detects duplicate public records (reference code, URL + topic, title/authority similarity) and duplicate observations.
  - Separates checklists and records strictly by jurisdiction tier.
  - Preserves append-only `versionHistory` and audit trail entries via `createPondGovernanceEngine`.
- **Consent-Gated Storage**: `src/services/communityPondEncroachmentStorage.js`
  - Uses allowlisted key `chs_pond_encroachment_v1` in `src/services/sensitiveStorageGuardService.js`.
  - Isolated per `actorId`, consent-gated, blocks PII and exact GPS coordinates, and supports schema migration and immediate clearing.
- **UI Components**:
  - `src/pages/CommunityPondEncroachmentPage.jsx` + `CommunityPondEncroachmentPage.css`
  - `src/components/pondEncroachment/PondBadges.jsx`
  - `src/components/pondEncroachment/PublicRecordCard.jsx`
  - `src/components/pondEncroachment/EvidenceChronologyPanel.jsx`
  - `src/components/pondEncroachment/PrintableSummaryPanel.jsx`
  - `src/components/pondEncroachment/ReviewControlsPanel.jsx`

## Routes & Permissions
- Routes: `/community-pond-encroachment`, `/pond-encroachment-evidence`, `/pond-restoration-follow-up`
- Permissions (`src/services/accessControl.js`):
  - `pondEncroachment.flag`: `citizen`, `admin`
  - `pondEncroachment.review`: `admin`
  - `pondEncroachment.audit`: `admin`

## Verification & Rollback
Run:
```bash
npx vitest run src/services/communityPondEncroachmentService.test.js src/services/communityPondEncroachmentStorage.test.js src/pages/CommunityPondEncroachmentPage.test.jsx tests/community-pond-encroachment-regression.test.jsx
```
Rollback requires removing the feature files and reverting the small integration entries in `App.jsx`, `Navbar.jsx`, `Services.jsx`, `RouteMetadata.jsx`, `diagnostics.js`, `accessControl.js`, `sensitiveStorageGuardService.js`, and `src/locales/*.json`.
