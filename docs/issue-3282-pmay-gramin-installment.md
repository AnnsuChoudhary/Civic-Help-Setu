# PMAY-Gramin Housing Installment & Geo-Tagging Tracker (#3282)

## Overview
- **Issue**: #3282
- **Domain**: `housing`
- **Official Source**: https://pmayg.nic.in/
- **Service Module**: `src/services/pmayGraminInstallmentService.js`
- **Test Suite**: `src/services/pmayGraminInstallmentService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/pmayGraminInstallmentService.test.js
``
