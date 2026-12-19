# Public Examination Accommodation Request and Appeal Journey Planner (#3833)

## Overview
The **Public Examination Accommodation Request and Appeal Journey Planner** provides a jurisdiction-aware, privacy-first workflow for exam-board rules on **scribes/readers**, **compensatory (extra) time**, **assistive devices**, and **accessible examination centres**, together with a 5-stage request/decision/appeal journey, document checklists, device-only private progress tracking, printable request & evidence summaries, and a human-moderated community correction queue.

## Architecture & Data Model
- **Data structures** (`src/data/examAccommodationData.js`):
  - `EXAM_AUTHORITIES`: Normalized authority records with `id`, `name`, `shortName`, `jurisdiction` (`level`, `country`, `state`, `examBoard`), `officialPortalUrl`, `grievancePortalUrl`, `lastVerifiedAt`, and `coverageStatus`.
  - `EXAM_ACCOMMODATION_RULES`: Jurisdiction- and exam-year-scoped rules linking `authorityId`, `examYear`, `effectiveFrom`, `effectiveTo`, `serviceType`, `feeRule`, `procedureSteps`, `documentChecklist`, `appealProcedure`, `officialSource` (`title`, `url`, `circularRef`, `publishedDate`, `verifiedAt`), `changedNotice`, `conflictGroupId`, `staleLink`, and `unavailableFields`.
  - `OFFICIAL_CORRECTION_HISTORY`: Auditable log of historical rule updates, changed notices, and stale-link flags.
- **Domain logic** (`src/services/examAccommodationService.js`):
  - `evaluateRuleProvenanceAndStatus`: Classifies rules into `verified`, `changed_notice`, `expired` (>180 days since verification or past `effectiveTo`), `conflicting`, `stale_link`, or `unavailable`.
  - `deduplicateRules` & `detectDuplicateCorrection`: Prevents duplicate official entries and blocks duplicate pending community reports (`409 duplicate_report`).
  - `detectConflictingRules`: Flags divergences between baseline DEPwD national guidelines and state board circulars.
  - `formatPrintableRequestSummary` & `buildLowBandwidthDirectoryText`: Deterministic, markup-free plain-text summaries for printing and 2G/low-bandwidth viewing.
- **Multilingual UI** (`src/data/examAccommodationMessages.js`):
  - Supports `en`, `hi`, `bn`, and `ta` via `LanguageContext`, showing a transparent fallback banner whenever UI keys or official circular texts remain in English.
- **Privacy-by-Default & Device-Only Storage** (`src/services/examAccommodationStorage.js`):
  - Allowlisted in `src/services/sensitiveStorageGuardService.js` under `chs_exam_accommodation_tracker_v1` with `consentRequired: true`.
  - Actively rejects OTPs, passwords, Aadhaar, PAN, phone numbers, emails, roll/admit-card numbers, and clinical diagnoses in search, private tracker notes, URLs, and community reports.

## Official vs Community Separation & Human Verification Queue
- Official verified rules live in `EXAM_ACCOMMODATION_RULES`.
- Community submissions go to `POST /api/exam-accommodation-planner` (`examAccommodationReports` collection) with `status: "pending_review"` and an append-only `auditHistory`.
- Moderators review reports in `Admin.jsx` (`ExamAccommodationVerificationQueue`) via `GET /api/exam-accommodation-planner?view=moderation` and `PATCH /api/exam-accommodation-planner` (`approved`, `rejected`, `needs_source`, `resolved`), appending every review action to `auditHistory`.

## Non-Guarantee Boundary
Civic Help Setu **never guarantees** eligibility, scribe approval, compensatory time, fee waivers, medical certification, legal outcomes, or accessible-centre availability.

## Running Automated Tests
```bash
npx vitest run src/services/examAccommodationService.test.js src/services/examAccommodationStorage.test.js src/pages/ExamAccommodationPlannerPage.test.jsx tests/exam-accommodation-planner-api.test.js
```
