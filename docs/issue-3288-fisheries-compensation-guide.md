# Fisheries Seasonal Ban Compensation & Insurance Guide (#3288)

## Overview
- **Issue**: #3288
- **Domain**: `fisheries`
- **Official Source**: https://dof.gov.in/
- **Service Module**: `src/services/fisheriesCompensationService.js`
- **Test Suite**: `src/services/fisheriesCompensationService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/fisheriesCompensationService.test.js
``
