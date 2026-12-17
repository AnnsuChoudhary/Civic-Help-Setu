# First-Time Voter Registration and Age-Eligibility Preparation Assistant (`#3341`)

## Overview
- **Issue**: `#3341` — `[NSOC26][level2][feature] First-Time Voter Registration and Age-Eligibility Preparation Assistant`
- **Service Module**: `src/services/issue3341FirstTimeVoterRegistrationService.js`
- **Test Suite**: `src/services/issue3341FirstTimeVoterRegistrationService.test.js`

## Acceptance Criteria Coverage
1. **Explain Age and Ordinary-Residence Concepts from Current ECI Guidance**:
   - `getQualifyingDatesCatalog()` and `evaluateAgeEligibility()` cover Article 326 of the Constitution and Sections 14(b) & 19(a) of the Representation of the People Act, 1950 (as amended by the Election Laws (Amendment) Act, 2021 w.e.f. 1 August 2022), evaluating all four annual qualifying dates (**1 January, 1 April, 1 July, 1 October**) and **17+ advance Form 6** eligibility.
   - `evaluateOrdinaryResidence()` and `ORDINARY_RESIDENCE_SCENARIOS` explain Section 20 ordinary residence across `regular_home`, `student_hostel`, `migrant_or_tenant`, `houseless_or_shelter`, `temporary_absence`, `already_enrolled_elsewhere` (redirected to **Form 8** per Sections 17 & 18), and `overseas_nri_citizen` (redirected to **Form 6A**), plus the rule that property ownership alone does not establish ordinary residence.
2. **Document-Readiness Checklist and Official Portal Links**:
   - `generateDocumentReadinessChecklist()` checks Form 6 readiness across **Recent Passport-Size Photograph**, **Proof of Age**, and **Proof of Ordinary Residence**, surfacing `AADHAAR_VOLUNTARY_NOTICE` (Aadhaar is strictly voluntary and non-mandatory), scenario-specific alternatives (student hostel bonafide letter, BLO field verification for houseless applicants), and step-by-step official application instructions.
   - `getOfficialPortalLinks()` and `OFFICIAL_VOTER_PORTALS` link strictly to verified HTTPS `.gov.in` / `.nic.in` domains (`https://voters.eci.gov.in`, `https://electoralsearch.eci.gov.in`, `https://www.eci.gov.in`, `https://ecisveep.nic.in`, `https://www.indiacode.nic.in`, and State CEO portals) with 90-day freshness validation and Helpline `1950`.
3. **Distinguish Registration from Obtaining a Physical Voter Card**:
   - `getRegistrationVsPhysicalCardGuide()` and `REGISTRATION_VS_PHYSICAL_CARD_COMPARISON` explain that **Electoral Roll inclusion** establishes the legal right to vote (Sec. 62, RP Act, 1951), whereas the **physical PVC EPIC card** is an identity document printed and posted separately — enabling voters already on the roll to vote with digital **e-EPIC** or ECI-notified alternative polling-day photo IDs without filing duplicate Form 6 applications.
4. **Plain-Language and Regional-Language Explanations**:
   - `resolveLanguageAndStyle()`, `LOCALIZED_EXPLANATIONS`, and `buildPrintableFirstTimeVoterGuideHtml()` provide both plain-language (`plainLanguage: true`) and statutory (`plainLanguage: false`) explanations across **English (`en`)**, **Hindi (`hi`)**, **Bengali (`bn`)**, **Tamil (`ta`)**, **Marathi (`mr`)**, and **Telugu (`te`)**, with clean fallback metadata and privacy-by-default sanitization (zero raw DOB or sensitive PII stored/exported).

## Verification
```bash
npx vitest run src/services/issue3341FirstTimeVoterRegistrationService.test.js
npx eslint src/services/issue3341FirstTimeVoterRegistrationService.js src/services/issue3341FirstTimeVoterRegistrationService.test.js
npm run lint:security
npm run build
```
