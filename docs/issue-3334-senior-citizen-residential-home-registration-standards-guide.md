# Senior-Citizen Residential Home Registration and Standards Verification Guide (`#3334`)

## Overview
- **Issue**: `#3334` — `[NSOC26][level2][feature] Senior-Citizen Residential Home Registration and Standards Verification Guide`
- **Domain**: `senior-citizen-residential-home-verification`
- **Service Module**: [`src/services/issue3334SeniorCitizenResidentialHomeGuideService.js`](../src/services/issue3334SeniorCitizenResidentialHomeGuideService.js)
- **Test Suite**: [`src/services/issue3334SeniorCitizenResidentialHomeGuideService.test.js`](../src/services/issue3334SeniorCitizenResidentialHomeGuideService.test.js)

## Official Statutory Frameworks & Source Dates
All authoritative frameworks and state oversight records use verified HTTPS `.gov.in` / `.nic.in` portals with explicit `publicationDate` (`null` where unprinted on dynamic portals) and `lastVerified` (`2026-12-19`):
- **The Maintenance and Welfare of Parents and Senior Citizens Act, 2007 (MWPSC Act, Sec. 19, 20, 24 & 32)**: `https://www.indiacode.nic.in` / `https://socialjustice.gov.in` (`publicationDate: 2007-12-29`)
- **MoSJE — Atal Vayo Abhyuday Yojana (AVYAY) / Integrated Programme for Senior Citizens (IPSrC)**: `https://socialjustice.gov.in` / `https://dosje.gov.in`
- **MoSJE e-Anudaan / NGO Grants Portal (Grant-Supported Senior Citizens' Homes)**: `https://grants-msje.gov.in`
- **Elderline — National Helpline for Senior Citizens (`14567`)**: `https://nisd.gov.in` / `https://socialjustice.gov.in`
- **Rights of Persons with Disabilities Act, 2016 (Accessibility Standards, Sec. 40, 44–46)**: `https://www.indiacode.nic.in` / `https://depwd.gov.in` (`publicationDate: 2016-12-27`)
- **MoHUA Model Guidelines for Development & Regulation of Retirement Homes**: `https://mohua.gov.in`
- **National Consumer Helpline (`1915`), CPGRAMS & NHRC (`14433`)**: `https://consumerhelpline.gov.in` / `https://pgportal.gov.in` / `https://nhrc.nic.in`

Verified State / UT MWPSC registration & oversight frameworks are registered in `OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS` (`DL`, `KA`, `KL`, `MH`, `RJ`, `TN`, `UP`, `WB`); unmapped states explicitly return `no_official_record` with guidance to contact the District Social Welfare Officer (DSWO) or Elderline (`14567`) rather than fabricating portals.

## Acceptance Criteria Coverage
1. **Explain the Relevant State Registration/Oversight Framework and Source Dates**:
   - `OFFICIAL_NATIONAL_FRAMEWORKS`, `OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS`, `evaluateSourceFreshness()`, `validateOfficialStateOversightRecord()`, `validateOfficialHomeRecord()`, and `lookupRegistrationFrameworkAndAuthorities()` surface verified registration rules, inspection authorities, `.gov.in` / `.nic.in` portals, and ISO-8601 `publicationDate` / `lastVerified` source dates.
2. **Separate Government-Run, Grant-Supported and Private Facilities**:
   - `FACILITY_CATEGORIES`, `FACILITY_CATEGORY_PROFILES`, `classifyAndSeparateFacilityType()`, and `compareFacilityCategories()` clearly distinguish Government-Run old-age homes (MWPSC Act Sec. 19), Grant-Supported homes (MoSJE AVYAY/IPSrC & State Grants), Private paid/charitable homes (State MWPSC Rules + RERA / Consumer Protection Act, 2019), and Unverified registration claims.
3. **Provide a Visit Checklist Covering Accessibility, Safety, Care and Grievance Contacts**:
   - `VISIT_CHECKLIST_ITEMS` (16 structured items across `accessibility`, `safety`, `care`, and `grievance_contacts`), `evaluateFamilyVisitChecklist()`, and `buildInspectionAndComplaintRoutes()` help families inspect physical accessibility, fire/building safety, staffing/nutrition/medical care, and displayed grievance authorities (DSWO, SDM/DM, Elderline `14567`, Police `112`, NCH `1915`, CPGRAMS, NHRC).
4. **Do Not Publish Resident Information or Create Unverified Facility Ratings**:
   - `ISSUE_3334_METADATA` (`publishesResidentInformation: false`, `createsUnverifiedFacilityRatings: false`, `ranksOrScoresFacilities: false`, `localOnlyPreparation: true`), `inspectPrivacyAndRatingBoundaries()`, `sanitizePublicFacilitySummary()`, `redactSensitiveResidentText()`, `prepareLocalVisitVerificationDossier()`, and `exportVisitVerificationText()` reject rating/ranking requests and resident rosters/PII, strip disallowed fields, redact accidental PII, and keep local preparation offline with `[FILL OFFLINE]` placeholders.

## Verification
```bash
npx vitest run src/services/issue3334SeniorCitizenResidentialHomeGuideService.test.js
npx eslint src/services/issue3334SeniorCitizenResidentialHomeGuideService.js src/services/issue3334SeniorCitizenResidentialHomeGuideService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
