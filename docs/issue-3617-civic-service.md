# Public School Toilet and Handwashing Availability Audit (#3617)

## Overview
- **Issue**: #3617
- **Domain**: `civic-governance`
- **Service Module**: `src/services/civicService3617Module.js`
- **Test Suite**: `src/services/civicService3617Module.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/civicService3617Module.test.js
``
