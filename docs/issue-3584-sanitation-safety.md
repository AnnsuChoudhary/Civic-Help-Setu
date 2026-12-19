# Municipal Septic Tank Desludging Safety and Service Verification Hub (#3584)

## Overview
- **Issue**: #3584
- **Domain**: `sanitation-safety`
- **Official Source**: https://mohua.gov.in/
- **Service Module**: `src/services/septicDesludgingSafetyService.js`
- **Test Suite**: `src/services/septicDesludgingSafetyService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/septicDesludgingSafetyService.test.js
``
