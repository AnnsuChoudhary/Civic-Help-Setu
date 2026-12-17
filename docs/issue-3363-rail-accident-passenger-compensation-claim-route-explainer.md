# Rail Accident Passenger Compensation Claim Route Explainer (`#3363`)

## Overview
- **Issue**: `#3363` — `[NSOC26][level2][feature] Rail Accident Passenger Compensation Claim Route Explainer`
- **Service Module**: `src/services/issue3363RailAccidentCompensationService.js`
- **Test Suite**: `src/services/issue3363RailAccidentCompensationService.test.js`

## Acceptance Criteria Coverage
1. **Railway Claims Tribunal & Official Railway Guidance Links**:
   - Links strictly to verified `.gov.in` and `.nic.in` sources (`OFFICIAL_RAIL_AND_RCT_SOURCES` & `VERIFIED_HELPLINES`), anchored by:
     - **Railway Claims Tribunal (e-RCT)**: `https://erct.gov.in` (e-filing, Bench jurisdiction directories, cause lists, case status, daily orders)
     - **Ministry of Railways / Indian Railways**: `https://indianrailways.gov.in` (official Railway Board rules, passenger charters, zonal contacts)
     - **India Code**: `https://indiacode.nic.in` (Railways Act, 1989 & Railway Claims Tribunal Act, 1987)
     - **eGazette**: `https://egazette.gov.in` (Railway Accidents and Untoward Incidents (Compensation) Rules, 1990 & Amendment Rules `G.S.R. 1165(E)`)
     - **RailMadad (139)**: `https://railmadad.indianrailways.gov.in`, **NALSA (15100)**: `https://nalsa.gov.in`, **CPGRAMS**: `https://pgportal.gov.in`
   - Includes 90-day source freshness checks (`evaluateSourceFreshness`).

2. **Distinguishing Statutory Compensation, Travel Insurance & Ex-Gratia Assistance**:
   - `COMPENSATION_MECHANISM_DISTINCTIONS` and `compareCompensationMechanisms()` separate:
     - **Statutory Compensation (RCT)**: Statutory strict/no-fault liability under Sections 124 and 124A of the Railways Act, 1989 adjudicated by the Railway Claims Tribunal (Form AA / e-RCT).
     - **Passenger Travel / Personal Accident Insurance**: Private contractual policy (e.g., optional travel insurance opted during e-ticket booking) handled directly by the underwriting general insurer — not adjudicated by the RCT.
     - **Ex-Gratia Assistance**: Discretionary administrative/humanitarian relief announced by the Ministry of Railways, Zonal Railways, or Central/State relief funds; accepting ex-gratia does **not** waive or bar filing a statutory RCT petition.

3. **Family Document Checklist & Limitation-Period Source**:
   - `FAMILY_DOCUMENT_CHECKLIST_ITEMS`, `evaluateFamilyDocumentChecklist()`, and `buildPrintableFamilyClaimSummaryHtml()` organize offline preparation across travel authority, Station Master/GRP/RPF incident reports, medical/injury or fatal post-mortem/death records, Section 123(b) dependency proof, separate insurance/ex-gratia tracking, and RCT Form AA filing — with automatic PII redaction, prohibited-field rejection, and `[FILL OFFLINE]` HTML placeholders.
   - `LIMITATION_PERIOD_GUIDANCE` and `evaluateLimitationTimeline()` document the **1-year statutory limitation period** from the date of occurrence under **Section 17(1)(b)** of the Railway Claims Tribunal Act, 1987 and discretionary condonation of delay for "sufficient cause" under **Section 17(2)**, backed by `https://indiacode.nic.in` and `https://erct.gov.in`.

4. **Non-Guarantee Safeguard**:
   - `NO_GUARANTEE_DISCLAIMER`, `ISSUE_3363_METADATA`, and every assessment/comparison return enforce `guaranteesEligibility: false`, `guaranteesCompensationAmount: false`, and `guaranteedAmountInr: null`. No outcome, condonation approval, or rupee payout is promised or predicted.

## Verification
```bash
npx vitest run src/services/issue3363RailAccidentCompensationService.test.js
npx eslint src/services/issue3363RailAccidentCompensationService.js src/services/issue3363RailAccidentCompensationService.test.js
npm run lint:security
npm run build
```
