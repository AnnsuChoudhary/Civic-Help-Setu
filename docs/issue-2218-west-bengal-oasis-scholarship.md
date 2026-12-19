# West Bengal OASIS SC/ST/OBC Scholarship Discovery (#2218)

## Overview
- **Issue**: #2218
- **Domain**: `scholarship`
- **Official Source**: https://oasis.gov.in/
- **Service Module**: `src/services/westBengalOasisScholarshipService.js`
- **Test Suite**: `src/services/westBengalOasisScholarshipService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/westBengalOasisScholarshipService.test.js
``
