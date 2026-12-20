# Railway Luggage Loss, Theft and Damage Reporting Guide (`#3362`)

## Overview
- **Issue**: `#3362` — `[NSOC26][level2][feature] Railway Luggage Loss, Theft and Damage Reporting Guide`
- **Service Module**: `src/services/issue3362RailwayLuggageReportingService.js`
- **Test Suite**: `src/services/issue3362RailwayLuggageReportingService.test.js`

## Acceptance Criteria Coverage

1. **Onboard/Station Reporting & Official Complaint Channels (`ONBOARD_AND_STATION_CHANNELS`, `STEP_BY_STEP_REPORTING_GUIDE`)**:
   - **Onboard Reporting**: Alert the TTE, Train Superintendent (TS), Coach Attendant, or onboard RPF escort immediately; call **139** / file via **RailMadad** (`https://railmadad.indianrailways.gov.in`); obtain the onboard **GRP Complaint Form** for onward transmission to the next GRP post; call **112** for active theft/snatching/drugging.
   - **Station Reporting**: Log a **Station Master Memo / Complaint Book** entry; register a **GRP FIR / Zero FIR** (for theft/tampering) or **Police Lost Report** (for missing items); check **RPF Operation Amanat** and the **Station Lost Property Office (LPO)** (`https://indianrailways.gov.in`); and for booked Brake Van (SLR) / Cloakroom luggage, demand **Open Delivery / Assessment Delivery** and a **Shortage or Damage Certificate** before signing unconditional delivery.
   - **Post-Journey Escalation**: Track RailMadad references, serve written **Section 106** notice within 6 months to the Zonal Railway Chief Commercial Manager (Claims) for booked luggage/parcels (`https://indiacode.nic.in`), escalate unresolved administrative delays on **CPGRAMS** (`https://pgportal.gov.in`), or consult the **Railway Claims Tribunal** (`https://erct.gov.in`) where applicable.

2. **Train, Coach, Berth, Journey & Property Checklist (`JOURNEY_AND_PROPERTY_CHECKLIST_ITEMS`, `evaluateJourneyPropertyChecklist()`)**:
   - Organizes preparation across six domains: `train`, `coach`, `berth`, `journey`, `property`, and `records`.
   - Marks private identifiers (PNR/ticket authority, passenger identity, exact berth details, and electronics IMEI/serial numbers) as `keepOfflineOnlyForOfficialDesk: true`.

3. **Distinguishing Lost Property, Theft (Urgent Police Reporting), and Damaged Luggage (`INCIDENT_CATEGORY_DISTINCTIONS`, `classifyLuggageIncident()`)**:
   - **Lost / Left-Behind Property**: Non-cognizable missing article handled rapidly through RailMadad (139), RPF Operation Amanat, Station LPO, and Police Lost Report; unbooked cabin luggage liability is governed by **Section 100** of the Railways Act, 1989.
   - **Theft, Snatching, Robbery or Tampering**: Cognizable criminal offence requiring **URGENT** police reporting via **112 (ERSS)**, **139**, and **GRP FIR / Zero FIR**, cut-lock/chain preservation, immediate CCTV preservation request, and **1930** (`https://cybercrime.gov.in`) reporting if phones or payment cards were stolen.
   - **Damaged Luggage**: Separates **booked luggage / cloakroom** (Luggage Ticket / Railway Receipt, Open Delivery Damage Certificate, Sections 93/99/103/106) from **unbooked cabin luggage** (Section 100 negligence proof + RailMadad / Station Master memo).

4. **Strict Non-Publication of Passenger Names, PNRs & Contact Details**:
   - `detectProhibitedPublicPii()`, `redactPublicJourneyPii()`, `sanitizePublicSafeReport()`, `buildPublicSafeIncidentSummary()`, and `buildOfflineJourneyRecordSheetHtml()` block and redact passenger names, PNRs, phone numbers, email addresses, and government/financial IDs.
   - Printable offline preparation sheets render passenger names, PNRs, and contact fields strictly as `[FILL OFFLINE — DO NOT PUBLISH]`.

## Verification
```bash
npx vitest run src/services/issue3362RailwayLuggageReportingService.test.js
npx eslint src/services/issue3362RailwayLuggageReportingService.js src/services/issue3362RailwayLuggageReportingService.test.js
npm run lint:security
npm run build
```
