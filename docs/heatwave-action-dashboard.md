# Heatwave Relief, Cooling-Shelter and Worker Protection Action Dashboard (#3813)

## Overview
A jurisdiction-aware civic action dashboard for official heat alerts, cooling centres, potable water & ORS points, outdoor worker protection advisories, community facility correction reports, stale-data alerts, private case milestones, and human-moderated review queues.

## Architecture & Files
- **Domain Model & Fixtures**: [`src/data/heatwaveActionDashboardData.js`](../src/data/heatwaveActionDashboardData.js)
  - Models `authority`, `geography` (`state`, `district`, `wardOrZone`), `serviceCategory` (`heat_alert`, `cooling_centre`, `water_point`, `worker_advisory`), `officialSourceUrl`, and `effectivePeriod` (`publicationDate`, `effectiveFrom`, `effectiveUntil`, `verificationDate`, `stalenessThresholdDays`).
  - Includes multi-jurisdiction fixtures (`UP-LUCKNOW`, `GJ-AHMEDABAD`, `DL-NEWDELHI`, `MH-NAGPUR`, and sparse/unavailable `OD-SAMBALPUR`) plus edge-case fixtures for stale records, expired records, incomplete records, and conflicting official bulletins.
  - Includes multilingual copy (`en`, `hi`, `ta`, `bn`), plain-language steps, glossary, and role-specific checklists (`outdoor_worker`, `employer_supervisor`, `vulnerable_resident`, `civic_responder`).
- **Consent-Gated Storage Adapter**: [`src/services/heatwaveActionStorage.js`](../src/services/heatwaveActionStorage.js)
  - Registered under `chs_heatwave_action_dashboard_v1` in [`src/services/sensitiveStorageGuardService.js`](../src/services/sensitiveStorageGuardService.js).
  - Performs zero browser storage writes without explicit user consent and routes all writes through `safeStorageWrite`.
- **Workflow & Verification Service**: [`src/services/heatwaveActionDashboardService.js`](../src/services/heatwaveActionDashboardService.js)
  - `evaluateRecordTrustStatus` & `detectStaleAndConflictingRecords` flag `stale`, `expired`, `incomplete`, `conflicting`, `unknown`, and `unavailable` entries.
  - `evaluateClaimWithoutInference` strictly refuses to infer eligibility, deadlines, amounts, or legal outcomes without a current, non-conflicting authoritative source.
  - `submitFacilityCorrectionReport` enforces zero-PII / zero-credential validation, duplicate detection, and privacy-by-default (`visibility: 'private'`) until explicitly shared and approved by a human moderator.
  - `getHumanReviewQueue` & `processReviewQueueDecision` handle corrections, duplicates, source conflicts, and stale/incomplete entries with an immutable `auditHistory` log.
  - `addCaseMilestone` & `exportChronology` maintain private user milestones and generate downloadable JSON or plain-text chronologies.
- **Accessible UI**: [`src/pages/HeatwaveActionDashboardPage.jsx`](../src/pages/HeatwaveActionDashboardPage.jsx) & [`src/pages/HeatwaveActionDashboardPage.css`](../src/pages/HeatwaveActionDashboardPage.css)
  - Route: `/heatwave-action-dashboard` registered in `src/App.jsx`, `src/components/Navbar.jsx`, and `src/utils/diagnostics.js`.
  - Features skip links, ARIA tablist with `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation, `aria-live="polite"` status announcements, language selector, and low-bandwidth text-first mode.

## Privacy & Non-Inference Guarantees
1. **No Sensitive Data or Credentials**: Rejects Aadhaar, PAN, personal phone numbers, emails, OTPs, passwords, and bearer tokens across reports, milestones, and moderation rationales.
2. **Private by Default**: Community reports and case milestones remain private unless explicitly shared and approved through human moderation.
3. **Never Infer**: Missing or outdated statutory fields return explicit `unavailable`, `unknown`, `stale`, `expired`, or `conflicting` statuses.

## Verification
- Service unit & edge-case tests: `src/services/heatwaveActionDashboardService.test.js`
- UI & accessibility tests: `src/pages/HeatwaveActionDashboardPage.test.jsx`
