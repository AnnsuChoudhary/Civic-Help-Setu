# Agricultural Electricity Connection and Pump-Set Tariff Rights Explainer (`#3358`)

## Overview
- **Issue**: `#3358` — `[NSOC26][level2][feature] Agricultural Electricity Connection and Pump-Set Tariff Rights Explainer`
- **Service Module**: `src/services/issue3358AgriElectricityPumpTariffService.js`
- **Test Suite**: `src/services/issue3358AgriElectricityPumpTariffService.test.js`

## Scope Boundary (No Duplication)
- Focuses strictly on agricultural pump-set electricity connections, state SERC agricultural tariff orders with effective dates, connection stages/statuses, farm/water/land documentation, agricultural field-meter issues, and farmer disconnection/inspection/DT safeguards (`SCOPE_BOUNDARY_NOTE`).
- Explicitly avoids duplicating:
  - Generic kWh bill spike / anomaly detection (`src/services/electricityConsumerService.js` — `diagnoseDefectiveMeterAndBilling`)
  - General electricity consumer Rule 11 SoP & generic disconnection calculators (`src/services/electricityConsumerService.js`)
  - Standard property-sale / inheritance consumer-name transfers (`src/services/electricityConnectionTransferService.js`)

## Acceptance Criteria Coverage

1. **Route by State DISCOM and Tariff Order with Effective Dates (`STATE_DISCOM_AGRICULTURAL_ROUTES`, `routeByStateDiscomAndTariffOrder()`, `evaluateTariffOrderValidity()`)**:
   - Covers 12 major agricultural states and their DISCOMs (`MH` MSEDCL, `UP` UPPCL discoms, `PB` PSPCL, `MP` MPMKVVCL/MPPKVVCL/MPPoKVVCL, `TN` TNPDCL, `KA` BESCOM/HESCOM/MESCOM/GESCOM/CESCOM, `GJ` PGVCL/DGVCL/MGVCL/UGVCL, `RJ` JVVNL/AVVNL/JdVVNL, `AP` APSPDCL/APEPDCL, `TG` TGSPDCL/TGNPDCL, `HR` UHBVN/DHBVN, `BR` NBPDCL/SBPDCL), with `Forum of Regulators` + `CPGRAMS` fallback.
   - Tracks `effectiveFrom`, `effectiveTo`, `lastVerified`, and evaluates `ACTIVE`, `UPCOMING`, or `EXPIRED_CHECK_LATEST_SERC_ORDER` against the queried date.

2. **Explain Connection Status and Category-Specific Documents (`CONNECTION_APPLICATION_STAGES`, `CONNECTION_STATUS_CODES`, `explainConnectionStatus()`, `PUMP_TARIFF_CATEGORIES`, `getCategoryDocumentsAndReadiness()`)**:
   - Explains all 7 connection stages from registration to meter sealing & energisation, plus 8 connection status codes with SLA delay detection.
   - Separates 6 agricultural tariff categories (LT Metered, LT Flat-Rate HP, HT Lift Irrigation/Cooperative, Seasonal/Temporary, PM-KUSUM Solarized Feeder, and Allied-Agri/Section 126 misuse boundary).
   - Maps category-specific documents across 6 applicant profiles (individual owner, tenant/sharecropper, joint owners, cooperative lift society, PM-KUSUM solar, load enhancement/conversion) and water-source / dark-zone groundwater clearances.

3. **Agricultural Meter Issues & Disconnection / Complaint Safeguards + Regulator & CGRF Links (`AGRI_METER_ISSUES`, `diagnoseAgriMeterIssue()`, `DISCONNECTION_AND_COMPLAINT_SAFEGUARDS`, `evaluateFarmerSafeguards()`, `GRIEVANCE_ESCALATION_LADDER`)**:
   - Covers burnt/weather-damaged meters, stolen pole-mounted meters (e-FIR protection), stopped/blank displays, unmetered-to-metered migration, and DT/feeder-level allocation disputes.
   - Evaluates 15-day written notice (Section 56(1)), State Treasury subsidy-release delay protection (Section 65), seasonal/permanent disconnection fixed-charge stoppage, Section 126 vs. Section 135 inspection safeguards, and burnt agricultural DT replacement rights.
   - Links directly to each State Electricity Regulatory Commission (SERC), DISCOM CGRF, and Electricity Ombudsman (`Section 42(5)` / `Section 42(6)`).

4. **Privacy-by-Default & Zero-Credential Safeguards (`sanitizeFarmerInput()`, `buildAgriElectricityPrepSheetHtml()`)**:
   - Strips and redacts Aadhaar, PAN, OTPs, PINs, bank account numbers, IFSCs, and passwords, and builds an XSS-escaped offline preparation sheet.

## Verification
```bash
npx vitest run src/services/issue3358AgriElectricityPumpTariffService.test.js
npx eslint src/services/issue3358AgriElectricityPumpTariffService.js src/services/issue3358AgriElectricityPumpTariffService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
