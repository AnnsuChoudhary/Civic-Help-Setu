# Municipal Drain Desilting Work Verification and Repeat-Blockage Map (#3600)

## Overview
- **Issue**: #3600
- **Domain**: `civic-governance`
- **Service Module**: `src/services/civicService3600Module.js`
- **Test Suite**: `src/services/civicService3600Module.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/civicService3600Module.test.js
``
