# Public Works Tender-to-Completion Citizen Milestone Transparency Tracker (#3827)

## Overview

The **Public Works Tender-to-Completion Citizen Milestone Transparency Tracker** (`/public-works-tracker`, alias `/tender-milestone-tracker`) connects tender notices, corrigenda, work orders, and physical milestones using dated official sources while keeping citizen observations strictly separate and visibly flagging missing, stale, duplicate, or conflicting data.

## Architecture & Files

- **Models, Rules, Glossary & Fixtures**: `src/data/publicWorksTrackerData.js`
  - Reusable constructors: `buildAuthorityModel`, `buildGeographyModel`, `buildCategoryModel`, `buildStatusModel`, `buildEffectiveDatesModel`, `buildSourceProvenance`.
  - Jurisdiction rules (`JURISDICTION_PROFILES`) across `IN-KA`, `IN-MH`, `IN-UP`, and `IN-DL` with dated official portal URLs and verification dates.
  - Contextual glossary (`PUBLIC_WORKS_GLOSSARY`) mapped to the 5-step citizen journey.
  - Realistic synthetic fixtures covering amended notices & supersession chains (`PW-KA-BLR-2026-101`), conflicting official deadlines & non-comparable cluster spend (`PW-MH-MUM-2026-204`), stale/incomplete records (`PW-UP-LKO-2026-309`), duplicate mirrored feeds (`PW-DL-MCD-2026-412` & `PW-DL-MCD-2026-412-DUP`), and verified completion (`PW-KA-MYS-2026-508`).
- **Multilingual Bundle**: `src/data/publicWorksTrackerMessages.js`
  - Supports English (`en`), Hindi (`hi`), Tamil (`ta`), and Bengali (`bn`) with explicit fallback notices when partial translations fall back to English.
- **Core Service & Verification Engine**: `src/services/publicWorksTrackerService.js`
  - Non-inference gap, staleness (`>90 days`), duplicate-reference, and conflict analyzer (`analyzeRecordCompletenessAndConflicts`, `detectDuplicateWorks`).
  - Exact lookup with structured error states (`INVALID_IDENTIFIER`, `RECORD_NOT_FOUND`, `LOOKUP_UNAVAILABLE`).
  - Immutable supersession history updates (`applyAmendedNotice`).
  - Credential & PII guard (`detectSensitiveOrCredentialInput`) + sensitive-claim quarantine.
  - Human review queue (`submitHumanReviewRequest`, `resolveHumanReviewItem`) for `correction`, `conflict`, `extracted_clause`, and `sensitive_submission`, with fail-closed reviewer role enforcement and SHA-256 hash-linked `auditHistory`.
  - Neutral printable case summary builder (`buildPrintableCaseSummary`).
- **Consent-Gated Browser Storage**: `src/services/publicWorksTrackerStorage.js`
  - Uses `chs_public_works_tracker_v1` registered in `STORAGE_INVENTORY_ALLOWLIST` (`sensitiveStorageGuardService.js`).
  - Stores only device-local checklists, private non-PII notes, observations, and review/audit snapshots with JSON export and full consent-withdrawal purge.
- **Accessible UI & Components**:
  - `src/pages/PublicWorksMilestoneTrackerPage.jsx` & `.css`
  - `src/components/publicWorks/PublicWorksGlossaryPanel.jsx`
  - `src/components/publicWorks/PublicWorksHumanReviewPanel.jsx`
  - `src/components/publicWorks/PublicWorksCaseSummaryModal.jsx`

## Safety, Privacy & Non-Inference Guardrails

1. **No Inferred Deadlines, Fees, or Legal Conclusions**: Missing completion dates, work-order references, or disbursement figures stay explicitly `null` / `"Not published in official source"` with clear non-inference warnings.
2. **Official vs. Citizen Separation**: Official source-linked records and citizen field observations are stored and rendered in distinct sections with explicit uncertainty labels.
3. **Zero Credentials / Sensitive PII**: Passwords, OTPs, bearer tokens, private keys, Aadhaar, PAN, emails, and phone numbers are rejected before state mutation or storage writes. Private evidence notes remain device-only and are excluded from printable summaries.
4. **Accessibility & Low-Bandwidth**: Semantic landmarks, keyboard arrow navigation on the 5-step journey (`aria-current="step"`), `aria-live` announcements, screen-reader table headers, plain-language mode, and low-bandwidth compact mode.

## Verification

Run unit, storage, and DOM integration tests:

```bash
npx vitest run src/data/publicWorksTrackerData.test.js src/services/publicWorksTrackerService.test.js src/services/publicWorksTrackerStorage.test.js src/pages/PublicWorksMilestoneTrackerPage.test.jsx
```
