# Vehicle Hypothecation Termination and RC Update Preparation Guide (`#3368`)

## Overview
- **Issue**: #3368 (`[NSOC26][level2][feature] Vehicle Hypothecation Termination and RC Update Preparation Guide`)
- **Domain**: `transport-vehicle-hypothecation-rc-update`
- **Service Module**: `src/services/issue3368VehicleHypothecationTerminationService.js`
- **Test Suite**: `src/services/issue3368VehicleHypothecationTerminationService.test.js`

## Implemented Capabilities
1. **Financier NOC, Form 35 & State RTO Process Grounded in Official Sources (`FINANCIER_NOC_AND_FORM35_GUIDE`, `PARIVAHAN_RTO_STEPS`, `getStateRtoProcessGuide`, `OFFICIAL_SOURCES`)**:
   - Explains **Form 35** (Notice of Termination of Hire-Purchase / Lease / Hypothecation Agreement) under **Section 51(3) of the Motor Vehicles Act, 1988** and **Rule 61(1) of the Central Motor Vehicles Rules (CMVR), 1989** along with CMVR Rule 81 fee requirements.
   - Explains **Financier NOC / Loan Closure Letter** requirements, typical 90-day NOC validity (`evaluateNocValidity`), duplicate/triplicate Form 35 execution with bank seal, digital Vahan push, and RBI's 30-day document/charge release timeline (`RBI/2023-24/60`) with RBI CMS Ombudsman escalation.
   - Details State RTO & Parivahan Vahan 4.0 workflows across Delhi, Maharashtra, Karnataka, Uttar Pradesh, Tamil Nadu, and Other States/UTs (distinguishing faceless Aadhaar-authenticated workflows from hybrid/counter verification cases).
   - Links strictly to verified `.gov.in` / `.nic.in` / `rbi.org.in` portals (`parivahan.gov.in`, `vahan.parivahan.gov.in`, `morth.nic.in`, `indiacode.nic.in`, `digilocker.gov.in`, `rbi.org.in`, `cms.rbi.org.in`, and state transport portals) with 90-day freshness validation (`checkOfficialSourceFreshness`).
2. **Document Checklist & Local-Only Follow-Up Tracker (`DOCUMENT_CHECKLIST`, `evaluateChecklistReadiness`, `buildFollowUpMilestones`, `saveHypothecationTracker`, `buildPrintableHypothecationGuideHtml`)**:
   - Structured 9-item document checklist across financier closure, vehicle compliance (original RC, active insurance, valid PUC), Parivahan/RTO submission (Rule 81 receipt), and post-approval confirmation.
   - Deterministic reminder milestones anchored to loan closure date (Day 15 follow-up, Day 30 RBI deadline), NOC issue date (Day 60 urgency check, Day 90 expiry cutoff), and Parivahan submission date (Day 7 status check, Day 21 DigiLocker/Vahan verification, Day 30 State Transport/RTPS follow-up).
   - Local-only `localStorage` tracker (`civic_vehicle_hypothecation_tracker_v1`) with PII key rejection, regex redaction for free-text notes, and XSS-safe printable HTML preparation packet with `[FILL OFFLINE]` placeholders.
3. **Loan Closure vs. Actual RC Record Update Distinction (`LOAN_CLOSURE_VS_RC_UPDATE_DISTINCTIONS`, `LOAN_CLOSURE_VS_RC_DISTINCTION_NOTICE`)**:
   - Explicitly separates Stage A (Loan Closure with Financier), Stage B (Parivahan / RTO Filing Pending Approval), and Stage C (Official RC Record Update Confirmed in Vahan Form 24 / DigiLocker / Updated Physical RC).
4. **Strict Official-Record Guardrail (`evaluateHypothecationRemovalStatus`, `NEVER_CLAIM_REMOVED_DISCLAIMER`)**:
   - Never claims hypothecation is removed based solely on loan payoff, Closure Letter, Financier NOC, Form 35, Parivahan submission, or even an unverified RTO approval status; requires explicit official confirmation (`officialVahanOrParivahanConfirmed`, `updatedRcOrOfficialRecordVerified`, `financierEntryClearedOnOfficialRecord`, non-empty `officialVerificationSource`, and `officialVerificationDate`).
   - Blocks premature claims (`prematureClaimBlocked: true`) and prevents saving `OFFICIAL_RC_RECORD_CONFIRMED_CLEAR` tracker state until official verification criteria pass.

## Verification
```bash
npx vitest run src/services/issue3368VehicleHypothecationTerminationService.test.js
npm run lint
npm run lint:security
npm run build
```
