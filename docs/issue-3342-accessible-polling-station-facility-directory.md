# Accessible Polling Station Facility Verification Directory (`#3342`)

## Overview
- **Issue**: `#3342` — `[NSOC26][level2][feature] Accessible Polling Station Facility Verification Directory`
- **Service Module**: `src/services/issue3342AccessiblePollingStationDirectoryService.js`
- **Test Suite**: `src/services/issue3342AccessiblePollingStationDirectoryService.test.js`

## Acceptance Criteria Coverage
1. **Import Published ECI/CEO/DEO Facility Information with Source Timestamps**:
   - `validateOfficialFacilityRecord()` and `importOfficialFacilityRecords()` ingest polling-station Assured Minimum Facilities (AMF) datasets (`ramp`, `accessible_toilet`, `signage`, `assistance_arrangement`, `wheelchair`, `drinking_water`, `shaded_seating`, `braille_and_tactile`, `parking_drop_off`, `communication_support`) from verified `ECI`, `CEO`, and `DEO` authorities.
   - Enforces strictly HTTPS `.gov.in` / `.nic.in` `officialSourceUrl` values (`isValidOfficialGovUrl()`), `sourceDatasetId`, valid ISO-8601 `sourceTimestamp` (`isValidIsoTimestamp()`), 90-day freshness evaluation (`evaluateSourceFreshness()`), and timestamp precedence so older snapshots never overwrite newer official listings.
2. **Distinguish Officially Listed Facilities from Citizen-Submitted Observations**:
   - `getPollingStationDirectoryEntry()` and `queryPollingStationDirectory()` keep `officialRecord` (`provenance: 'OFFICIAL_SOURCE'`) strictly separated from `citizenObservations` (`provenance: 'CITIZEN_OBSERVATION'`), with distinct provenance badges and discrepancy flagging (`discrepancySummary`) rather than merging citizen reports into official facility truth.
   - `validateOfficialFacilityRecord()` rejects any official import attempt containing `citizenObservations` or `CITIZEN_OBSERVATION` provenance.
3. **Correction/Reporting Workflow with Moderation and Privacy Safeguards**:
   - `submitFacilityCorrectionReport()` validates station references, facility categories, report types, real observation dates, and neutral infrastructure descriptions, holding all new submissions in `SUBMITTED_PENDING_MODERATION` (`isPubliclyVisible: false`).
   - `moderateFacilityReport()` enforces authorized `MODERATOR_ROLES` (`DEO_DATA_MODERATOR`, `CEO_ACCESSIBILITY_NODAL`, `CIVIC_DIRECTORY_MODERATOR`), deterministic `ALLOWED_MODERATION_TRANSITIONS`, rationale checks for rejections/escalations, immutable `auditTrail` entries, and official escalation links (`getOfficialAccessibilityChannels()`).
4. **Never Expose Voter Identities or Infer a Person's Disability**:
   - `ISSUE_3342_METADATA` (`exposesVoterIdentities: false`, `infersPersonDisability: false`) and `enforcePrivacyAndNonDisabilityInference()` reject voter/reporter identity fields (`epicNumber`, `voterName`, `serialNumberInRoll`, `aadhaar`, `pan`, `phone`, `email`, `reporterName`, `userId`, etc.) and PII text patterns, as well as any disability-inference fields (`inferredDisability`, `disabilityType`, `udidNumber`, `medicalDiagnosis`, `benchmarkDisabilityPercent`, etc.) or person-disability attributions across imports, submissions, moderation notes, and query filters.
   - `exportDirectoryJson()`, `exportDirectoryCsv()`, and `buildPrintablePollingDirectoryHtml()` enforce formula-injection safety and XSS escaping (`escapeHtml`).

## Verification
```bash
npx vitest run src/services/issue3342AccessiblePollingStationDirectoryService.test.js
npx eslint src/services/issue3342AccessiblePollingStationDirectoryService.js src/services/issue3342AccessiblePollingStationDirectoryService.test.js
npm run lint:security
npm run build
```
