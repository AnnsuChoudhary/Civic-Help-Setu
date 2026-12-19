# Agricultural Produce Market Yard Weighment and Assaying Dispute Guide (`#3350`)

## Overview
- **Issue**: `#3350` — `[NSOC26][level2][feature] Agricultural Produce Market Yard Weighment and Assaying Dispute Guide`
- **Service Module**: `src/services/issue3350ApmcWeighmentAssayingDisputeService.js`
- **Test Suite**: `src/services/issue3350ApmcWeighmentAssayingDisputeService.test.js`

## Scope Boundary (No Duplication)
- Helps farmers understand official market-yard weighment slips, lot/auction records, grading/assaying terminology, state APMC/market committee rules, official complaint routes, private evidence checklists, and regulated vs. private procurement contract differences (`SCOPE_BOUNDARY_NOTE`).
- Explicitly avoids duplicating:
  - MSP procurement centre token and DBT payment status (`src/services/issue3352MspProcurementGuideService.js`)
  - PMFBY crop insurance claim rejection appeals (`src/services/issue3351CropInsuranceRejectionAppealService.js`)
  - Soil Health Card retrieval and soil-parameter guidance (`src/services/issue3354SoilHealthCardService.js`)
  - Agricultural electricity pump-set tariff rights (`src/services/issue3358AgriElectricityPumpTariffService.js`)
  - Land consolidation and chak road objections (`src/services/issue3359LandConsolidationChakRoadService.js`)

## Acceptance Criteria Coverage

1. **Explain Weighment Slip, Lot/Auction Record & Assaying Terminology (`MARKET_YARD_TERMINOLOGY`, `TERMINOLOGY_CATEGORIES`, `explainWeighmentAndAssayingTerm()`)**:
   - Covers `Weighment Slip (Tulaai / Kata / Dharmakanta Parchi)`, `Gross / Tare / Net Weight`, `Legal Metrology Verification Seal & Calibration`, `Gate Entry Pass & Lot ID`, `Lot / Auction Record (Neelam Register / Tak-Patti)`, `Statutory Sale Bill (J-Form / 6R / Mandi Patti)`, `Assaying (Gunvatta Parikshan)`, `Composite Representative Sample & Sealed Counter-Sample`, `Assaying Certificate`, `Re-Assaying & Quality Arbitration`, and unlawful `Katoti / Karda / Dhalta` cuts.

2. **Link to State APMC / Market Committee Rules & Official Complaint Contacts (`NATIONAL_MARKET_AND_DISPUTE_SOURCES`, `STATE_APMC_DISPUTE_DIRECTORY`, `routeStateApmcRulesAndContacts()`, `evaluateSourceVerificationFreshness()`)**:
   - Links strictly to verified `https://*.gov.in` / `https://*.nic.in` portals (`e-NAM`, `DMI / AGMARK`, `AGMARKNET`, `Legal Metrology`, `National Consumer Helpline`, `DA&FW`, `CPGRAMS`) and 15 state agricultural marketing portals (`PB`, `HR`, `UP`, `MP`, `MH`, `RJ`, `GJ`, `BR`, `OD`, `CG`, `AP`, `TG`, `TN`, `KA`, `WB`).
   - Highlights the Bihar APMC repeal exception (routing farmers to PACS, Legal Metrology, and SDO/Bihar Public Grievance Redressal instead of non-existent APMC committees) and enforces a 90-day source verification freshness check.

3. **Private Evidence Checklist for Receipts, Sample Slips & Dates (`EVIDENCE_CHECKLIST_ITEMS`, `buildPrivateEvidenceChecklist()`, `sanitizeDisputeInput()`, `buildDisputeEvidencePrepHtml()`)**:
   - Evaluates 8 private evidence items across receipts, sealed counter-samples, lab reports, spot written objections before lot lifting (`Uthaan`), and critical timestamps/dates.
   - Keeps all checklist state strictly local/non-server (`storesPrivateEvidenceOnServer: false`), redacts accidental PII/credentials (`aadhaar`, `pan`, `bankAccount`, `ifsc`, `upi`, `mobile`, `otp`, `password`), and exports an XSS-escaped offline HTML preparation sheet.

4. **Distinguish Regulated Market Procedures from Private Procurement Contracts (`REGULATED_MARKET_VS_PRIVATE_CONTRACT`, `distinguishMarketProcedureVsPrivateContract()`)**:
   - Compares governing law, price discovery & post-auction finality, weighment/tare rules, assaying/re-assaying rights, and dispute forums across regulated APMC yards, state-licensed private/direct-purchase markets, and bilateral private procurement contracts.

## Verification
```bash
npx vitest run src/services/issue3350ApmcWeighmentAssayingDisputeService.test.js
npx eslint src/services/issue3350ApmcWeighmentAssayingDisputeService.js src/services/issue3350ApmcWeighmentAssayingDisputeService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
