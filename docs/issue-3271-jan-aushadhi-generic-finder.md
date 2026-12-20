# PMBJP Jan Aushadhi Generic Medicine Price & Kendra Finder (#3271)

## Overview
- **Issue**: #3271
- **Domain**: `healthcare`
- **Official Source**: https://janaushadhi.gov.in/
- **Service Module**: `src/services/janAushadhiGenericService.js`
- **Test Suite**: `src/services/janAushadhiGenericService.test.js`

## Architecture & Privacy Safeguards
- **No Sensitive PII**: Built-in regex guards (`containsSensitivePII`, `redactSensitiveText`) block Aadhaar, PAN, phone numbers, email addresses, and bank account numbers.
- **Source & Freshness**: Every record tracks `sourceUrl`, `lastVerified`, and `isOfficial` with automated `evaluateFreshness` classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Workflow & Checklist**: Standardized 5-stage civic journey and progress-tracked preparation checklist.

## Verification
Run unit tests with:
``bash
npx vitest run src/services/janAushadhiGenericService.test.js
``
