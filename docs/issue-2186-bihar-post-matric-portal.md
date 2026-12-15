# Bihar Post-Matric Scholarship Portal & Renewal Guide (#2186)

## Overview
- **Issue**: #2186
- **Domain**: `scholarship`
- **Official Source**: https://pmsonline.bih.nic.in/
- **Service Module**: `src/services/biharPostMatricPortalService.js`
- **Test Suite**: `src/services/biharPostMatricPortalService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/biharPostMatricPortalService.test.js
``
