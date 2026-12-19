# Women Shelter-Home Registration and Public Inspection Information Directory (`#3333`)

## Overview
- **Issue**: `#3333` — `[NSOC26][level2][feature] Women Shelter-Home Registration and Public Inspection Information Directory`
- **Domain**: `women-shelter-registration-and-oversight`
- **Service Module**: [`src/services/issue3333WomenShelterDirectoryService.js`](../src/services/issue3333WomenShelterDirectoryService.js)
- **Test Suite**: [`src/services/issue3333WomenShelterDirectoryService.test.js`](../src/services/issue3333WomenShelterDirectoryService.test.js)

## Official Sources & Statutory Frameworks
All authoritative references and directory records enforce verified HTTPS `.gov.in` / `.nic.in` sources with explicit `sourceVerificationDate` (`lastVerified: 2026-12-19`):
- **Mission Shakti (Sambal — Sakhi OSC & Women Helpline 181; Samarthya — Shakti Sadan & Sakhi Niwas)**: `https://missionshakti.wcd.gov.in` / `https://wcd.nic.in`
- **Protection of Women from Domestic Violence Act, 2005 (Section 6 — Shelter Homes)**: `https://www.indiacode.nic.in` (`publicationDate: 2005-09-14`)
- **National Commission for Women (NCW)**: `https://ncw.nic.in` / `https://ncwapps.nic.in`
- **CPGRAMS Escalation Portal**: `https://pgportal.gov.in`

## Acceptance Criteria Coverage
1. **Use Only Government-Published Facility Records and Authorized Disclosures**:
   - `ALLOWED_RECORD_ORIGINS` (`government_published_registry`, `authorized_statutory_disclosure`), `isValidOfficialGovUrl()`, `validateOfficialShelterRecord()`, and `registerOfficialShelterRecord()` strictly reject crowdsourced listings, private aggregators, non-`.gov.in`/`.nic.in` links, and unverified ratings/scores.
2. **Show Managing Authority, Contact Route, and Last Source Verification Date**:
   - Every sanitized directory record surfaces `managingAuthority` (`authorityName`, `authorityType`, `registrationId`, `registrationActOrScheme`), `contactRoute` (`publicContactMode`, `helplineNumber`, `officialEmailOrPortal`, `intakeReferralRoute`), `publishedInspectionSummary` (explicitly marked `not_published_in_official_disclosure` when unpublished rather than fabricating findings), and `sourceVerification` (`officialSourceUrl`, `sourceVerificationDate`, `evaluateSourceVerificationFreshness()`).
3. **Suppress Resident Identities, Occupancy Details, and Sensitive Location Information Where Unsafe**:
   - `inspectForPrivacyAndSafetyViolations()`, `assertNoPrivacyOrSafetyViolation()`, `inspectUnsafeLocationDisclosure()`, `redactSensitiveText()`, and `sanitizePublicShelterRecord()` strictly block and strip resident names, rosters, case/FIR details, Aadhaar/PAN/personal contacts, live occupancy/bed-vacancy counts, and exact street addresses/PIN codes/GPS coordinates for all safety-sensitive shelters (`Shakti Sadan`, `Sakhi OSC`, `PWDVA Shelter Homes`, `State Nari Niketan`).
4. **Provide a Complaint / Referral Path for Incorrect Directory Entries**:
   - `CORRECTION_REPORT_REASONS`, `getIncorrectEntryComplaintRoutes()`, `buildDirectoryCorrectionReferral()`, `applyLocalSafetySuppressionFlag()`, and `exportCorrectionReferralText()` route discrepancies locally (with zero remote PII upload and `[FILL OFFLINE]` placeholders) to DPO/DSWO, State WCD Directorates, Women Helpline `181`, NCW (`https://ncw.nic.in`), and CPGRAMS (`https://pgportal.gov.in`), supporting immediate local suppression when unsafe location or privacy exposure is reported.

## Verification
```bash
npx vitest run src/services/issue3333WomenShelterDirectoryService.test.js
npx eslint src/services/issue3333WomenShelterDirectoryService.js src/services/issue3333WomenShelterDirectoryService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
