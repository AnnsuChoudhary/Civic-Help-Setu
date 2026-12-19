# Municipal Property Tax Assessment Objection and Reassessment Planner (#3828)

Routes: `/property-tax-reassessment-planner` and `/services/property-tax-reassessment-planner`

## Overview
A jurisdiction-aware, privacy-preserving civic workflow helping property owners and civic volunteers understand municipal valuation formulas, rebates, and objection rules, run a transparent calculation worksheet, review conflicting or extracted notice clauses, and track reassessment & appeal milestones without inventing legal conclusions, fees, entitlements, or deadlines.

## Architecture & Files
- **Reusable Domain Models (`src/services/propertyTaxReassessmentModels.js`)**:
  - `createAuthorityModel`, `createGeographyModel`, `createCategoryModel`, `createStatusRecord`, `createEffectiveDateRange`, and `createOfficialSourceRecord`.
  - Source provenance retains `url`, `publicationDate`, `verificationDate`, `freshness` (`fresh` <= 90 days, `aging` <= 180 days, `stale` > 180 days, `unknown`), and `supersessionHistory`.
  - `detectDuplicateRecords` and `detectAmendedNoticeChain` flag overlapping records, conflicting demands, and missing amended service dates.
  - `scanSensitiveInput`, `hasForbiddenSensitiveData`, and `redactSensitiveText` enforce zero-credential and PII minimization.
- **Fixtures & Multilingual Messages (`src/data/propertyTaxReassessmentFixtures.js`, `src/data/propertyTaxReassessmentMessages.js`)**:
  - Covers distinct municipal formulas: Delhi MCD (Unit Area Method), Bengaluru BBMP (Unit Area Value + Statutory Cesses), Mumbai BMC (Capital Value System with conflicting circular alert), Pune PMC (Annual Rateable Value with stale verification warning), and Lucknow LMC (explicitly unverified rate schedule).
  - Includes realistic notice fixtures (usage mismatch, amended notice with missing service date, duplicate conflicting notices, unverified ULB), contextual glossary (`en`, `hi`, `bn`, `ta`), and multilingual UI labels.
- **Workflow Service (`src/services/propertyTaxReassessmentService.js`)**:
  - `lookupJurisdictionRules`: returns structured lookup errors (`AUTHORITY_REQUIRED`, `JURISDICTION_NOT_FOUND`, `GEOGRAPHY_NOT_FOUND`) and never invents fallback rates.
  - `computeTransparentWorksheet`: produces step-by-step formula breakdowns with source attribution per line item, halts cleanly when verified rates are missing, and sets `entitlementConclusion: null`.
  - `buildObjectionJourneyChecklist`, `createPrivateEvidenceNote`, `createReassessmentCase`, `registerCaseWithDuplicateCheck`, `linkAmendedNoticeToCase`, `transitionCaseStatus`, `submitForHumanReview`, `resolveHumanReviewItem`, and `buildPrintableCaseSummary`.
- **Consent-Gated Local Storage (`src/services/propertyTaxReassessmentStorage.js`)**:
  - Registered in `STORAGE_INVENTORY_ALLOWLIST` (`src/services/sensitiveStorageGuardService.js`) under `chs_property_tax_reassessment_planner_v1`.
- **Accessible UI (`src/pages/PropertyTaxReassessmentPlannerPage.jsx`, `src/pages/PropertyTaxReassessmentPlannerPage.css`)**:
  - 5-step keyboard-navigable tablist (`ArrowLeft`/`ArrowRight`/`Home`/`End`), screen-reader live regions, contextual glossary drawer, Low-Bandwidth Mode toggle, multilingual selector (`en`/`hi`/`bn`/`ta`), and print-friendly case summary (`@media print`).

## Governance, Privacy & Uncertainty Guarantees
1. **Official vs. User Data Separation**: Official rules carry `dataOrigin: 'official_verified'`; user inputs, private notes, and case entries carry `dataOrigin: 'user_submitted'`.
2. **Human Review Gates**: Rule corrections, source/notice conflicts, extracted clauses, and sensitive submissions enter `pending_review`. Approving a `rule_correction` is blocked unless backed by an official `.gov.in` or `.nic.in` HTTPS URL and an authorized reviewer role.
3. **Zero Credentials / PII**: Portal passwords, OTPs, Aadhaar, PAN, JWTs, and bank account numbers are blocked; phone numbers and emails are redacted.

## Testing & Verification
- `npx vitest run src/services/propertyTaxReassessmentModels.test.js src/services/propertyTaxReassessmentService.test.js src/services/propertyTaxReassessmentStorage.test.js src/pages/PropertyTaxReassessmentPlannerPage.test.jsx`
- Covers jurisdiction differences (MCD, BBMP, BMC, PMC, unverified ULB), amended notices, duplicate records, failed lookups, human review governance, privacy redaction, accessibility, and printable summaries.

## Rollback
Remove `/property-tax-reassessment-planner` and `/services/property-tax-reassessment-planner` from `src/App.jsx` and `src/utils/diagnostics.js`, and remove `chs_property_tax_reassessment_planner_v1` from `src/services/sensitiveStorageGuardService.js`.
