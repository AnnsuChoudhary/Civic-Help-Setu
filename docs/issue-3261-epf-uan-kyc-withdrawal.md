# EPF UAN KYC, Transfer & Partial Withdrawal Explainer (#3261)

## Overview
- **Issue**: #3261
- **Domain**: `labour-welfare`
- **Official Source**: https://www.epfindia.gov.in/
- **Service Module**: `src/services/epfUanKycWithdrawalService.js`
- **Test Suite**: `src/services/epfUanKycWithdrawalService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/epfUanKycWithdrawalService.test.js
``
