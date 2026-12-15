# Karnataka State Scholarship Portal (SSP) Discovery (#2190)

## Overview
- **Issue**: #2190
- **Domain**: `scholarship`
- **Official Source**: https://ssp.postmatric.karnataka.gov.in/
- **Service Module**: `src/services/karnatakaSspScholarshipService.js`
- **Test Suite**: `src/services/karnatakaSspScholarshipService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/karnatakaSspScholarshipService.test.js
``
