# Tribal Individual & Community Forest Rights Claim Guide (#3285)

## Overview
- **Issue**: #3285
- **Domain**: `forest-rights`
- **Official Source**: https://tribal.nic.in/
- **Service Module**: `src/services/tribalForestRightsClaimService.js`
- **Test Suite**: `src/services/tribalForestRightsClaimService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/tribalForestRightsClaimService.test.js
``
