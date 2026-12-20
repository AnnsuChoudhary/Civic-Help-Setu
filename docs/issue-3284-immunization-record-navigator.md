# Immunization Record Correction and Missed-Dose Referral Navigator (`#3284`)

## Overview
- **Issue**: #3284 (`[NSOC26][level2][feature] Immunization Record Correction and Missed-Dose Referral Navigator`)
- **Domain**: `public-health-immunization-navigation`
- **Service Module**: `src/services/issue3284ImmunizationRecordNavigatorService.js`
- **Test Suite**: `src/services/issue3284ImmunizationRecordNavigatorService.test.js`

## Official Government Health Portals & Helplines
- **U-WIN Portal (MoHFW Universal Immunization Programme)**: `https://uwin.mohfw.gov.in` (last verified `2026-12-16`)
- **Ministry of Health & Family Welfare (MoHFW / UIP)**: `https://mohfw.gov.in` | Helpline: `1075` (last verified `2026-12-16`)
- **National Health Mission (NHM — MCP Card & VHSND Outreach)**: `https://nhm.gov.in` | State Health Helpline: `104` (last verified `2026-12-16`)
- **Ayushman Bharat Digital Mission (ABDM / ABHA — Optional)**: `https://abdm.gov.in` / `https://abha.abdm.gov.in` (last verified `2026-12-16`)
- **Co-WIN (Historical COVID-19 Certificate Corrections Only)**: `https://www.cowin.gov.in` (last verified `2026-12-16`)
- **CPGRAMS (Unresolved Administrative Record Escalation)**: `https://pgportal.gov.in` (last verified `2026-12-16`)

## Key Capabilities & Acceptance Criteria
1. **Strict Separation of Record Correction vs. Clinical Catch-Up Schedules (`classifyImmunizationNeed`, `WORKFLOW_SEPARATION_GUIDES`)**: Distinguishes administrative/clerical U-WIN and MCP/RCH register corrections (spelling, DOB mismatch, dose date/batch entry, missing historical doses, duplicate profiles, guardian mobile updates) from clinical missed-dose evaluation.
2. **Official Portals & Local Facility Contacts (`locateAuthorizedFacilities`)**: Links to national UIP/U-WIN/NHM portals and maps four authorized facility tiers (`SHC_AAM`, `PHC_UPHC`, `CHC_BLOCK`, `DISTRICT_HOSPITAL_DIO`) plus state/UT health portals, `104`/`1075` helplines, and DIO/MO/ANM contact desks with a `NATIONAL` fallback.
3. **Privacy-Safe Record Checklist (`buildPrivacySafeRecordChecklist`)**: Prepares a strictly local-only (`localOnly: true`, `collectsChildFullIdentity: false`) document checklist without asking users to disclose a child's full name, DOB, Aadhaar, birth certificate number, phone, email, or beneficiary ID, while blocking identity fields and redacting accidental PII in local notes.
4. **Qualified Health Worker Timing Boundary (`inspectPrivacyAndClinicalBoundaries`, `CLINICAL_TIMING_BOUNDARY_NOTICE`)**: Never generates catch-up schedules or calculates vaccine intervals (`generatesCatchUpSchedule: false`, `makesVaccineTimingDecisions: false`), explicitly refusing automated timing prompts and directing families to an ANM, PHC Medical Officer, Paediatrician, or District Immunization Clinic doctor.

## Verification
```bash
npx vitest run src/services/issue3284ImmunizationRecordNavigatorService.test.js
```
