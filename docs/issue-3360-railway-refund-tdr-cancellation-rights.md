# Railway Passenger Refund, TDR and Ticket-Cancellation Rights Navigator (`#3360`)

## Overview
- **Issue**: `#3360` — `[NSOC26][level2][feature] Railway Passenger Refund, TDR and Ticket-Cancellation Rights Navigator`
- **Service Module**: `src/services/issue3360RailwayRefundTdrService.js`
- **Test Suite**: `src/services/issue3360RailwayRefundTdrService.test.js`

## Distinction From Airline Disruption Guidance
- Explains Indian Railways / IRCTC rules under the **Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015** and IRCTC TDR guidelines (`RAILWAY_VS_AIRLINE_GUIDANCE_DISTINCTION`, `getCancellationAndTdrGuidance()`), explicitly separate from DGCA airline Civil Aviation Requirements (CAR Section 3, Series M, Part IV):
  - No DGCA-style denied-boarding cash compensation, hotel stay vouchers, meal entitlements, or airline credit shells.
  - Delay >3 hours grants a full base-fare refund only when cancelled / TDR filed **before actual departure** at the boarding station.
  - Post-charting, AC failure, lower-class travel, and partially used journeys rely on **Ticket Deposit Receipt (TDR)** filings plus **TTE / Guard / Station Master Certificates (GC / EFT)**.

## Acceptance Criteria Coverage

1. **Separate E-Ticket, Counter-Ticket, Waitlisted, Confirmed, RAC & Partially Used Journeys (`CHANNEL_SEPARATION_RULES`, `JOURNEY_STATE_PROCEDURES`)**:
   - **E-Tickets (`e_ticket`)**: Cancelled / TDR-filed strictly online on `https://www.irctc.co.in`; electronic refund to original payment source; fully waitlisted e-tickets after charting auto-cancel with clerkage deduction.
   - **Counter Tickets (`counter_ticket`)**: Cancelled physically at PRS counters (or online via `https://www.operations.irctc.co.in` / Helpline `139` OTP with cash collection at PRS counter); online e-ticket TDR is **not** available for PRS tickets; counter waitlisted tickets are not auto-refunded to bank accounts.
   - **Confirmed / Tatkal / RAC / Waitlisted / Partially Used**: Covers confirmed slab rules, Tatkal zero normal refund vs. railway-disruption exceptions, RAC/WL 30-minute cutoff & party ticket rule, and partially used journeys requiring GC/EFT within 72 hours.

2. **Applicable Deadlines, Deductions & Official Source Links (`CONFIRMED_CANCELLATION_SLABS`, `RAIL_CLASS_MINIMUM_CHARGES`, `TDR_SCENARIO_RULES`, `OFFICIAL_RAILWAY_REFUND_SOURCES`)**:
   - Confirmed slabs: `>48h` flat minimum (`1A/EC` ₹240, `FC/2A` ₹200, `3A/3E/CC` ₹180, `SL` ₹120, `2S` ₹60 + GST for AC/FC), `48h–12h` (25% or flat min), `12h–4h` (50% or flat min), `<4h` (0% normal refund).
   - RAC & Waitlisted clerkage: ₹60/passenger (+ GST for AC) up to 30 minutes before scheduled departure.
   - TDR timelines: Train late >3h (before actual departure), train cancelled (e-ticket auto / counter 72h), AC failure (20h of actual arrival), lower-class travel (48h of TTE certificate), partially used/short-terminated (72h of arrival/termination).
   - Official links: `https://www.irctc.co.in`, `https://contents.irctc.co.in`, `https://www.operations.irctc.co.in`, `https://indianrailways.gov.in`, `https://www.indianrail.gov.in`, `https://enquiry.indianrail.gov.in`, `https://railmadad.indianrailways.gov.in`, `https://pgportal.gov.in`.

3. **Local Journey / Reference Checklist Without Login Credentials (`LOCAL_JOURNEY_CHECKLIST_ITEMS`, `evaluateLocalJourneyChecklist()`, `sanitizeLocalJourneyPayload()`, `preventCredentialCollection()`, `buildOfflineRefundPrepSheetHtml()`)**:
   - Enforces `requestsLoginCredentials: false`, `asksForIrctcPassword: false`, `asksForOtpOrPin: false`, and `storesCredentials: false`.
   - Strips and redacts IRCTC usernames/passwords, OTPs, PINs/UPI PINs, CVVs, card numbers, PNRs, and contact PII, and generates an XSS-safe offline printable preparation sheet.

4. **Indicative Refund Labeling & Official Transaction Status Deferral (`estimateIndicativeRefund()`, `INDICATIVE_REFUND_DISCLAIMER`)**:
   - Every refund estimate explicitly carries `isIndicativeEstimate: true`, `estimateLabel: 'INDICATIVE ESTIMATE ONLY — DEFER TO OFFICIAL TRANSACTION STATUS'`, `defersToOfficialTransactionStatus: true`, GST/convenience-fee caveats, and official verification links.

## Verification
```bash
npx vitest run src/services/issue3360RailwayRefundTdrService.test.js
npx eslint src/services/issue3360RailwayRefundTdrService.js src/services/issue3360RailwayRefundTdrService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
