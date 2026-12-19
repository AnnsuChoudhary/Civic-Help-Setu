# Maharashtra MahaDBT Scholarship & Hostel Allowance (#2201)

## Overview
- **Issue**: #2201
- **Domain**: `scholarship`
- **Official Source**: https://mahadbt.maharashtra.gov.in/
- **Service Module**: `src/services/maharashtraMahaDbtService.js`
- **Test Suite**: `src/services/maharashtraMahaDbtService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/maharashtraMahaDbtService.test.js
``
