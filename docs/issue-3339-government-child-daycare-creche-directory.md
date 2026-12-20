# Government Child Day-Care and Crèche Service Eligibility and Safety Directory (`#3339`)

## Overview
- **Issue**: `#3339` — `[NSOC26][level2][feature] Government Child Day-Care and Crèche Service Eligibility and Safety Directory`
- **Service Module**: `src/services/issue3339GovernmentChildDaycareCrecheService.js`
- **Test Suite**: `src/services/issue3339GovernmentChildDaycareCrecheService.test.js`

## Acceptance Criteria Coverage
1. **Separate Service Types and Administering Schemes; No Conflation with School Admission or Child-Care Institutions**:
   - Explicitly separates six distinct service types and administering schemes (`CRECHE_SERVICE_TYPES` & `ADMINISTERING_SCHEMES`): Palna Anganwadi-cum-Crèche (AWCC), Palna Standalone Crèche (Mission Shakti — MWCD), Statutory Workplace Crèche (Maternity Benefit Act Sec. 11A / DoPT), BOCW Construction Site / Mobile Crèche (BOCW Act Sec. 35), MGNREGA Rural Worksite Crèche (Schedule II Para 28), and State/Municipal Day-Care Crèches.
   - `SERVICE_BOUNDARY_DISAMBIGUATION`, `classifyServiceBoundary()`, and `detectServiceScopeConflation()` prevent conflating day-care/crèches with formal school admission (RTE Act, 2009 / Balvatika / KVS) or Child-Care Institutions (CCIs under the Juvenile Justice Act, 2015).
2. **Official Location, Hours, Eligibility, Operating Conditions, Complaint Contacts & Source Verification Date**:
   - `OFFICIAL_CRECHE_DIRECTORY_SEED`, `validateOfficialCrecheRecord()`, `registerOfficialCrecheRecord()`, and `queryCrecheDirectory()` record and display official facility location, operating hours, staffing/nutrition/fee operating conditions, eligibility criteria, authoritative complaint contacts, and `.gov.in` / `.nic.in` HTTPS source URLs with ISO-8601 source verification dates (`evaluateSourceVerificationFreshness()`) where published, transparently marking unpublished fields rather than fabricating data.
3. **Caregiver Visit Checklist for Safety, Accessibility & Child Protection**:
   - `CAREGIVER_VISIT_CHECKLIST_ITEMS` and `evaluateCaregiverVisitChecklist()` provide 12 structured checks across `safety`, `accessibility`, and `child_protection`, flag critical red flags, and route caregivers to appropriate complaint and escalation channels (`getComplaintContactsForService()` — Childline `1098`, Emergency `112`, NCPCR `ebaalnidan.nic.in`, Poshan Helpline `14408`, CDPO/DPO, SAMADHAN/BOCW Labour, MGNREGA BPO, CPGRAMS).
4. **Never Display Enrolled Children's Names, Images or Attendance Records**:
   - `ISSUE_3339_METADATA` (`displaysEnrolledChildrenNames: false`, `displaysChildImages: false`, `displaysAttendanceRecords: false`), `inspectForChildPrivacyViolations()`, `assertNoChildPrivacyViolation()`, and `sanitizePublicCrecheRecord()` strictly reject and strip any enrolled child names, child photos/images/video feeds, attendance logs, or personal PII across records, eligibility queries, checklist notes, JSON/CSV exports, and printable HTML.

## Verification
```bash
npx vitest run src/services/issue3339GovernmentChildDaycareCrecheService.test.js
npx eslint src/services/issue3339GovernmentChildDaycareCrecheService.js src/services/issue3339GovernmentChildDaycareCrecheService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
