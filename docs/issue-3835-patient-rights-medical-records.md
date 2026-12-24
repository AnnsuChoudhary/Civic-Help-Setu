# Public Hospital Patient Rights and Medical Record Access Request Workflow (`#3835`)

## 1. Architecture & Implemented Files

- **Model & Validation**: `src/features/3835-patient-rights-medical-records/patientRightsModel.js`
  - Jurisdiction-aware authorities and workflow services (`validateAuthorityRecord`, `validateWorkflowService`) integrated with `src/services/jurisdictionService.js`.
  - Per-item source provenance (`validateSourceProvenance`, `evaluateSourceStatus`) linking every rule, fee, status, and procedure to official `.gov.in`, `.nic.in`, or statutory `nmc.org.in` HTTPS URLs and verification timestamps.
  - Patient request workflow evaluator (`evaluatePatientRequestWorkflow`) covering indoor medical record copies, discharge summaries, itemised hospital bills, factual/clerical corrections, facility grievances, and regulator routes.
  - Private evidence index (`createEvidenceIndexEntry`, `detectEvidenceIndexDuplicates`) storing strictly non-identifying administrative metadata with duplicate flagging.
  - Privacy & safety scanners (`scanSensitivePatientInput`, `detectClinicalOrLegalAdvicePrompt`), printable `[FILL OFFLINE]` summary builder (`buildPrintablePatientRequestSummary`), and privacy-suppressed report aggregation (`SUPPRESSION_THRESHOLD = 5`).
- **Official & Boundary Fixtures**: `src/features/3835-patient-rights-medical-records/__fixtures__/patientRightsFixtures.js`
- **Multilingual & Plain-Language Guide**: `src/features/3835-patient-rights-medical-records/patientRightsLocales.js` (`en`, `hi`, `bn`, `ta` with `getServiceFallbackStatus`)
- **Consent-Gated Local Storage**: `src/features/3835-patient-rights-medical-records/patientRightsStorage.js` (`chs_patient_rights_records_v1` in `sensitiveStorageGuardService.js`)
- **UI, Page & Admin Queue**:
  - `src/features/3835-patient-rights-medical-records/PatientRightsWorkflow.jsx` + `PatientRightsWorkflow.css`
  - `src/pages/PatientRightsWorkflowPage.jsx` (`/patient-rights-workflow`, `/medical-record-access-workflow`, `/services/patient-rights-workflow`)
  - `src/components/admin/PatientRightsReviewQueue.jsx` rendered in `src/pages/Admin.jsx`
- **Serverless Verification API**: `api/_lib/handlers/patient-rights-reports.js` registered in `api/[...path].js` under `/api/patient-rights-reports`

## 2. Explicit Boundaries & Non-Claims

- **No guaranteed outcomes**: Never guarantees eligibility, fee waivers, billing refunds, clinical fitness, legal rulings, or service turnaround compliance (`outcomeGuaranteed: false`).
- **Non-clinical & non-legal boundary**: Never gives medical advice, evaluates discharge readiness / LAMA safety, interprets lab results, or ranks hospitals (`clinicalAdviceProvided: false`, `legalAdviceProvided: false`).
- **Official vs. user reports**: Official `.gov.in` / `.nic.in` / `nmc.org.in` records (`data-origin="official_record"`) are strictly separated from unverified user discrepancy reports (`data-origin="user_report"`). Public aggregates suppress counts below `5`.

## 3. Jurisdiction, Provenance & Edge-Case Handling

- **Visible jurisdiction & scheme year**: Every authority, service pathway, planner result, printable summary, and audit entry shows normalized `jurisdictionLabel` and `schemeYear` (`2025-26`, `2026-27`, etc.) plus `effectiveFrom` / `effectiveTo`.
- **Changed, expired, stale, broken, missing, conflicting & duplicate records**:
  - Superseding records (`corrects`) archive prior notices (`archivedBecause: 'corrected'`) and flag changes (`isChangedNotice: true`).
  - Records past `effectiveTo` archive (`archivedBecause: 'expired'`).
  - Sources past `freshnessDays` (`90` days) flag `stale`; `linkStatus: 'broken'` flags `broken_link`; `dataStatus: 'missing'` or `'unavailable'` surfaces explicit `role="alert"` fallback notices.
  - Conflicting rules (e.g., NMC 72h MRD copy rule vs. 30-day RTI route; Central CEA 2010 vs. West Bengal 2017 Act) and duplicate authority/evidence items are flagged side-by-side without guessing or auto-merging.

## 4. Verification Commands

```bash
npx vitest run \
  src/features/3835-patient-rights-medical-records/patientRightsModel.test.js \
  src/features/3835-patient-rights-medical-records/PatientRightsWorkflow.test.jsx \
  src/pages/PatientRightsWorkflowPage.test.jsx \
  api/_lib/handlers/patient-rights-reports.test.js \
  src/utils/diagnostics.test.js \
  src/services/sensitiveStorageGuardService.test.js \
  src/components/Navbar.test.jsx \
  tests/api-dispatcher-loads.test.js
npm run lint:security
npm run contracts:check
npm run build
```
