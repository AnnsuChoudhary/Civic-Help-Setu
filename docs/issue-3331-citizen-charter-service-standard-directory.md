# Citizen Charter Service-Standard and Responsible-Officer Directory (`#3331`)

## Overview
- **Issue**: `#3331` — `[NSOC26][level2][feature] Citizen Charter Service-Standard and Responsible-Officer Directory`
- **Domain**: `citizen-charter-service-standards-and-accountability`
- **Service Module**: [`src/services/issue3331CitizenCharterDirectoryService.js`](../src/services/issue3331CitizenCharterDirectoryService.js)
- **Test Suite**: [`src/services/issue3331CitizenCharterDirectoryService.test.js`](../src/services/issue3331CitizenCharterDirectoryService.test.js)

## Official Frameworks & Authoritative Portals
All charter document links and statutory verification references enforce HTTPS `.gov.in` / `.nic.in` endpoints via `isValidOfficialGovUrl()` with explicit `lastVerifiedAt` freshness evaluation:
- **DARPG Central Citizens' Charter Portal (Sevottam)**: `https://goicharters.nic.in` / `https://darpg.gov.in`
- **India Code (Central & State Acts Repository)**: `https://www.indiacode.nic.in`
- **CPGRAMS (Public Grievance Escalation)**: `https://pgportal.gov.in`
- **ServicePlus / State RTPS Portals**: `https://serviceonline.gov.in`, `https://edistrict.delhigovt.nic.in`, `https://aaplesarkar.mahaonline.gov.in`, `https://sakala.kar.nic.in`, `https://edistrict.up.gov.in`, `https://jansunwai.up.nic.in`

## Acceptance Criteria Coverage
1. **Index Charters by Department, Jurisdiction, and Service Category (Without Duplicating Individual Service Guides)**:
   - `buildCharterDirectoryIndexes()` and `queryCitizenCharterDirectory()` build deterministic indexes and filterable facets across `department`, `jurisdiction` (`central`, `state`, `ut`, `municipal`), and `serviceCategory`.
   - `inspectForGuideDuplication()` rejects any record containing individual service-guide fields (`stepByStepGuide`, `requiredDocumentsChecklist`, `feeScheduleDetails`, `eligibilityRules`, `applicationFormWalkthrough`), keeping only charter standards, responsible offices, review dates, and optional cross-reference keys (`serviceGuideReference`).
2. **Display Issuing Authority, Publication Date, Standard, and Official Document Link**:
   - `formatCharterDisplayRecord()`, `exportDirectoryJson()`, `exportDirectoryCsv()` (formula-injection protected), and `buildPrintableCharterDirectoryHtml()` (XSS-escaped) surface `issuingAuthority`, `publicationDate`, `reviewDate` / `validUntilDate`, `serviceStandards`, `responsibleOffice` (grievance, appellate, and nodal officer titles), and `officialDocumentLink`.
3. **Flag Expired, Missing, or Conflicting Charters for Human Review**:
   - `evaluateCharterReviewFlags()`, `detectCharterConflicts()`, and `scanDirectoryForHumanReview()` classify and queue issues into `expired` (`EXPIRED_CHARTER`, `STALE_SOURCE_VERIFICATION`), `missing` (`MISSING_CHARTER`, `MISSING_OFFICIAL_DOCUMENT_LINK`, `MISSING_PUBLICATION_DATE`, `MISSING_REVIEW_DATE`, `MISSING_SERVICE_STANDARDS`, `MISSING_RESPONSIBLE_OFFICE`), and `conflicting` (`CONFLICTING_SERVICE_STANDARD`, `CONFLICTING_RESPONSIBLE_OFFICE`, `CONFLICTING_STATUTORY_CLAIM`, `CONFLICTING_DOCUMENT_METADATA`, `UNSUPPORTED_STATUTORY_GUARANTEE_CLAIM`, `FUTURE_DATED_PUBLICATION`).
   - `submitHumanReviewDecision()` records PII-redacted human reviewer status updates and immutable audit trail entries (`autoAdjudicatesConflicts: false`).
4. **Never Treat a Charter Target as a Statutory Guarantee Unless the Law Says So**:
   - `validateStatutoryGuaranteeBasis()` and `resolveLegalForceStatus()` distinguish non-statutory administrative charter commitments (`NON_STATUTORY_ADMINISTRATIVE_TARGET`) from statutory guarantees backed by an explicit Act/notified schedule and `.gov.in`/`.nic.in` statutory link (`STATUTORY_GUARANTEE` / `MIXED_PARTIAL_STATUTORY_COVERAGE`).
   - Any unsupported statutory claim is automatically downgraded to an administrative target and flagged for human review.

## Verification
```bash
npx vitest run src/services/issue3331CitizenCharterDirectoryService.test.js
npx eslint src/services/issue3331CitizenCharterDirectoryService.js src/services/issue3331CitizenCharterDirectoryService.test.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/services/issue3331CitizenCharterDirectoryService.js
npm run contracts:check
npm run build
```
