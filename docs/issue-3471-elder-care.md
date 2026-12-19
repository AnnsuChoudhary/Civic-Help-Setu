# Tamil Nadu: Elderly Public Hospital Rights, Queue Assistance and Discharge Continuity Tool (#3471)

## Overview
- **Issue**: #3471
- **Domain**: `elder-care`
- **Service Module**: `src/services/elderCare3471Service.js`
- **Test Suite**: `src/services/elderCare3471Service.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage elder-care journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/elderCare3471Service.test.js
``
