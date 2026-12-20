# Andaman and Nicobar Islands: Island Elder Medical Evacuation and Inter-Island Referral Directory (#3477)

## Overview
- **Issue**: #3477
- **Domain**: `elder-care`
- **Service Module**: `src/services/elderCare3477Service.js`
- **Test Suite**: `src/services/elderCare3477Service.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage elder-care journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/elderCare3477Service.test.js
``
