# Road-safety blackspot audit recommendation and remedial-work completion explorer (#3198)

Route: `/learn/workspaces/road-safety-blackspot-audit-explorer`. Definition: `src/data/recordWorkspaces/road-safety-blackspot-audit-explorer.js`. Tests: `src/data/recordWorkspaceTests/road-safety-blackspot-audit-explorer.test.jsx`.

## Purpose and scope
Existing roadwork schedules and traffic-challan appeals do not track road-safety audit recommendations. This explorer creates a public-record workspace for officially published blackspot assessments, engineering recommendations, road-owning agency handovers, sanction/work-order progression, and authority post-work reviews, while keeping community observations in a separate channel and suppressing personal crash victim information.

## Records
- **Published blackspot assessment** (`blackspot`): unique `blackspotKey`, official junction name, official blackspot code, road classification, district/State, chainage or landmark, map geometry (`point`, `corridor`, or `polygon` with WGS-84 coordinates and length/influence radius), audit publication date, issuing agency, audit reference, published engineering risk factors, aggregate study window, responsible road owner, effective date, portal URL/citation, online check date, and a private note excluded from exports.
- **Engineering audit recommendation** (`recommendation`): linked by `blackspotKey`, `recCode`, engineering measure category, recommended engineering change, audit priority, assigned road owner, effective handover date, transfer reference, and audit page/clause citation.
- **Sanction and remedial work record** (`workOrder`): linked by `blackspotKey` and `linkedRecCode`, sanction/tender/work-order reference, remedial work stage (`recommended_only`, `sanctioned`, `tendered`, `awarded`, `in_progress`, `physically_completed`, `halted_or_dropped`, `unverified`), executing road owner, sanctioned amount, milestone dates (`sanctionedOn`, `tenderPublishedOn`, `awardedOn`, `workStartedOn`, `targetCompletionOn`, `completedOn`, `stageUpdatedOn`), completion evidence reference, and source URL.
- **Post-work review record** (`postWorkReview`): linked by `blackspotKey` and `linkedWorkRef`, reviewing authority category, authority name, review publication date, published evidence reference, review outcome, published findings summary, and observation window.
- **Community observation** (`communityObservation`): separate channel (`communityReport`, `localSurvey`) linked by `blackspotKey`, observation date, road condition category, comparison against claimed completion, optional coordinates, non-personal description, and a private note excluded from exports.

## What it works out
- **Duplicate junctions and orphan links**: detects conflicting entries under one `blackspotKey`, flags same-name/district junctions and duplicate official blackspot codes split across keys, flags spatially overlapping coordinates within `250 m` via Haversine distance, and identifies unlinked child records.
- **Road-owner changes**: builds a chronological ownership handover chain from `ownerEffectiveOn` and `sanctionedOn` dates, flags missing handover dates or same-date conflicts, and highlights open work orders still assigned to a prior road owner.
- **Map geometry checks**: checks partial coordinates, `(0, 0)` placeholders, coordinates outside typical India bounds (`6..38 N, 68..98 E`), corridor start/end chord lengths against declared corridor lengths, polygon radius completeness, and distance of community observations from the indexed junction.
- **Work-stage transitions and completion evidence**: enforces sanction/work references for active stages, completion date and completion evidence references for `physically_completed`, chronological milestone date ordering, valid stage transitions across `ALLOWED_WORK_TRANSITIONS` (flagging skipped stages and backward regressions), overdue targets, and unacted audit recommendations.
- **Authority-gated post-work review status**: grants a `reviewed` status only when a competent authority (`morth`, `nhai_safety`, `state_pwd_audit`, `state_rsc`, `district_rsc`, `empanelled_auditor`, `other_authority`) publishes dated evidence via official provenance for a documented `physically_completed` work on or after its completion date.
- **Channel separation and privacy-safe display**: keeps community observations separate from engineering audit findings, blocks Aadhaar/PAN/phone/email/IFSC at input, flags victim-identifying text (names, FIR/MLC/PMR/UHID/IPD/OPD refs, driving licences, vehicle registration plates), suppresses flagged text in `buildPublicSummary()`, strips photo EXIF/GPS metadata, and excludes private notes from packets.

## Sources (checked 2026-12-19)
- Ministry of Road Transport and Highways (`https://morth.nic.in/`): blackspot identification criteria, Road Safety Audit guidelines, and engineering rectification circulars.
- National Highways Authority of India (`https://nhai.gov.in/`): National Highway blackspot rectification status and PIU safety corridor works.
- Parivahan Sewa / eDAR-iRAD (`https://parivahan.gov.in/`): national aggregate road-safety reporting frameworks.
- Central Public Procurement Portal (`https://eprocure.gov.in/`): published highway and municipal safety work tenders and awards.
- India Code (`https://indiacode.gov.in/`): Motor Vehicles Act, 1988 (section 198A) and Right to Information Act, 2005.
- CPGRAMS (`https://pgportal.gov.in/`): public grievance submission for central road-owning agencies.

## Limits
This explorer organises published public records and separate community observations entered by the user. It does not perform site engineering inspections, certify road safety, or replace a certified Road Safety Auditor's report.
