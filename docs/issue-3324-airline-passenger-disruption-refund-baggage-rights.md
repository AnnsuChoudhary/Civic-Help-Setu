# Airline Passenger Disruption, Refund and Baggage-Claim Rights Navigator (`#3324`)

## Overview
- **Issue**: `#3324` — `[NSOC26][level2][feature] Airline Passenger Disruption, Refund and Baggage-Claim Rights Navigator`
- **Domain**: `aviation-passenger-rights-dgca`
- **Source Version**: `2026.12.19-dgca-car-moca-montreal` (last verified `2026-12-19`)
- **Service Module**: [`src/services/issue3324AirlinePassengerDisruptionService.js`](../src/services/issue3324AirlinePassengerDisruptionService.js)
- **Test Suite**: [`src/services/issue3324AirlinePassengerDisruptionService.test.js`](../src/services/issue3324AirlinePassengerDisruptionService.test.js)

## Distinction From General Transport Rights Games & Railway Guidance
- Explicitly distinct from general public-transport practice games (`transitDisruptionGameService.js` / `#3561`) and Indian Railways TDR guidance (`issue3360RailwayRefundTdrService.js` / `#3360`) via `TRANSPORT_GAME_DISTINCTION` and `ISSUE_3324_METADATA.distinctFromTransportGames`:
  - Uses real statutory DGCA Civil Aviation Requirements (CARs), MoCA Passenger Charter rules, Carriage by Air Act / Montreal Convention caps, and official grievance portals rather than fictional game routes or scoring.

## Regulatory Instruments & Effective Dates
- **DGCA CAR Section 3, Series M, Part IV** (*Denied Boarding, Flight Cancellations & Delays*): Original effective `2010-08-15`; **Revision 4 effective `2023-02-15`**.
- **DGCA CAR Section 3, Series M, Part II** (*Refund of Airline Tickets*): Original effective `2008-05-22`; **Revision 3 effective `2026-03-26`** (7-day credit card refund, immediate cash refund, 14-working-day OTA/agent refund with airline onus, 48-hour direct-website look-in option, mandatory statutory tax/UDF/PSF refund, no forced credit shells).
- **MoCA / DGCA Passenger Charter**: Effective `2019-02-27` (including ₹20,000 domestic checked-baggage liability cap).
- **Carriage by Air Act, 1972 & Montreal Convention, 1999**: India accession effective `2009-07-01`; ICAO international baggage liability cap revised to **1,519 SDRs** effective **`2024-12-28`** (previously 1,288 SDRs).
- **Consumer Protection Act, 2019**: Effective `2020-07-20` (2-year statutory limitation for Consumer Commission filing).

## Acceptance Criteria Coverage
1. **Separate Each Disruption Type & Show Applicable DGCA/CAR Guidance**:
   - `DISRUPTION_GUIDANCE_CATALOG` and dedicated evaluators (`evaluateFlightCancellationGuidance`, `evaluateFlightDelayGuidance`, `evaluateDeniedBoardingGuidance`, `evaluateBaggageClaimGuidance`, `evaluateTicketRefundGuidance`, and `evaluateDisruptionRights`) separate notice windows, block-time thresholds, care duties vs. cash compensation caps, domestic vs. international baggage rules, and refund timelines.
2. **Airline-First Complaint Steps & Escalation Channels**:
   - `AIRLINE_FIRST_COMPLAINT_STEPS`, `ESCALATION_CHANNELS`, and `buildAirlineComplaintAndEscalationPlan()` enforce the airline-first path (Airport Desk / PIR → Airline Customer Care → Airline Nodal Officer → Airline Appellate Authority) before regulatory escalation to **AirSewa** (`https://airsewa.gov.in`), **National Consumer Helpline** (`https://consumerhelpline.gov.in` / `1915`), **CPGRAMS** (`https://pgportal.gov.in`), and **e-Jagriti / e-Daakhil** (`https://e-jagriti.gov.in` / `https://edaakhil.nic.in`).
3. **Travel-Document & Expense-Evidence Checklist**:
   - `TRAVEL_DOCUMENT_AND_EXPENSE_CHECKLIST_ITEMS` and `generateTravelDocumentAndExpenseChecklist()` tailor mandatory/recommended document and itemized expense checks by disruption type and sector while redacting sensitive PII, card numbers, UPI IDs, and secrets (`sanitizePassengerText`, `detectSensitivePII`) and producing XSS-safe printable HTML (`buildPrintableAirlineDisputeSummaryHtml`).
4. **Show Effective Dates & Avoid Guaranteeing Compensation Without Checking Rule Conditions**:
   - Every evaluation returns `compensationGuaranteed: false`, `requiresRuleConditionVerification: true`, `effectiveDates`, `unmetConditions`, `unverifiedConditions`, and `EFFECTIVE_DATE_AND_CONDITION_DISCLAIMER`.

## Verification
```bash
npx vitest run src/services/issue3324AirlinePassengerDisruptionService.test.js
npx eslint src/services/issue3324AirlinePassengerDisruptionService.js src/services/issue3324AirlinePassengerDisruptionService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
