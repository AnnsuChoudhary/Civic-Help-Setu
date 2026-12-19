# Scholarship Disbursement Reconciliation & Institution Verification Workflow (#3832)

## Overview

A jurisdiction-aware, scheme-year-specific civic workflow helping students and families navigate:

1. **Scheme-Year Stages & Document Checklists**: Ordered workflow stages (Application/OTR -> INO Verification -> District/State Nodal Scrutiny -> Sanction Order -> PFMS & NPCI Aadhaar Bridge -> Bank Credit) with contextual terminology and plain-language summaries.
2. **Institution Verification**: AISHE/U-DISE+ listing checks, active Institute Nodal Officer (INO) KYC, course fee master lock, affiliation validity, and reversible "Defective" application recovery.
3. **Payment Status vs. Bank Credit Reconciliation**: Distinguishes portal "Sanctioned" status from PFMS batch processing, NPCI Aadhaar-seeded account routing (APBS), failed bank credits, and Central (60%) vs. State (40%) split tranches.
4. **Grievance Chronology & Printable Evidence Summary**: Applicant-recorded dated stage log with published SLA checks, escalation levels (L1/L2/L3), and printable/exportable evidence summary.

## Architecture & Key Files

- **Data Structures & Edge-Case Fixtures**: `src/data/scholarshipReconciliationData.js`
  - `SCHOLARSHIP_AUTHORITIES`: Reusable jurisdiction-aware authority registry.
  - `SCHOLARSHIP_WORKFLOW_RECORDS`: Scheme-year records with explicit fixtures for `changed_notice`, `missing_data`, `conflicting_rules`, `stale_link` (>90 days old), `expired`, and `unavailable`.
  - `SCHEME_YEAR_STAGES`, `INSTITUTION_VERIFICATION_CHECKS`, `PAYMENT_RECONCILIATION_CASES`, `SCHOLARSHIP_DOCUMENT_CHECKLIST`, `CONTEXTUAL_GLOSSARY`.
- **Domain Engine**: `src/services/scholarshipReconciliationService.js`
  - Strict official source validation (`https://*.gov.in`, `*.nic.in`, `*.ac.in`, `*.edu.in`; blocks HTTP, IP addresses, and URL shorteners).
  - Automatic staleness (>90 days) and expiry demotion so outdated notices are never presented as current.
  - Duplicate record and duplicate chronology/report detection.
  - Privacy-by-default PII/credential rejection (Aadhaar, PAN, IFSC, bank account numbers, phone, email, OTP, passwords, biometrics).
  - Strict separation of `official_verified` records from `user_reported_unverified` reports, with role-gated Human Verification Queue and append-only `correctionHistory`.
- **Consent-Gated Local Storage**: `src/services/scholarshipReconciliationStorage.js`
  - Registered in `STORAGE_INVENTORY_ALLOWLIST` (`chs_scholarship_reconciliation_v1`, `consentRequired: true`).
  - Supports consent toggle, sanitized JSON export, reset, and full consent-withdrawal purge.
- **Accessible Multilingual UI**: `src/pages/ScholarshipReconciliationWorkspace.jsx` & `src/pages/ScholarshipReconciliationWorkspace.css`
  - Routes: `/scholarship-reconciliation` and `/scholarship-verification`.
  - Keyboard-navigable `role="tablist"` (`ArrowLeft`/`ArrowRight`/`Home`/`End`), screen-reader live regions, semantic tables, print CSS, plain-language mode, Hindi translations (`src/locales/hi.json`) with clean fallback (`UntranslatedBadge`), and low-bandwidth/offline mode.

## Truthfulness & Safety Guarantees

- **No Outcome Guaranteed**: Neither eligibility, institution KYC approval, nor payment disbursement is guaranteed or fabricated.
- **Visible Scope**: Jurisdiction and scheme/exam year are displayed on every record card, evaluation panel, chronology row, and printable summary.
- **Auditable Corrections**: User reports remain unverified until reviewed by an authorized role (`reviewer`, `admin`, `nodal_officer`, `maintainer`) with a valid official URL and rationale logged to `correctionHistory`.

## Running Tests

```bash
npx vitest run src/services/scholarshipReconciliationService.test.js src/services/scholarshipReconciliationStorage.test.js src/pages/ScholarshipReconciliationWorkspace.test.jsx
```
