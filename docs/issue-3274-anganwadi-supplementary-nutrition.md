# Anganwadi Supplementary Nutrition & Take-Home Ration (#3274)

## Overview
- **Issue**: #3274
- **Domain**: `anganwadi`
- **Official Source**: https://wcd.nic.in/
- **Service Module**: `src/services/anganwadiNutritionService.js`
- **Test Suite**: `src/services/anganwadiNutritionService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/anganwadiNutritionService.test.js
``
