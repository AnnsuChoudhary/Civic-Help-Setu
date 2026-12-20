# Government Procurement Tender Accessibility & Small-Supplier Participation Monitor (#3826)

A jurisdiction-aware, non-advisory civic workflow helping small suppliers, Micro and Small Enterprises (MSEs), Startups, and disability-accessibility-requiring vendors inspect official tender clauses, compare amendments, prepare local readiness checklists, and escalate discrepancies for human review.

> **Non-Advisory & Zero-Inference Guarantee:** This monitor **never** invents or infers legal conclusions, eligibility entitlements, EMD exemptions, fees, deadlines, or tender statuses from incomplete official records. Every displayed rule or public clause links to a dated `https://` official source; missing, stale, conflicting, and duplicate records are visibly flagged.

---

## 1. Routes & Integration

- `/procurement-monitor` and `/tender-accessibility-monitor` (registered in `src/App.jsx` and `ROUTE_PATTERNS` in `src/utils/diagnostics.js`).
- Local persistence key `chs_procurement_monitor_v1` registered in `STORAGE_INVENTORY_ALLOWLIST` (`src/services/sensitiveStorageGuardService.js`).

---

## 2. Reusable Domain Models (`src/data/procurementMonitorModels.js`)

- **AuthorityModel (`validateAuthority`)**: `id`, `name`, `departmentType`, `portalName`, `portalUrl`.
- **GeographyModel (`validateGeography`)**: wraps `src/services/jurisdictionService.js` (`national`, `state`, `district`, `local`).
- **CategoryModel (`validateCategory`)**: `goods`, `works`, `services`, `consultancy`.
- **StatusModel (`validateStatus`)**: `published`, `amended`, `closing_soon`, `closed`, `cancelled`, `superseded`, `unverified`.
- **EffectiveDatesModel (`validateEffectiveDates`, `evaluateNoticeFreshness`)**: `publicationDate`, `effectiveFrom`, `effectiveUntil`, `closingDate`, `verificationDate`, `staleAfterDays` (default 45 days).
- **SourceProvenanceModel (`validateSourceProvenance`)**: `sourceUrl` (`https://`), `publicationDate`, `verificationDate`, `verifiedBy`, `supersessionHistory[]`.
- **ExtractedClauseModel (`validateExtractedClause`)**: supports `emd`, `turnover`, `experience`, `accessibility`, `msme_preference`, `submission_mode`, `other` with strict `extractionStatus` (`verified_from_source`, `needs_human_review`, `missing_in_notice`, `conflicting`, `ambiguous`).
- **Duplicate & Conflict Detection**: `detectDuplicateRecords` (by normalized `tenderRefNumber` or `authority + title + closingDate`) and `detectNoticeConflicts`.

---

## 3. Workflow Engine & Privacy Guard (`src/services/procurementMonitorService.js` & `procurementMonitorStorage.js`)

- **Clause Extraction (`extractTenderClausesFromText`)**: deterministically extracts explicit EMD, turnover, experience, and accessibility terms from dated official excerpts while marking unmentioned categories as `missing_in_notice`.
- **Amendment Diff & Supersession (`buildAmendmentDiffTimeline`)**: produces factual versioned diffs (`added`, `modified`, `removed`, `conflicting`) and supersession trails.
- **Official vs User Observation Separation (`submitUserObservation`)**: user observations are stored separately under `user_observation` with an explicit unverified badge and never alter official clauses.
- **Credential & Sensitive PII Protection (`detectSensitivePersonalData`, `redactSensitiveText`)**:
  - Blocks Aadhaar, PAN, mobile numbers, emails, IFSC, UPI IDs, JWTs, passwords/OTPs/DSC keys, base64 binaries, and proprietary bid pricing.
  - Sensitive user submissions are blocked from public display and quarantined **redacted** as `sensitive_submission` in the human review queue.
  - Consent-gated local storage (`chs_procurement_monitor_v1`) rejects sensitive writes and supports full purge on consent revocation.
- **Human Review Queue & Audit History (`createHumanReviewFlag`, `resolveHumanReviewItem`)**: supports `correction`, `conflict`, `extracted_clause`, and `sensitive_submission` with role-gated fail-closed review (`procurement_reviewer`, `admin`, `maintainer`) and audit logging.

---

## 4. Accessibility, Multilingual & Low-Bandwidth Support

- Multilingual UI strings (`en`, `hi`, `bn`, `ta`) and Plain Language mode integrated with `LanguageContext`.
- Contextual Glossary drawer (`GlossaryPanel`) matching terms to the active tender's clauses.
- Keyboard-accessible 5-step journey (`aria-current="step"`, focus management, `aria-live="polite"`, `role="alert"`), `@media (prefers-reduced-motion: reduce)`, `@media print`, and a Low-Bandwidth Lite Mode toggle (auto-respects `navigator.connection.saveData`).

---

## 5. Verification Commands

```bash
npx vitest run \
  src/data/procurementMonitorModels.test.js \
  src/services/procurementMonitorService.test.js \
  src/services/procurementMonitorStorage.test.js \
  src/pages/ProcurementAccessibilityMonitorPage.test.jsx \
  src/services/sensitiveStorageGuardService.test.js \
  src/utils/diagnostics.test.js \
  src/utils/routeDiagnosticsMonitor.test.js

npm run lint
npm run lint:security
npm run contracts:check
npm run build
```
