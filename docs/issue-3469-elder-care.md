# Rajasthan: Desert-District Heatwave Risk and Elder Care Continuity Planner (#3469)

## Overview
- **Issue**: #3469
- **Domain**: `elder-care`
- **Service Module**: `src/services/elderCare3469Service.js`
- **Test Suite**: `src/services/elderCare3469Service.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage elder-care journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/elderCare3469Service.test.js
``
