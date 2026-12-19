# Public School Transport Permit and Safety Disclosure Checker (#3605)

## Overview
- **Issue**: #3605
- **Domain**: `civic-governance`
- **Service Module**: `src/services/civicService3605Module.js`
- **Test Suite**: `src/services/civicService3605Module.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/civicService3605Module.test.js
``
