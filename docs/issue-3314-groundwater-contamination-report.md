# Groundwater Contamination Test-Report Interpretation and Authority Referral Workspace (#3314)

## Overview
Implements **Groundwater Contamination Test-Report Interpretation and Authority Referral Workspace** for Civic Help Setu with strict privacy-by-default safeguards, official `.gov.in` / `.nic.in` source attribution, freshness tracking, safe checklist export, and immutable audit trails.

## Architecture & Guarantees
- **PII Minimization**: Automatically strips prohibited identifiers (`aadhaar`, `pan`, `password`, `biometric`, `bankAccount`, `medicalDiagnosis`, `otp`, `ifsc`) via `sanitizeWorkflowPayload`.
- **Governance Validation**: Enforces `jurisdictionCode`, HTTPS `.gov.in`/`.nic.in` `officialSourceUrl`, and valid ISO-8601 `lastVerifiedAt` dates.
- **Freshness & Filtering**: Classifies source verification dates as `FRESH` (<= 90 days) or `STALE` via `checkSourceFreshness` and filters schemes via `filterVerifiedSchemes`.
- **Safe Export & Audit Trail**: Exports privacy-safe checklists via `exportSafeWorkflowChecklist` and supports deterministic transitions across `DRAFT`, `VALIDATED`, `ACTIVE`, `ESCALATED`, `COMPLETED`, and `REJECTED`.

## Verification
Run:
```bash
npx vitest run src/services/issue3314GroundwaterContaminationReportService.test.js
```
