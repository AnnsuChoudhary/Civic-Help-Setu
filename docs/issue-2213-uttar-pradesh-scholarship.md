# Uttar Pradesh Pre-Matric & Post-Matric Scholarship (#2213)

## Overview
- **Issue**: #2213
- **Domain**: `scholarship`
- **Official Source**: https://scholarship.up.gov.in/
- **Service Module**: `src/services/uttarPradeshScholarshipService.js`
- **Test Suite**: `src/services/uttarPradeshScholarshipService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/uttarPradeshScholarshipService.test.js
``
