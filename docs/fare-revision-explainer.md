# Public Transport Fare Revision & Passenger Entitlement Change Explainer (`#3824`)

A jurisdiction-aware civic workflow (`/fare-revision-explainer` and `/services/fare-revision-explainer`) for comparing dated official public transport fare revisions by route/zone, inspecting passenger concession rules and effective-date supersession history, keeping privacy-minimised verification checklists locally, and reporting fare mismatches or conflicting circulars for human review.

---

## 1. Core Guardrails & Boundaries

1. **No Inferred Fees, Entitlements, Deadlines, or Legal Conclusions**: Incomplete, unverified, stale (`>180` days), or conflicting records retain `null` amounts and display explicit uncertainty warnings (`Unavailable` / `Not inferred`).
2. **Dated Official Source Traceability**: Every verified or amended record retains its official `sourceUrl`, `publicationDate`, `effectiveDate`, `verificationDate`, and chronological `amendmentHistory` / supersession chain.
3. **Strict Separation of Official vs. User-Submitted Data**: Passenger mismatch reports, conflict flags, and provisional extracted clauses remain strictly separate from verified official fare tables and are never auto-published without human review.
4. **Zero Credentials & PII Collection**: Passwords, OTPs, bearer/JWT tokens, Aadhaar, PAN, phone numbers, emails, UPI IDs, and pass/smartcard serial numbers are blocked across search inputs, local notes, and API submissions.

---

## 2. Architecture & Key Files

| Layer | File | Purpose |
| --- | --- | --- |
| Models & Validation | `src/data/fareRevisionContract.js` | Reusable schemas & validators for `Authority`, `Geography`, `Category`, `Status`, `EffectiveDates`, and `ExtractedClauses` |
| Fixtures & Glossary | `src/data/fareRevisionRecords.js` | Official-source-anchored fixtures (amended, verified, conflicting, stale, unverified, duplicate) + contextual glossary |
| Multilingual Catalog | `src/data/fareRevisionMessages.js` | `en`, `hi`, `bn`, `ta` translations with transparent English fallback detection |
| Workflow Engine | `src/services/fareRevisionExplainerService.js` | Jurisdiction lookup, deduplication, staleness/conflict evaluation, slab comparison, supersession timeline, PII/credential guard, human review + audit history, printable summary |
| Local Storage | `src/services/fareRevisionStorage.js` | Explicit-consent, leak-guarded browser storage (`civic_fare_revision_notes_v1`) |
| Storage Guard | `src/services/sensitiveStorageGuardService.js` | Allowlist registration for `civic_fare_revision_notes_v1` |
| UI Components | `src/components/fareRevision/*.jsx` | Comparison table, supersession timeline, extracted clauses, contextual glossary, checklist + printable summary, mismatch report form |
| Page & Styles | `src/pages/FareRevisionExplainerPage.jsx` + `.css` | Step-by-step accessible workflow with low-bandwidth & plain-language modes |
| API Handler | `api/_lib/handlers/fare-revision-explainer.js` | `GET` lookup, `POST` mismatch/correction queue, Clerk-moderated `GET ?view=moderation` & `PATCH` review with audit history |
| Admin Queue | `src/components/admin/FareRevisionReviewQueue.jsx` | Moderator UI in `Admin.jsx` for corrections, conflicts, and extracted clauses |

---

## 3. Human Review & Audit History Lifecycle

1. Citizens/commuters submit observations (`fare_overcharge_mismatch`, `concession_not_honored`, `zone_stage_boundary_mismatch`, `source_correction`, `conflict_flag`, `duplicate_notice_flag`) via `POST /api/fare-revision-explainer`.
2. Server validation enforces allowlisted fields, honeypot (`website_trap`), official HTTPS domain validation (for source updates), and rejects any sensitive PII or credentials (`400 sensitive_data_rejected`).
3. Valid submissions enter `fareRevisionSubmissions` with `status: 'pending_review'`, `publishedToOfficialCatalog: false`, and an initial `auditHistory` entry.
4. Authorized moderators inspect pending submissions and provisional `extractedClauses` via `GET /api/fare-revision-explainer?view=moderation` and record decisions (`approved`, `needs_verification`, `disputed`, `rejected`, `dismissed`) via `PATCH`. Every decision appends an immutable audit entry and keeps `publishedToOfficialCatalog: false` until verified data files are updated in a reviewed release.

---

## 4. Verification Commands

```bash
npx vitest run \
  src/data/fareRevisionContract.test.js \
  src/services/fareRevisionExplainerService.test.js \
  src/services/fareRevisionStorage.test.js \
  src/pages/FareRevisionExplainerPage.test.jsx \
  tests/fare-revision-explainer-api.test.js \
  src/services/sensitiveStorageGuardService.test.js \
  tests/api-dispatcher-loads.test.js

npm run lint:security
npm run contracts:check
npm run build
```
