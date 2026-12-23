# Government Benefit Payment Reversal and Failed Credit Reconciliation Assistant (#4352)

## 1. Existing Codebase Review & Gap Confirmation
Before implementing this feature, the codebase was audited:
- `src/services/benefitDisbursementReconciliationService.js` provides only a stateless utility module for instalment arrays with 3 static jurisdictions, zero UI, zero route, zero API, zero source-review queue, and zero safe upload validation.
- `src/pages/ScholarshipReconciliationWorkspace.jsx` is scoped exclusively to Scholarship/INO/NSP disbursement stages.
- `src/pages/BocwBenefitReconciliationPage.jsx` is scoped exclusively to Building & Other Construction Workers (BOCW) board benefits.
- `src/components/tracking/StatusReconciliationModal.jsx` reconciles general portal vs. SMS status text.
- `src/components/rbiOmbudsman/TatCompensationCalculatorCard.jsx` computes retail digital payment TAT delays.

**Conclusion:** No existing Civic Help Setu capability provided a cross-scheme Government Benefit Payment Reversal and Failed Credit Reconciliation Assistant covering Central, State, District, Municipal, and Institutional authorities, primary source governance, safe file metadata stripping, and official grievance hand-off.

## 2. Provenance & Maintenance Ownership
- **Feature Owner:** Civic Help Setu Benefits & Grievances Maintainers (`GoldRay19` / core maintainers).
- **Schema Versions:**
  - Workspace & Draft Schema: `benefit-payment-reversal/v1`
  - Source Registry Schema: `official-source-registry/v1`
- **Primary Source Rules:**
  - Every source records `sourceName`, `authority`, `authorityLevel` (`central` | `state` | `district` | `municipal` | `institutional`), `jurisdiction`, `url` (validated `https://` official domain), `issueDate`, `lastCheckedAt`, and `reviewIntervalDays` (30–180 days depending on operational volatility).
  - Binding statutory/regulator rules (`binding_requirement`) are separated visually and programmatically from explanatory guidance (`explanatory_note`) and citizen flags (`unverified_submission`).
  - Stale sources, missing fields, conflicting circulars, and `awaiting_verification` statuses trigger explicit caution banners.

## 3. Moderation Policy, Corrections & Appeals
- Public visitors and signed-in citizens can submit source staleness, conflict, broken-URL, or correction flags (`POST /api/benefit-payment-reversals/submissions`), strictly tagged `unverified_submission` + `awaiting_verification` and excluded from verified findings.
- Privileged moderation (`approved`, `needs_correction`, `rejected`, `retired`) requires backend-verified `admin` or `reviewer` role (`api/_lib/handlers/benefit-payment-reversals.js` and `src/services/accessControl.js`) and a neutral reason.
- Every state transition appends a hash-chained entry to the audit log (`GET /api/benefit-payment-reversals/audit`).
- Rejected or `needs_correction` items can be appealed (`POST /api/benefit-payment-reversals/appeals`), returning them to `awaiting_verification`.

## 4. Product Limitations & Residual Risks
- **No Direct Government Portal Integration:** Civic Help Setu does NOT submit complaints to PFMS, NPCI, CPGRAMS, State Treasuries, or RBI CMS, and does NOT look up bank balances or Aadhaar mapping status.
- **No Outcome Guarantees:** Checklist completion does not guarantee reversal recovery or credit release.
- **Privacy & Residual File Risks:**
  - Browser-side file validation (`attachmentSafeUploadService.js`) checks magic bytes, rejects executable/encrypted/active-script files, and strips EXIF/XMP/IPTC/image comments/PDF `/Info` fields.
  - **Residual Risk:** Automated stripping cannot redact sensitive numbers printed visually inside screenshot pixels or unparsed PDF XMP streams. Users are required to mask full Aadhaar, PAN, and bank account numbers before selecting files and confirm a pre-upload privacy disclosure.
- **Unofficial UI Translations:** Non-English interface labels (`hi`, `bn`, `ta`) are accompanied by `UntranslatedBadge` and an explicit unofficial-translation notice; authoritative government rules stay in English.

## 5. Safe Migration & Rollback Plan
- **Client Storage (`chs_benefit_payment_reversal_v1`):**
  - `migrateBenefitReversalState()` upgrades legacy `v0` / un-scoped payloads into account-isolated `v1` envelopes while retaining `_rollbackSnapshot`.
  - `rollbackBenefitReversalState()` restores the exact pre-migration `v0` payload if a schema rollback is required.
- **Backend Store (`api/_lib/benefitPaymentReversalStore.js`):**
  - Uses additive Firestore collections (`benefitReversalSources`, `benefitReversalSubmissions`, `benefitReversalDrafts`, `benefitReversalAudit`) without modifying existing collections.
  - Rollback simply removes the route entry in `api/[...path].js` and leaves existing collections untouched.
  - Deployed environments (`NODE_ENV=production` or `VERCEL_ENV=production|preview`) fail closed (`503`) if `BENEFIT_REVERSAL_ACTOR_SALT` or Firestore credentials are missing.

## 6. Acceptance Metrics
| Dimension | Target | Verification Method |
| --- | --- | --- |
| Accuracy & Provenance | 100% of verified checklist items linked to official sources with issue/check dates & uncertainty flags | `benefitPaymentReversalService.test.js` |
| Security & Privacy | 0 PII/credential leaks; 100% backend role enforcement (403 for citizens on review/audit); cross-account isolation | `benefit-payment-reversals-api.test.js`, `benefitPaymentReversalStorage.test.js`, `eslint:security` |
| Accessibility | Semantic landmarks, keyboard arrow-key tablist, visible focus rings, `aria-live` status updates, zero overflow across 360px/768px/1280px | `BenefitPaymentReversalWorkspace.test.jsx`, CSS media queries |
| Performance & Low-Bandwidth | Lazy-loaded route chunk, zero external heavy assets, optional Low-Bandwidth mode | Vite production build (`npm run build`) |

## 7. Manual QA Checklist for Maintainers
1. **Guest Checklist & Registration-Free Export:** Open `/benefit-payment-reversal` signed out, classify a failure mode, tick checklist items, click `Export Checklist (.md)` and `Export Index (.json)`, and confirm source URLs and `Last Checked` dates are included.
2. **Privacy Guardrail:** Enter a 12-digit Aadhaar or 12-digit account number into Masked Reference or Account Suffix; confirm an immediate validation error blocks saving.
3. **Pre-Upload Disclosure & File Rejection:** In Tab 3, attempt selecting a file before checking the disclosure box (expect rejection); tick disclosure, upload a disguised `.exe` or encrypted PDF (expect rejection with actionable fix), then upload a clean image/PDF (expect stripped metadata report).
4. **Summary Review Gate:** Attempt clicking `Copy Reviewed Summary` before ticking the review checkbox (expect block message); tick the checkbox and confirm copy succeeds.
5. **Cross-Account Isolation & Moderation:** Sign in as Citizen A and save a draft; sign in as Citizen B and verify Citizen A's draft is invisible; sign in as Admin and confirm the moderation queue and audit trail function.
6. **Responsive & Offline Check:** Toggle offline mode in browser DevTools (`360px`, `768px`, `1280px` viewports) and verify the offline banner displays, checklists/exports still work, and no horizontal scrollbar appears.
