# One Stop Centre Services, Referral Eligibility and District Contact Navigator (`#3332`)

## Overview
- **Issue**: `#3332` — `[NSOC26][level2][feature] One Stop Centre Services, Referral Eligibility and District Contact Navigator`
- **Domain**: `women-family-crisis-support-osc-navigation`
- **Service Module**: [`src/services/issue3332OneStopCentreNavigatorService.js`](../src/services/issue3332OneStopCentreNavigatorService.js)
- **Test Suite**: [`src/services/issue3332OneStopCentreNavigatorService.test.js`](../src/services/issue3332OneStopCentreNavigatorService.test.js)

## Official Sources & Statutory Frameworks
All district and national references enforce verified HTTPS `.gov.in` / `.nic.in` portals with explicit ISO-8601 `sourceVerificationDate` (`lastVerified: 2026-12-19`):
- **Mission Shakti (Sambal — Sakhi One Stop Centre & Women Helpline 181)**: `https://missionshakti.wcd.gov.in` / `https://wcd.nic.in`
- **National Legal Services Authority (NALSA / DLSA Free Legal Aid Helpline `15100`)**: `https://nalsa.gov.in`
- **National Commission for Women (NCW)**: `https://ncw.nic.in` / `https://ncwapps.nic.in`
- **National Emergency Response Support System (`112`) & Cybercrime (`1930`)**: `https://112.gov.in` / `https://cybercrime.gov.in`
- **CPGRAMS Directory Accuracy Feedback**: `https://pgportal.gov.in`

## Acceptance Criteria Coverage
1. **Explain Core Service Categories (Medical, Legal, Police, Counselling & Temporary Shelter)**:
   - `OSC_SERVICE_CATEGORIES`, `getOscServiceCategories()`, and `getOscServiceCategoryById()` document 6 structured Sakhi One Stop Centre support services: Emergency Response/Rescue & Police Facilitation (`emergency_rescue_police`), Medical Assistance & Medico-Legal Care (`medical_assistance`), Psycho-Social & Trauma-Informed Counselling (`psycho_social_counselling`), Legal Aid & Rights Orientation via DLSA (`legal_aid_orientation`), Temporary Emergency Shelter up to 5 days (`temporary_shelter_support`), and Video Conferencing Linkage (`video_conferencing_linkage`), including no-FIR/no-Aadhaar crisis access conditions.
2. **Keep OSC Navigation & Referral Eligibility Distinct from Domestic-Violence Court Remedy Guidance**:
   - `SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE`, `classifyOscVsCourtRemedyScope()`, and `evaluateOscReferralEligibility()` evaluate non-identifying referral eligibility for women, minors under 18 (CWC / Childline `1098` linkage), family/trusted contacts, and frontline workers while explicitly separating immediate OSC support from PWDVA Section 12 Magistrate applications, Protection/Residence/Maintenance/Custody Orders, and court litigation guidance.
3. **Provide Verified District Contact and Operating Details with Source Dates**:
   - `OFFICIAL_DISTRICT_OSC_SEED`, `validateOfficialDistrictOscRecord()`, `sanitizeDistrictOscRecord()`, `registerOfficialDistrictOscRecord()`, `queryDistrictOscContacts()`, and `evaluateSourceVerificationFreshness()` enforce strict HTTPS `.gov.in` / `.nic.in` official sources, show managing authority, helplines, operating hours, safety-suppressed location notices, and source verification freshness (`FRESH`, `AGING`, `STALE`, `NOT_PUBLISHED`, `INVALID`) without fabricating unpublished phone numbers.
4. **Include Privacy and Immediate-Safety Notices with Emergency Contact Options**:
   - `PRIVACY_AND_NO_NARRATIVE_NOTICE`, `IMMEDIATE_SAFETY_AND_DEVICE_NOTICE` (including shared-device browser safety guidance), `EMERGENCY_CONTACT_OPTIONS` (`112`, `181`, `1091`, `108`, `1098`, `15100`, `1930`), and `getEmergencyContactOptions()` are surfaced across eligibility evaluations, directory queries, exports, and printable HTML.
5. **Do Not Collect Case Narratives or Publish Survivor Identities**:
   - `ISSUE_3332_METADATA` (`collectsCaseNarratives: false`, `publishesSurvivorIdentities: false`, `remoteUploadEnabled: false`, `storesSurvivorPII: false`), `inspectForNarrativeAndIdentityViolations()`, `assertNoCaseNarrativeOrIdentity()`, and `redactNarrativeAndIdentityText()` strictly reject and strip case narratives, incident descriptions, perpetrator/survivor names, Aadhaar, PAN, personal phone numbers, non-government emails, and GPS coordinates.

## Verification
```bash
npx vitest run src/services/issue3332OneStopCentreNavigatorService.test.js
npx eslint src/services/issue3332OneStopCentreNavigatorService.js src/services/issue3332OneStopCentreNavigatorService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
