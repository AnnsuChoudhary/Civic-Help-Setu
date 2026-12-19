# Public Diagnostic-Test Entitlement and Referral-Lab Access Navigator (`#3337`)

## Overview
- **Issue**: `#3337` — `[NSOC26][level2][feature] Public Diagnostic-Test Entitlement and Referral-Lab Access Navigator`
- **Domain**: `public-health-diagnostic-entitlement-referral`
- **Service Module**: [`src/services/issue3337DiagnosticTestEntitlementReferralService.js`](../src/services/issue3337DiagnosticTestEntitlementReferralService.js)
- **Test Suite**: [`src/services/issue3337DiagnosticTestEntitlementReferralService.test.js`](../src/services/issue3337DiagnosticTestEntitlementReferralService.test.js)

## Official Sources & Covered Programmes
All source records use strictly verified HTTPS `.gov.in` / `.nic.in` portals with `publicationDate` (`null` where unprinted) and `lastVerified` (`2026-12-18`):
- **NHM Free Diagnostics Service Initiative (FDSI) & Essential Diagnostics List**: `https://nhm.gov.in` | `104` / `1075`
- **MoHFW Public Health Programmes & IPHS / IPHL Framework**: `https://mohfw.gov.in` | `1075`
- **NTEP (Central TB Division — DMC, CBNAAT/TrueNat, IRL, NRL)**: `https://tbcindia.mohfw.gov.in` | `1800-11-6666` (Nikshay Sampark)
- **IDSP & NCDC Reference Laboratory Network (DPHL / State Referral Labs)**: `https://idsp.mohfw.gov.in` & `https://ncdc.gov.in` | `1075`
- **National Viral Hepatitis Control Programme (NVHCP)**: `https://nvhcp.mohfw.gov.in` | `104` / `1075`
- **NCVBDC (Malaria, Dengue, Chikungunya, JE — SSH & ARL Network)**: `https://ncvbdc.mohfw.gov.in` | `104` / `1075`
- **NACO / NACP (ICTC, SRL & NRL Network)**: `https://naco.gov.in` | `1097`
- **JSSK & PMSMA (Maternal & Newborn Diagnostics)**: `https://pmsma.mohfw.gov.in` | `104` / `1075`
- **AB-PMJAY (Empanelled Inpatient Package Diagnostics Boundary)**: `https://pmjay.gov.in` | `14555`
- **DHR / ICMR Viral Research & Diagnostic Laboratories (VRDL)**: `https://www.icmr.gov.in` | `1075`

## Acceptance Criteria Coverage
1. **Map Programme, Test, Eligible Facility & Referral Conditions Using Official Sources**:
   - `PUBLIC_HEALTH_PROGRAMMES`, `DIAGNOSTIC_TEST_CATALOG`, `FACILITY_TIER_PROFILES`, `REFERRAL_CONDITION_DETAILS`, `OFFICIAL_REFERRAL_LAB_DIRECTORY`, `searchProgrammeDiagnosticEntitlements()`, and `locateOfficialReferralLabs()` map notified public-health programmes, diagnostic tests, eligible tiers (`SHC-AAM` through `APEX_NRL`), referral slip / hub-and-spoke specimen-transport conditions, and state/national referral labs.
2. **Distinguish Entitlement Information from Live Appointment or Test Availability**:
   - `ISSUE_3337_METADATA` (`distinguishesEntitlementFromLiveAvailability: true`, `providesLiveTestAvailability: false`, `booksLabAppointments: false`), `ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE`, `separateEntitlementFromLiveAvailability()`, and `classifyDiagnosticNavigationQuery()` explicitly separate notified policy entitlement from live reagent stock, machine uptime, collection cut-off hours, and appointment slots.
3. **Patient Preparation Checklist Without Clinical Interpretation**:
   - `buildPatientPreparationChecklist()`, `inspectPrivacyAndClinicalBoundaries()`, and `redactSensitiveIdentifiers()` provide a local-only, `[FILL OFFLINE]` preparation checklist without collecting medical records/PII and explicitly refuse clinical interpretation, reference-range analysis, or test-selection advice (`CLINICAL_INTERPRETATION_BOUNDARY_NOTICE`).
4. **Display Source Dates & Route Uncertain Cases to the Facility**:
   - `evaluateSourceFreshness()` tracks `fresh` (<= 90 days), `aging` (91–180 days), and `stale` (> 180 days or invalid) source verification states; `routeUncertainCaseToFacility()` flags unlisted/ambiguous tests, stale sources, unmapped state schedules, live-availability questions, clinical interpretation queries, and urgent symptom alerts, routing citizens directly to the appropriate public-health facility desk or helpline (`104` / `1075` / `108` / `112`).

## Verification
```bash
npx vitest run src/services/issue3337DiagnosticTestEntitlementReferralService.test.js
npx eslint src/services/issue3337DiagnosticTestEntitlementReferralService.js src/services/issue3337DiagnosticTestEntitlementReferralService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
