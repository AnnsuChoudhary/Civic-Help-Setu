# De-Addiction Centre Registration and Patient-Protection Verification Navigator (`#3335`)

## Overview
- **Issue**: `#3335` — `[NSOC26][level2][feature] De-Addiction Centre Registration and Patient-Protection Verification Navigator`
- **Domain**: `public-health-deaddiction-patient-protection`
- **Service Module**: [`src/services/issue3335DeAddictionCentreVerificationService.js`](../src/services/issue3335DeAddictionCentreVerificationService.js)
- **Test Suite**: [`src/services/issue3335DeAddictionCentreVerificationService.test.js`](../src/services/issue3335DeAddictionCentreVerificationService.test.js)

## Official Directories & Authoritative Sources Covered
All official directory and state authority links use verified HTTPS `.gov.in` / `.nic.in` portals with `publicationDate` (`null` where unprinted) and `lastVerified` (`2026-12-19`):
- **MoSJE — Nasha Mukt Bharat Abhiyaan (NMBA)**: `https://nmba.dosje.gov.in` / `https://dosje.gov.in` | National Toll-Free Helpline: `14446`
- **MoSJE — e-Anudaan / NGO Grants Portal (IRCAs, ODICs, CPLIs)**: `https://grants-msje.gov.in`
- **MoHFW — Clinical Establishments (Registration & Regulation) Act Portal**: `https://www.clinicalestablishments.gov.in` / `https://mohfw.gov.in`
- **MoHFW — Tele-MANAS (National Tele Mental Health Programme)**: `https://telemanas.mohfw.gov.in` | Helpline: `14416` / `1800-89-14416`
- **MoHFW — Drug De-Addiction Programme (DDAP) & Addiction Treatment Facilities (ATFs)**: `https://mohfw.gov.in`
- **NACO — Opioid Substitution Therapy (OST) Centres**: `https://naco.gov.in` | Helpline: `1097`
- **India Code — The Mental Healthcare Act, 2017**: `https://www.indiacode.nic.in` (`publicationDate: 2017-04-07`)
- **National Human Rights Commission (NHRC) — HRCNet & Patients' Rights Charter**: `https://nhrc.nic.in` | Helpline: `14433`
- **CPGRAMS Escalation Portal**: `https://pgportal.gov.in`

Verified State / UT health, social-justice, and grievance links are registered in `OFFICIAL_STATE_AUTHORITY_RECORDS` (`DL`, `KA`, `KL`, `MH`, `PB`, `RJ`, `TN`, `UP`); unmapped states return `no_official_record` rather than guessing.

## Acceptance Criteria Coverage
1. **Link to Official Health/Social-Justice Authority Directories and Registration Records Where Available**:
   - `OFFICIAL_AUTHORITY_DIRECTORIES`, `OFFICIAL_STATE_AUTHORITY_RECORDS`, `OFFICIAL_FACILITY_RECORDS`, `validateOfficialStateRecord()`, `validateOfficialFacilityRecord()`, and `lookupOfficialDirectoriesAndRecords()` surface verified `.gov.in` / `.nic.in` authority links and registration records strictly where verified records exist (`official_record_available` vs `no_official_record`).
2. **Explain Consent, Dignity, Confidentiality and Emergency-Care Safeguards from Authoritative Sources**:
   - `PATIENT_PROTECTION_SAFEGUARDS`, `getPatientProtectionSafeguards()`, and `assessFacilitySafeguardCompliance()` detail statutory safeguards under the Mental Healthcare Act, 2017 (Sections 5, 11, 14, 20, 21, 22, 23, 25, 65, 86, 89, 94, and 95), Clinical Establishments norms, MoSJE IRCA standards, DPDP Act 2023, and the NHRC Patients' Rights Charter, including the absolute ban on chaining (`Sec. 95(1)(a)`), 72-hour cap & ECT ban in emergency care (`Sec. 94`), and forced pick-up / detention red flags.
3. **Distinguish Medical Facilities from Unverified Rehabilitation Claims**:
   - `FACILITY_DISTINCTION_PROFILES`, `FACILITY_VERIFICATION_CHECKLIST`, and `distinguishMedicalFacilityVsRehabClaim()` separate public hospital DDAP/ATF units, SMHA Sec. 65 + Clinical Establishments registered facilities, MoSJE-listed psychosocial IRCAs (requiring hospital medical tie-ups for acute detox), and unverified/high-risk rehabilitation claims.
4. **Avoid Ranking Facilities or Collecting Sensitive Patient Histories**:
   - `ISSUE_3335_METADATA` (`recommendsTreatment: false`, `recommendsSpecificFacility: false`, `ranksOrScoresFacilities: false`, `collectsSensitivePatientHistory: false`, `collectsSensitivePII: false`, `localOnlyPreparation: true`), `inspectClinicalAndPrivacyBoundaries()`, `containsSensitivePIIOrHistory()`, `redactSensitiveIdentifiersAndHistory()`, `prepareLocalVerificationAndComplaintDossier()`, `buildComplaintEscalationRoutes()`, and `exportComplaintPreparationText()` refuse ranking/recommendation/treatment queries, reject sensitive patient-history fields, redact accidental PII/clinical history in local notes, and use `[FILL OFFLINE]` placeholders.

## Verification
```bash
npx vitest run src/services/issue3335DeAddictionCentreVerificationService.test.js
npx eslint src/services/issue3335DeAddictionCentreVerificationService.js src/services/issue3335DeAddictionCentreVerificationService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
