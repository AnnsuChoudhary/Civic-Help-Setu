# ESIC Medical, Sickness & Maternity Benefit Claim Guide (#3266)

## Overview
- **Issue**: #3266
- **Domain**: `labour-welfare`
- **Official Source**: https://www.esic.gov.in/
- **Service Module**: `src/services/esiMedicalSicknessService.js`
- **Test Suite**: `src/services/esiMedicalSicknessService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/esiMedicalSicknessService.test.js
``
