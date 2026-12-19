# Public Tap Water Quality Incident Cluster and Sampling Request Tracker (#3596)

## Overview
- **Issue**: #3596
- **Domain**: `civic-governance`
- **Service Module**: `src/services/civicService3596Module.js`
- **Test Suite**: `src/services/civicService3596Module.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/civicService3596Module.test.js
``
