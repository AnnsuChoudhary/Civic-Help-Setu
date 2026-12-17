# Driving Licence Address and Name Change Document Readiness Assistant (`#3367`)

## Overview
- **Issue**: `#3367` — `[NSOC26][level2][feature] Driving Licence Address and Name Change Document Readiness Assistant`
- **Service Module**: `src/services/issue3367DrivingLicenceChangeReadinessService.js`
- **Test Suite**: `src/services/issue3367DrivingLicenceChangeReadinessService.test.js`

## Scope & Acceptance Criteria Coverage
1. **Focused on Existing Driving Licence Services (Distinct from New Licence Guidance)**:
   - Clearly separates **Services on DL** (`Change of Address in DL`, `Change of Name in DL`, `Issue of Duplicate DL`) from new Learner's Licence (LL) / Permanent DL / ADTT driving test workflows via `EXISTING_DL_SCOPE_NOTICE`, `EXISTING_DL_VS_NEW_LICENCE_DISTINCTIONS`, and `validateExistingDlScope()`.
2. **Sarathi Parivahan & State RTO Requirements**:
   - Links strictly to verified `.gov.in` / `.nic.in` sources (`sarathi.parivahan.gov.in`, `parivahan.gov.in`, `morth.nic.in`, `indiacode.nic.in`, `digilocker.gov.in`, and official state transport portals) with 90-day freshness validation (`checkOfficialSourceFreshness()`).
   - Models state RTO modes (`faceless_aadhaar_eligible`, `hybrid_scrutiny_or_biometric`, `counter_verification_required`) across Delhi, Maharashtra, Karnataka, Uttar Pradesh, Tamil Nadu, and Other States/UTs (`getStateRtoRequirements()`).
3. **Separated Workflows (Address Update, Name Correction, Duplicate Licence)**:
   - `WORKFLOW_DEFINITIONS` and `getWorkflowGuide()` / `compareDlWorkflows()` keep `address_update` (MV Act Section 49 30-day rule), `name_correction` (clerical correction vs Gazette/marriage legal chain), and `duplicate_licence` (CMVR Rule 26 FIR/e-Lost or damaged card surrender) cleanly separated.
4. **Supporting Document Categories & Appointment Steps**:
   - `DOCUMENT_CATEGORY_GUIDES`, `DOCUMENT_CHECKLIST_ITEMS`, `evaluateDocumentReadiness()`, and `APPOINTMENT_AND_SUBMISSION_STEPS` explain all five document categories, readiness scoring, contactless/faceless eligibility vs Sarathi RTO slot booking, and post-approval DigiLocker verification.
   - Generates an XSS-safe offline printable readiness sheet (`buildPrintableReadinessChecklistHtml()`) with `[FILL OFFLINE]` placeholders.
5. **No Licence Numbers or Identity Documents in Analytics**:
   - `hasProhibitedDlOrIdentityData()`, `buildPrivacySafeAnalyticsEvent()`, `recordReadinessAnalyticsEvent()`, and `saveLocalReadinessProgress()` strictly block Driving Licence numbers, Aadhaar/PAN/Passport/Voter ID numbers, dates of birth, contact details, and uploaded identity document files/data URLs from analytics or persisted readiness state.

## Verification
```bash
npx vitest run src/services/issue3367DrivingLicenceChangeReadinessService.test.js
npm run lint
npm run lint:security
npm run build
```
