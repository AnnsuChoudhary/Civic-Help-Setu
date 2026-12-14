# PM-POSHAN Mid-Day Meal Nutrition & Social Audit Guide (#3279)

## Overview
- **Issue**: #3279
- **Domain**: `nutrition`
- **Official Source**: https://pmposhan.education.gov.in/
- **Service Module**: `src/services/middayMealNutritionAuditService.js`
- **Test Suite**: `src/services/middayMealNutritionAuditService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/middayMealNutritionAuditService.test.js
``
