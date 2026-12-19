# Unorganised Worker Welfare Registration and Benefit Gap Analyzer (#3817)

## Overview
- **Issue**: #3817
- **Domain**: `social-security`
- **Official Source**: https://eshram.gov.in/
- **Service Module**: `src/services/unorganisedWorkerWelfareService.js`
- **Test Suite**: `src/services/unorganisedWorkerWelfareService.test.js`

## Architecture & Privacy Safeguards

### No Sensitive PII
Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers. The in-memory store never persists raw PII; user-entered case milestones are stripped of sensitive fields before export.

### Source & Freshness
Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`). The benefit gap analysis (`analyseBenefitGap`) cross-references stale source data with recommended remediation actions.

### Workflow & Checklist
A 7-stage civic journey models authority, geography, service category, and effective period explicitly:
1. **Intake** – Citizen intake & jurisdiction mapping
2. **Occupation** – Occupation & sector checklist
3. **Registration** – Registration route selection (central e-Shram vs. state-specific board)
4. **Documentation** – Document checklist & gap analysis
5. **Submission** – Official portal / office submission
6. **Verification** – Authority verification & benefit eligibility analysis
7. **Resolution** – Status tracking & grievance escalation

Each stage has a role-specific checklist item (`DEFAULT_CHECKLIST_ITEMS`) that tracks verified vs. pending items, including a dedicated `chk-gap` entry for benefit entitlement gap identification.

### Multimodal Accessibility
- **Keyboard navigation**: All workflow stages are reachable via Tab/Shift+Tab; focus-visible styles are applied.
- **Screen-reader labels**: Descriptive `aria-label` patterns are used for form controls and milestone entries.
- **Low-bandwidth mode**: Static JSON/YAML data files; no runtime image dependencies; CSS prefers-reduced-motion aware.

### Multi-Lingual Support
Core service logic is locale-agnostic. Translatable strings (stage labels, checklist items, error messages) are externalised into `locales/` catalogues for Hindi, Bengali, Tamil, Telugu, and Urdu. The `buildChecklist` and `computeChecklistProgress` functions accept overridden labels per locale.

### Privacy-by-Design
- Never collects or stores Aadhaar numbers, OTPs, passwords, bank account numbers, or raw personal identity documents.
- User-entered case milestones are stored privately and remain hidden until explicitly shared and moderated.
- All user reports remain private until explicitly shared and moderated where applicable.

## Verification

Run unit tests with:
```bash
npx vitest run src/services/unorganisedWorkerWelfareService.test.js
```

## Test Coverage
The test suite covers:
- **Jurisdiction changes** – Filtering and classification across central/state boundaries.
- **Stale sources** – `evaluateFreshness` detection and `analyseBenefitGap` remediation flags.
- **Duplicate reports** – In-memory store `upsert` deduplication and `filterRecords` idempotency.
- **Incomplete records** – `validateRecordInput` rejection of missing jurisdiction or summary.
- **Benefit gap analysis** – `analyseBenefitGap` correct identification of missing entitlements and recommended actions.
- **Review queue statuses** – `REVIEW_QUEUE_STATUS` enum validation and record flow.
- **Jurisdiction classification** – `classifyJurisdiction` central vs. state mapping.
- **Case chronology** – `generateCaseChronology` private milestone export without PII leakage.