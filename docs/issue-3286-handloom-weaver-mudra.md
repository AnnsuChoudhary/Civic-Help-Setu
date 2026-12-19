# Handloom Weaver Mudra Loan & Raw Material Subsidy (#3286)

## Overview
- **Issue**: #3286
- **Domain**: `handloom`
- **Official Source**: https://handlooms.nic.in/
- **Service Module**: `src/services/handloomWeaverMudraService.js`
- **Test Suite**: `src/services/handloomWeaverMudraService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/handloomWeaverMudraService.test.js
``
