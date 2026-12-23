# Public University Student Grievance Ombudsperson Escalation Tracker (`#3834`)

## 1. Architecture & Implemented Files

- **Model & Validation**: `src/features/3834-university-student-grievance-ombudsperson/ombudspersonModel.js`
  - Reusable jurisdiction-aware authority and workflow pathway validators (`validateAuthorityRecord`, `validateWorkflowService`) integrated with `src/services/jurisdictionService.js`.
  - Per-item source provenance (`validateSourceProvenance`, `evaluateSourceStatus`) linking every rule, fee, status, and procedure to official `.gov.in`, `.nic.in`, or allowlisted statutory higher-education regulator HTTPS URLs (`samadhaan.ugc.ac.in`, `www.antiragging.in`, `www.aicte-india.org`) and ISO-8601 verification timestamps.
  - Escalation route planner (`evaluateEscalationRoute`) spanning Department/Nodal Officer, Institution Student Grievance Redressal Committee (SGRC), University Ombudsperson (Lokpal), and Regulator portals (UGC e-Samadhaan, State Higher Education Departments, CPGRAMS for Central Universities).
  - Confidential chronology (`createChronologyEntry`, `detectChronologyDuplicates`), private evidence index (`createEvidenceIndexEntry`, `detectEvidenceIndexDuplicates`), and acknowledgement window tracker (`createAcknowledgementRecord`, `evaluateAcknowledgementWindow`, `detectAcknowledgementDuplicates`) storing strictly non-identifying metadata locally.
  - Privacy-by-default scanner (`scanSensitiveStudentInput`), legal/outcome-guarantee prompt refusal (`detectOutcomeOrLegalAdvicePrompt`), printable `[FILL OFFLINE]` summary builder (`buildPrintableEscalationSummary`), privacy-suppressed report aggregator (`SUPPRESSION_THRESHOLD = 5`), and immutable correction history formatter (`buildAuditableCorrectionLedger`).
- **Official & Boundary Fixtures**: `src/features/3834-university-student-grievance-ombudsperson/__fixtures__/ombudspersonFixtures.js`
- **Multilingual & Plain-Language Guide**: `src/features/3834-university-student-grievance-ombudsperson/ombudspersonLocales.js` (`en`, `hi`, `bn`, `ta` with `getServiceFallbackStatus`)
- **Consent-Gated Local Storage**: `src/features/3834-university-student-grievance-ombudsperson/ombudspersonStorage.js` (`chs_university_grievance_tracker_v1` registered in `src/services/sensitiveStorageGuardService.js`)
- **UI, Page & Admin Verification Queue**:
  - `src/features/3834-university-student-grievance-ombudsperson/OmbudspersonTracker.jsx` + `OmbudspersonTracker.css`
  - `src/pages/UniversityGrievanceOmbudspersonPage.jsx` (`/university-grievance-ombudsperson`, `/student-grievance-tracker`, `/services/university-grievance-ombudsperson`)
  - `src/components/admin/StudentGrievanceReviewQueue.jsx` rendered in `src/pages/Admin.jsx`
- **Serverless Verification API**: `api/_lib/handlers/student-grievance-reports.js` registered in `api/[...path].js` under `/api/student-grievance-reports`

## 2. Explicit Boundaries & Non-Claims

- **No guaranteed outcomes**: Never guarantees eligibility, fee refunds, scholarship payouts, exam revaluation outcomes, legal rulings, or SGRC/Ombudsperson turnaround compliance (`outcomeGuaranteed: false`).
- **Non-legal boundary**: Organising a confidential chronology, evidence index, and regulator routing never constitutes legal representation (`legalAdviceProvided: false`).
- **Official vs. user reports**: Official `.gov.in` / `.nic.in` / statutory UGC records (`data-origin="official_record"`) are strictly separated from unverified user correction reports (`data-origin="user_report"`). Public aggregates suppress counts below `5`.

## 3. Jurisdiction, Provenance & Edge-Case Handling

- **Visible jurisdiction & academic/scheme year**: Every authority, pathway, planner output, acknowledgement entry, printable summary, and audit record visibly shows `jurisdictionLabel` and `schemeYear` (`2026-27`, `2025-26`, `2024-25`) plus `effectiveFrom` / `effectiveTo`.
- **Changed, expired, stale, broken, missing, conflicting, unavailable & duplicate records**:
  - Superseding circulars (`corrects`) archive prior notices (`archivedBecause: 'corrected'`) and surface `isChangedNotice`.
  - Records past `effectiveTo` archive (`archivedBecause: 'expired'`).
  - Sources past `freshnessDays` (`90` days) flag `stale`; `linkStatus: 'broken'` flags `broken_link`; missing timestamps flag `unverified`; `dataStatus: 'missing'` or `'unavailable'` renders explicit `role="alert"` fallback notices.
  - Conflicting Central vs. State rules (e.g., CPGRAMS for Central Universities vs. State Higher Education / UGC e-Samadhaan; UGC Fee Refund circular vs. State Counselling brochures) and duplicate authority/chronology/evidence/acknowledgement records are flagged explicitly without guessing or auto-merging.

## 4. Verification Commands

```bash
npx vitest run \
  src/features/3834-university-student-grievance-ombudsperson/ombudspersonModel.test.js \
  src/features/3834-university-student-grievance-ombudsperson/OmbudspersonTracker.test.jsx \
  src/pages/UniversityGrievanceOmbudspersonPage.test.jsx \
  api/_lib/handlers/student-grievance-reports.test.js \
  src/services/sensitiveStorageGuardService.test.js \
  src/components/Navbar.test.jsx
npx eslint \
  api/_lib/handlers/student-grievance-reports.js \
  api/_lib/handlers/student-grievance-reports.test.js \
  src/components/admin/StudentGrievanceReviewQueue.jsx \
  src/pages/UniversityGrievanceOmbudspersonPage.jsx \
  src/pages/UniversityGrievanceOmbudspersonPage.test.jsx \
  src/features/3834-university-student-grievance-ombudsperson/
npx eslint -c eslint.security.config.js --max-warnings 0 \
  src/components/admin/StudentGrievanceReviewQueue.jsx \
  src/pages/UniversityGrievanceOmbudspersonPage.jsx \
  src/features/3834-university-student-grievance-ombudsperson/
npm run build
```
