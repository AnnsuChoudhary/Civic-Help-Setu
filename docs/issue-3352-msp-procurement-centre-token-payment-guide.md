# Minimum Support Price (MSP) Procurement Centre Token and Payment Status Guide (`#3352`)

## Overview
- **Issue**: `#3352` — `[NSOC26][level2][feature] Minimum Support Price Procurement Centre Token and Payment Status Guide`
- **Service Module**: `src/services/issue3352MspProcurementGuideService.js`
- **Test Suite**: `src/services/issue3352MspProcurementGuideService.test.js`

## Scope Boundary (No Duplication)
- Explains the official MSP procurement workflow for notified crops across pre-season registration, land/crop verification, token/slot allotment, Fair Average Quality (FAQ) checks, electronic weighment & sale receipts, and DBT/PFMS payment reference follow-up (`SCOPE_BOUNDARY_NOTE`).
- Explicitly avoids duplicating:
  - PMFBY crop insurance claim rejection appeals (`src/services/issue3351CropInsuranceRejectionAppealService.js`)
  - Soil Health Card retrieval and soil-parameter guidance (`src/services/issue3354SoilHealthCardService.js`)
  - Agricultural electricity pump-set tariff rights (`src/services/issue3358AgriElectricityPumpTariffService.js`)
  - Land consolidation and chak road objections (`src/services/issue3359LandConsolidationChakRoadService.js`)

## Acceptance Criteria Coverage

1. **State & Crop-Specific Official Procurement Sources (`OFFICIAL_NATIONAL_PROCUREMENT_SOURCES`, `NOTIFIED_CROP_PROFILES`, `STATE_PROCUREMENT_PORTALS`, `routeStateAndCropProcurement()`)**:
   - Links to official `.gov.in` / `.nic.in` national portals (`DFPD`, `FCI`, `DA&FW / PSS`, `CACP`, `PFMS`, `e-NAM`, `Kisan Call Centre`, `CPGRAMS`).
   - Covers 10 crop profiles across Central Pool Foodgrains (`Paddy`, `Wheat`), `Coarse Grains`, PSS `Pulses`, PSS `Oilseeds`, `Cotton` (CCI), `Raw Jute` (JCI), `Copra`, plus clear non-MSP boundaries for `Sugarcane` (FRP/SAP) and `Non-Notified Horticultural Crops`.
   - Covers 15 major agricultural states (`PB`, `HR`, `UP`, `MP`, `MH`, `RJ`, `GJ`, `BR`, `OD`, `CG`, `AP`, `TG`, `TN`, `KA`, `WB`) with official state procurement & mandi portals, state-specific land-record and sale-receipt terminology, helplines, and 90-day verification freshness checks (`evaluatePortalVerificationFreshness()`).

2. **Distinguish MSP Announcement from Actual Procurement Eligibility & Centre Operations (`MSP_VS_PROCUREMENT_DISTINCTION`, `distinguishMspFromProcurementEligibility()`)**:
   - Separates Union Cabinet (CCEA) MSP announcement from state crop/centre notification, verified registration & sowing records (`Girdawari` / `e-Crop` / `Satbara` / `Khatauni`), Fair Average Quality (FAQ) compliance, and active centre operational constraints (marketing windows, slot capacity, bardana, and per-acre/PSS quantity caps).

3. **End-to-End Process, Quality Checks & Payment Reference Follow-Up (`PROCUREMENT_WORKFLOW_STAGES`, `QUALITY_CHECK_FAQ_NORMS`, `QUALITY_REJECTION_SAFEGUARDS`, `PAYMENT_DELAY_CAUSES_AND_REMEDIES`, `PAYMENT_ESCALATION_LADDER`, `getProcurementProcessGuide()`, `explainQualityCheckAndPaymentFollowup()`)**:
   - Details all 6 stages from Pre-Season Registration to DBT/PFMS Payment Reference Follow-Up.
   - Explains FAQ quality metrics (moisture %, foreign matter, damaged/discoloured, shrivelled/broken/weevilled grains) and farmer safeguards (calibrated meter observation, right to clean/dry, written rejection memo, ban on illegal `katoti`).
   - Maps common DBT payment delay root causes (un-uploaded centre voucher, inactive NPCI mapper, IFSC/account mismatch, Jan Dhan limit, pending treasury release) and a 4-level escalation ladder.

4. **Farmer Checklist for Land/Crop Records & Sale Receipts (`FARMER_RECORD_CHECKLIST_ITEMS`, `buildFarmerProcurementChecklist()`)**:
   - Tracks 8 essential land, crop-sowing, tenancy/joint-holder consent, registration/token, bank-readiness, weighment/FAQ, and official sale-receipt (`J-Form` / `Procurement Slip` / `Truck Chit`) items across `OWNER_CULTIVATOR`, `JOINT_KHATA_FARMER`, and `TENANT_OR_SHARECROPPER` profiles.

5. **Explicit Live Token/Payment Unavailability Guardrail & Zero-Credential Privacy (`LIVE_FEED_DISCLAIMER_LABEL`, `LIVE_DATA_AVAILABILITY_POLICY`, `getLiveStatusDisclaimer()`, `sanitizeFarmerProcurementInput()`, `buildMspProcurementPrepSheetHtml()`)**:
   - Explicitly labels live token and payment data as `LIVE TOKEN & PAYMENT DATA UNAVAILABLE — NO AUTHORITATIVE FEED CONNECTED` unless connected to a validated `https://*.gov.in` / `https://*.nic.in` feed with an ISO-8601 timestamp.
   - Redacts Aadhaar, PAN, bank account numbers, IFSCs, mobile numbers, OTPs, and PINs, and builds an XSS-escaped offline preparation sheet.

## Verification
```bash
npx vitest run src/services/issue3352MspProcurementGuideService.test.js
npx eslint src/services/issue3352MspProcurementGuideService.js src/services/issue3352MspProcurementGuideService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
