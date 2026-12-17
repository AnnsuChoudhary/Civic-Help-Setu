# Inter-State Bus Permit and Passenger Operator Complaint Reference (`#3365`)

## Overview
- **Issue**: `#3365` — `[NSOC26][level2][feature] Inter-State Bus Permit and Passenger Operator Complaint Reference`
- **Service Module**: `src/services/issue3365InterStateBusPermitService.js`
- **Test Suite**: `src/services/issue3365InterStateBusPermitService.test.js`

## Acceptance Criteria Coverage
1. **Public State Transport Department Permit & Vehicle Verification Sources**:
   - Links strictly to verified `.gov.in` and `.nic.in` portals (`OFFICIAL_NATIONAL_SOURCES` & `STATE_TRANSPORT_VERIFICATION_SOURCES`), anchored by **Parivahan Sewa** (`https://parivahan.gov.in`), **Vahan Citizen Portal** (`https://vahan.parivahan.gov.in`), **MoRTH** (`https://morth.nic.in`), **India Code** (`https://indiacode.nic.in`), and state transport portals across Delhi, Maharashtra, Karnataka, Uttar Pradesh, Tamil Nadu, Rajasthan, Gujarat, Kerala, Telangana, plus national fallback (`other_state_ut`), with 90-day freshness validation (`evaluateSourceFreshness`).
   - Clearly defines `PUBLIC_VERIFICATION_BOUNDARY` distinguishing publicly disclosed fields (registration status, vehicle class, permit category/validity, fitness, insurance, PUC) from masked/non-public private vehicle-owner records.
   - Explains inter-state permit types (`PERMIT_CATEGORY_GUIDE`): Stage Carriage (MV Act Sections 70–72), Contract Carriage (Sections 73–74), All India Tourist Permit — AITP (Section 88(9) & 2023 Rules), and Reciprocal Inter-State Agreement Permits (Section 88(5)–(6)).
2. **Passenger Service Complaints vs. Regulatory Permit Enforcement**:
   - `PASSENGER_SERVICE_VS_REGULATORY_DISTINCTIONS` and `classifyComplaintAndRoute()` separate:
     - **Passenger Service / Consumer Complaints** (fare refunds, cancellations, promised AC/sleeper failures, boarding/baggage disputes -> Operator/Aggregator/SRTC Desk -> National Consumer Helpline `1915` / `https://consumerhelpline.gov.in` / Consumer Commission).
     - **Regulatory Permit Enforcement** (unpermitted operations under Sec 66/192A, expired AITP/fitness/insurance, missing inter-state counter-signature under Sec 88, contract carriage illegally operating stage-carriage pickups, missing AIS-140 VLTD/panic buttons, overloading -> Origin/Transit/Destination STA / RTO Enforcement Wing -> CPGRAMS `https://pgportal.gov.in`).
     - **Immediate Safety Emergency** (drunk/reckless driving, unsafe highway abandonment, blocked exits/harassment -> immediate `112` ERSS / `1033` NHAI dispatch).
   - Supports dual-track routing (`isDualTrack`) reminding passengers that RTO permit enforcement does not automatically process private ticket refunds.
3. **Safe Incident and Ticket Evidence Checklist**:
   - `SAFE_EVIDENCE_CHECKLIST_ITEMS` and `evaluateEvidenceChecklist()` guide passengers to capture safe, factual ticket/PNR, route corridor, visible registration plate, Vahan public check status/date, neutral chronology, and official reference IDs without bystander PII.
   - `buildPrintableComplaintReferenceHtml()` generates an XSS-safe offline reference sheet using `[FILL OFFLINE]` placeholders.
4. **No Unverified Allegations or Private Vehicle-Owner Data Published**:
   - `hasPrivateOwnerOrSensitivePii()`, `redactPrivateOwnerAndPiiText()`, `detectUnverifiedOrDefamatoryLanguage()`, `assessPublicationSafety()`, `sanitizeComplaintPrepInput()`, and `saveLocalComplaintPrep()` block and redact private vehicle-owner records (owner name/address/phone/email, chassis/engine numbers), passenger PII (Aadhaar, PAN, mobile, email, bank/UPI/OTP), and unverified or defamatory allegations (`canPublish: false`, `recommendedMode: 'private_official_filing_only'`).

## Verification
```bash
npx vitest run src/services/issue3365InterStateBusPermitService.test.js
npx eslint src/services/issue3365InterStateBusPermitService.js src/services/issue3365InterStateBusPermitService.test.js
npm run lint:security
npm run build
```
