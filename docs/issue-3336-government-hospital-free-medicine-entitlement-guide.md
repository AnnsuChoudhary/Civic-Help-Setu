# Government Hospital Free-Medicine Entitlement and Stock-Unavailability Complaint Guide (`#3336`)

## Overview
- **Issue**: `#3336` — `[NSOC26][level2][feature] Government Hospital Free-Medicine Entitlement and Stock-Unavailability Complaint Guide`
- **Domain**: `public-health-free-medicine-entitlement`
- **Service Module**: [`src/services/issue3336FreeMedicineEntitlementGuideService.js`](../src/services/issue3336FreeMedicineEntitlementGuideService.js)
- **Test Suite**: [`src/services/issue3336FreeMedicineEntitlementGuideService.test.js`](../src/services/issue3336FreeMedicineEntitlementGuideService.test.js)

## Official Sources & Programmes Covered
All source and programme records use verified HTTPS `.gov.in` / `.nic.in` portals with `publicationDate` (`null` where unprinted) and `lastVerified` (`2026-12-18`):
- **MoHFW / CDSCO National List of Essential Medicines (NLEM)**: `https://cdsco.gov.in` / `https://mohfw.gov.in`
- **NHM Free Drugs Service Initiative (FDSI)**: `https://nhm.gov.in`
- **MoHFW / CDAC DVDMS / e-Aushadhi**: `https://dvdms.mohfw.gov.in`
- **Janani Shishu Suraksha Karyakram (JSSK — Pregnant Women & Sick Infants)**: `https://nhm.gov.in`
- **National TB Elimination Programme (NTEP — Free Anti-TB Medicines)**: `https://tbcindia.mohfw.gov.in` | Helpline: `1800-11-6666`
- **National AIDS Control Programme (NACP / ART Centres)**: `https://naco.gov.in` | Helpline: `1097`
- **Ayushman Bharat PM-JAY (Inpatient Package Scope Boundary)**: `https://pmjay.gov.in` | Helpline: `14555`
- **CPGRAMS Escalation Portal**: `https://pgportal.gov.in`

Verified state-specific programme records are stored in `OFFICIAL_STATE_PROGRAMME_RECORDS` (`DL`, `KL`, `MH`, `OR`, `RJ`, `TN`, `UP`, `WB`) with official state portals and grievance links.

## Acceptance Criteria Coverage
1. **Show State/Facility-Specific Programme Scope Only Where Official Records Exist**:
   - `OFFICIAL_STATE_PROGRAMME_RECORDS`, `OFFICIAL_FACILITY_RECORDS`, `validateOfficialScopeRecord()`, and `lookupProgrammeScope()` strictly surface state-level or facility-level programme scope only when a verified HTTPS `.gov.in` / `.nic.in` official record exists. Missing or unverified states/facilities return `no_official_record` (`null` scope) rather than guessing coverage.
2. **Distinguish Essential-Medicine Lists, Facility Formularies, and Actual Stock Availability**:
   - `MEDICINE_LIST_LAYERS`, `EML_FORMULARY_STOCK_DISTINCTION_NOTICE`, and `distinguishMedicineListLayers()` separate policy-level lists (`NLEM` / `State EDL`), hospital-tier authorization (`Facility Formulary`), and real-time counter shelf inventory (`Actual Stock Availability`), distinguishing genuine formulary stockouts (`entitled_formulary_stockout`) from facility-tier exclusions (`essential_outside_facility_tier`).
3. **Pharmacy Counter Enquiry and Grievance Checklist**:
   - `PHARMACY_COUNTER_ENQUIRY_CHECKLIST`, `GRIEVANCE_PREPARATION_CHECKLIST`, `buildPharmacyCounterEnquiryChecklist()`, `buildGrievancePreparationChecklist()`, `buildGrievanceEscalationRoutes()`, `generateStockUnavailabilityReport()`, and `exportStockUnavailabilityReportText()` guide patients step-by-step through generic/INN verification, displayed EDL checks, NA-endorsement requests, PII redaction, and local-only complaint preparation.
4. **Never Recommend Medication Substitution or Treatment Changes**:
   - `ISSUE_3336_METADATA` (`recommendsMedicationSubstitution: false`, `recommendsTreatmentChanges: false`, `recommendsDosageAdjustments: false`), `NO_SUBSTITUTION_OR_TREATMENT_NOTICE`, and `inspectClinicalAndPrivacyBoundaries()` explicitly refuse any request asking for substitute drugs, alternative therapies, dosage adjustments, or stopping treatment, while directing patients back to their prescribing Medical Officer.

## Verification
```bash
npx vitest run src/services/issue3336FreeMedicineEntitlementGuideService.test.js
npx eslint src/services/issue3336FreeMedicineEntitlementGuideService.js src/services/issue3336FreeMedicineEntitlementGuideService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
