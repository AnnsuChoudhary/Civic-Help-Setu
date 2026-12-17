# Election Complaint Reference Number and Authority Follow-Up Tracker (`#3349`)

## Overview
- **Issue**: `#3349` — `[NSOC26][level2][feature] Election Complaint Reference Number and Authority Follow-Up Tracker`
- **Service Module**: `src/services/issue3349ElectionComplaintTrackerService.js`
- **Test Suite**: `src/services/issue3349ElectionComplaintTrackerService.test.js`

## Acceptance Criteria Coverage
1. **User-Entered Reference, Date, Authority & Next Follow-Up Date**:
   - `validateComplaintRecordInput()` and `resolveAuthorityInput()` support user-entered `referenceNumber`, `filedDate` (validated as real `YYYY-MM-DD` calendar dates), known or custom `authority`, and `nextFollowUpDate` (validated `>= filedDate`).
   - `computeFollowUpStatus()` and `getFollowUpScheduleSummary()` classify follow-up dates as `OVERDUE`, `DUE_TODAY`, `UPCOMING`, `UNSCHEDULED`, or `CLOSED`.
2. **Next-Stage Authority Routing**:
   - `getNextStageAuthorityGuidance()` maps each complaint category (`mcc_violation`, `electoral_roll_and_epic`, `polling_station_and_evm`, `paid_news_and_media`, `local_body_panchayat_municipal`, `criminal_intimidation_or_violence`, `general_election_grievance`) to its ordered administrative escalation path.
   - Distinguishes Election Commission of India (ECI) Parliamentary/Assembly/Electoral-Roll stages (including Section 24(a)/(b) Representation of the People Act, 1950 appeals: ERO -> DEO -> CEO) from State Election Commission (SEC) Panchayat/Municipal local-body elections (Articles 243K & 243ZA), and highlights `112` / `1930` for urgent intimidation or cyber-fraud cases.
3. **Official Complaint-Status Channels**:
   - `OFFICIAL_COMPLAINT_STATUS_CHANNELS` and `getOfficialStatusChannels()` link strictly to verified HTTPS `.gov.in` / `.nic.in` portals (including `https://voters.eci.gov.in`, `https://www.eci.gov.in`, `https://electoralsearch.eci.gov.in`, `https://cybercrime.gov.in`, `https://112.gov.in`, and State CEO portals) with 90-day freshness validation via `evaluateSourceFreshness()`.
   - Clearly indicates where unified online status lookup is available vs. where citizens must check via official mobile app (cVIGIL), Helpline `1950`, or District/State Election Commission offices.
4. **Local-Only Storage, Export & Delete**:
   - Records remain strictly local (`localOnlyByDefault: true`, `remoteUploadEnabled: false`) under `civic_election_complaint_tracker_v1` via `loadElectionComplaintTracker()`, `addElectionComplaintRecord()`, `updateElectionComplaintRecord()`, `deleteElectionComplaintRecord()`, and `clearAllElectionComplaintRecords()`.
   - Blocks/strips sensitive PII (`aadhaar`, `pan`, `phone`, `email`, `ifsc`, `otp`, `password`, `biometric`, `bankAccount`) and redacts PII patterns in notes.
   - Exports privacy-safe JSON (`exportElectionComplaintRecordsJson`), formula-injection-safe CSV (`exportElectionComplaintRecordsCsv`), and XSS-safe printable HTML (`buildPrintableElectionComplaintTrackerHtml`) with `[FILL OFFLINE]` placeholders.
5. **Explicit Non-Submission & Non-Escalation Guarantee**:
   - `NON_SUBMISSION_DISCLAIMER` and explicit flags (`savedLocallyOnly: true`, `submittedOfficially: false`, `escalatedOfficially: false`) are embedded in tracker metadata, record saves/updates, guidance outputs, exports, and printable summaries so saving a reference never implies filing or escalating a complaint.

## Verification
```bash
npx vitest run src/services/issue3349ElectionComplaintTrackerService.test.js
npx eslint src/services/issue3349ElectionComplaintTrackerService.js src/services/issue3349ElectionComplaintTrackerService.test.js
npm run lint:security
npm run build
```
