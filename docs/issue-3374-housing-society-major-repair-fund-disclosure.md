# Housing Society Major Repair Fund and Special Levy Disclosure Explainer (`#3374`)

## Overview
- **Issue**: #3374 (`[NSOC26][level2][feature] Housing Society Major Repair Fund and Special Levy Disclosure Explainer`)
- **Domain**: `housing-society-repair-fund-disclosure`
- **Service Module**: `src/services/issue3374HousingSocietyMajorRepairService.js`
- **Test Suite**: `src/services/issue3374HousingSocietyMajorRepairService.test.js`

## Implemented Capabilities
1. **Four Core Record Explainers (`getRepairRecordExplainer`, `RECORD_CATEGORY_EXPLAINERS`)**:
   - **Meeting Resolutions**: AGM/SGBM notice periods, quorum, sanctioned budget ceilings, fund sources, and Managing Committee spending limits.
   - **Estimates & Structural Audit Reports**: Licensed structural engineer audit findings and itemized Engineer/PMC Bill of Quantities (BOQ) separating mandatory safety repairs from discretionary upgrades.
   - **Tender & Contractor Selection Records**: Notice inviting sealed quotations, comparative bid summary, signed work order, stage-wise payment milestones, retention money, and Defect Liability Period (DLP).
   - **Contribution & Special Levy Statements**: Aggregate Major Repair Fund / Sinking Fund balances, bye-law apportionment rules (equal vs. area-linked), and unit-level demand calculation sheets without exposing other members' personal PII.
2. **State-Law & Bye-Law Grounded Record-Request Checklist (`getMemberRecordRequestChecklist`, `buildRecordRequestDraft`, `STATE_LAW_PROFILES`)**:
   - Covers Maharashtra CHS (`MCS Act, 1960 & Model Bye-Laws`), Delhi CGHS (`DCS Act, 2003`), Karnataka CHS (`KCS Act, 1959`), Other State CHS frameworks, and Apartment Ownership Associations (AOAs/Condominiums under State Apartment Ownership Acts, explicitly noting non-applicability of the Cooperative Registrar).
   - Generates privacy-safe written record-request drafts using `[FILL OFFLINE]` placeholders and supports local-only checklist progress and review notes (`localStorage`) with strict PII rejection/redaction and XSS-safe printable HTML.
3. **Disputed Charge vs. Proven Financial Misconduct (`classifyRepairLevyConcern`, `reviewSpecialLevyBasis`, `DISPUTE_VS_MISCONDUCT_MATRIX`)**:
   - Separates calculation/apportionment/quorum disputes (`PROCEDURAL_OR_CALCULATION_DISPUTE`), missing/refused disclosures (`UNRESOLVED_DISCLOSURE_GAP`), and unproven audit anomalies (`ALLEGED_IRREGULARITY_REQUIRING_AUDIT`) from `PROVEN_FINANCIAL_MISCONDUCT` (which requires a certified Statutory Auditor finding, reasoned Registrar Inquiry Officer order, or competent Court judgment).
4. **Scope Boundary — No Duplication of Municipal Procurement Red-Flag Analytics (`SCOPE_BOUNDARY_COMPARISON`)**:
   - Strictly scoped to member-level housing society repair disclosures under cooperative/apartment bye-laws and does not duplicate `src/services/openContractingAnalyticsService.js` (`OCDS-RF-01` to `OCDS-RF-05`).

## Verification
```bash
npx vitest run src/services/issue3374HousingSocietyMajorRepairService.test.js
npm run lint
npm run lint:security
npm run build
```
