# Agricultural Land Soil-Health Card Record Retrieval and Correction Assistant (`#3354`)

## Overview
- **Issue**: `#3354` — `[NSOC26][level2][feature] Agricultural Land Soil-Health Card Record Retrieval and Correction Assistant`
- **Service Module**: `src/services/issue3354SoilHealthCardService.js`
- **Test Suite**: `src/services/issue3354SoilHealthCardService.test.js`

## Scope Boundary (No Duplication & Non-Prescriptive Guardrails)
- Helps farmers retrieve or correct Soil Health Card (SHC) records and understand soil-test parameter meanings, units, rating bands, and sampling limits (`SCOPE_BOUNDARY_NOTE`, `AGRONOMIC_BOUNDARY_POLICY`).
- Explicitly enforces **no crop-specific chemical fertilizer or pesticide dosage prescriptions** (`prescribesChemicalDosage: false`, `prescribesCropSpecificFertilizer: false`) and directs all agronomic decisions to qualified extension officers (`defersAgronomicDecisionsToExtensionOfficers: true`).
- Explicitly avoids duplicating:
  - Crop insurance claim rejection appeals (`src/services/issue3351CropInsuranceRejectionAppealService.js`)
  - Land consolidation and chak road objections (`src/services/issue3359LandConsolidationChakRoadService.js`)
  - Agricultural electricity pump-set tariff rights (`src/services/issue3358AgriElectricityPumpTariffService.js`)

## Acceptance Criteria Coverage

1. **Official Soil Health Card Portal & State Soil-Testing Laboratories (`OFFICIAL_SHC_PORTALS`, `STATE_SOIL_TESTING_LAB_ROUTES`, `routeSoilHealthPortalAndLab()`, `getShcRetrievalGuide()`)**:
   - Links directly to the official National Soil Health Card portal (`https://soilhealth.dac.gov.in`), Farmer's Portal (`https://farmer.gov.in`), ICAR-KVK Portal (`https://kvk.icar.gov.in`), ICAR-IISS (`https://iiss.icar.gov.in`), Kisan Call Centre (`https://dackkms.gov.in` / `1800-180-1551`), and CPGRAMS (`https://pgportal.gov.in`).
   - Covers 14 major agricultural states (`MH`, `UP`, `PB`, `MP`, `TN`, `KA`, `GJ`, `RJ`, `AP`, `TG`, `HR`, `BR`, `WB`, `OR`) with State Agriculture Department portals, District Soil-Testing Laboratory (STL) networks, correction offices, State Agricultural University (SAU) networks, and 90-day verification freshness checks (`evaluatePortalVerificationFreshness()`).
   - Explains 3 official retrieval channels (`shc_portal_print`, `csc_or_vlw_assisted`, `stl_or_kvk_counter`) and 4 retrieval troubleshooting scenarios (`RECORD_NOT_FOUND_ONLINE`, `SAMPLE_STATUS_PENDING_AT_LAB`, `OLD_CYCLE_CARD_EXPIRED`, `COMPOSITE_GRID_SAMPLE_MAPPING`).

2. **Explain Units and Nutrient Terms Without Prescribing Crop-Specific Chemical Dosage (`UNIT_EXPLANATIONS`, `SOIL_TEST_PARAMETERS`, `SOIL_TEST_INTERPRETATION_LIMITS`, `explainSoilParameter()`, `interpretSoilHealthCardSummary()`, `checkCropDosageRequestRefusal()`)**:
   - Explains all 5 SHC measurement units (`pH`, `dS/m`, `%`, `kg/ha`, `ppm` / `mg/kg`) and clarifies that `kg/ha` is an extractable topsoil fertility index, not a fertilizer weight prescription.
   - Explains all 12 standard SHC parameters (`pH`, `EC`, `OC`, `N`, `P`, `K`, `S`, `Zn`, `B`, `Fe`, `Mn`, `Cu`) with standard rating bands, plausibility checks, and analytical/sampling limits.
   - Automatically detects crop-specific chemical dosage requests (`urea`, `dap`, `mop`, `npk`, `dosage`, etc.) and refuses safely with a referral to qualified Extension Officers.

3. **Correction Request Checklist for Mismatched Plot or Farmer Details (`CORRECTION_MISMATCH_CATEGORIES`, `CORRECTION_SUPPORTING_DOCUMENTS`, `CORRECTION_WORKFLOW_STEPS`, `buildCorrectionRequestChecklist()`)**:
   - Covers 6 mismatch categories: farmer/guardian name mismatch, Khasra/Survey/Gat plot mismatch, land area/irrigation status mismatch, GPS/barcode/sample mismatch, outdated mobile linkage, and suspected lab-result anomaly.
   - Distinguishes portal metadata fixes from physical re-sampling / lab-register audits and tracks mandatory vs. optional document readiness.

4. **Direct Agronomic Decisions to Qualified Extension Officers + Zero-Credential Privacy (`EXTENSION_OFFICER_ROLES`, `getExtensionOfficerReferral()`, `sanitizeFarmerSoilInput()`, `buildSoilHealthPrepSheetHtml()`)**:
   - Routes crop-specific fertilizer, reclamation, water-soil compatibility, and micronutrient decisions to Block Technology Managers (`BTM`/`ATM`), Agriculture Development Officers (`ADO`), District KVK Soil Scientists (`https://kvk.icar.gov.in`), District STL Chemists, and Kisan Call Centre (`1800-180-1551`).
   - Strips/redacts Aadhaar, PAN, mobile numbers, OTPs, PINs, bank/IFSC details, and generates an XSS-escaped offline preparation sheet.

## Verification
```bash
npx vitest run src/services/issue3354SoilHealthCardService.test.js
npx eslint src/services/issue3354SoilHealthCardService.js src/services/issue3354SoilHealthCardService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
