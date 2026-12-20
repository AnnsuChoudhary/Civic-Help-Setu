# Cooperative Society Liquidation and Depositor Claim Process Navigator (`#3375`)

## Overview
- **Issue**: #3375 (`[NSOC26][level2][feature] Cooperative Society Liquidation and Depositor Claim Process Navigator`)
- **Domain**: `cooperative-society-liquidation-claims`
- **Regulators**: Central Registrar of Cooperative Societies (CRCS) / State Registrars of Cooperative Societies (RCS) / Ministry of Cooperation
- **Service Module**: `src/services/issue3375CooperativeSocietyLiquidationService.js`
- **Test Suite**: `src/services/issue3375CooperativeSocietyLiquidationService.test.js`

## Official Sources & Governing Rules
- **Office of Central Registrar of Cooperative Societies (CRCS)**: `https://crcs.gov.in` (last verified `2026-12-17`)
- **Ministry of Cooperation**: `https://cooperation.gov.in` (last verified `2026-12-17`)
- **India Code — Multi-State Co-operative Societies Act, 2002**: `https://www.indiacode.nic.in` (last verified `2026-12-17`)
- **National Portal of India — State Cooperative Departments / RCS Directory**: `https://services.india.gov.in` (last verified `2026-12-17`)
- **DICGC List of Insured Banks (Bank vs. Society Boundary Check)**: `https://www.dicgc.org.in` (last verified `2026-12-17`)
- **RBI Press Releases & Advisories**: `https://www.rbi.org.in` (last verified `2026-12-17`)
- **CPGRAMS (Administrative Delay Escalation for Central Offices)**: `https://pgportal.gov.in` (last verified `2026-12-17`)
- **Governing Statutory Versions**:
  - `Multi-State Co-operative Societies Act, 2002` (Sections 86–93, effective `2002-08-19`)
  - `Multi-State Co-operative Societies (Amendment) Act, 2023` (effective `2023-08-03`)
  - `State Cooperative Societies Acts & Rules` (Registrar winding-up, Liquidator public notice, statutory appeals)
  - `DICGC Act, 1961` (distinction boundary: deposit insurance applies only to insured banks, NOT non-bank cooperative societies)

## Implemented Capabilities
1. **Society Type & Competent Registrar/Liquidator Identification (`identifySocietyAndCompetentAuthority`, `COMPETENT_AUTHORITY_PROFILES`)**:
   - Routes Multi-State Credit/Non-Credit Societies to CRCS and MSCS Act Liquidators, State Credit/Thrift Societies, PACS, and Housing Societies to the competent State RCS and Official Liquidator, and explicitly flags RBI-licensed Cooperative Banks as a separate DICGC banking regime.
   - Never fabricates live society registration status and never conflates non-bank society winding-up with bank failure.
2. **Claim Submission, Public Notice & Record Preservation Guidance (`buildClaimAndNoticeGuidance`, `PUBLIC_NOTICE_VERIFICATION_CHECKS`, `CLAIM_SUBMISSION_PHASES`, `RECORD_PRESERVATION_GUIDELINES`, `BANK_VS_SOCIETY_COMPARISON_MATRIX`)**:
   - Explains how to verify winding-up order numbers, appointed Liquidator identities, and claim cut-off dates from official portals/Gazettes.
   - Guides claimants on preserving original FD/RD receipts, passbooks, UTR/cheque payment trails, stamped Liquidator acknowledgements, and separating deposits from member share capital (equity).
   - Enforces `NON_GUARANTEE_DISCLAIMER` and `BANK_INSURANCE_DISTINCTION_NOTICE`.
3. **Claimant Checklist & Local-Only Status-Note Tracker (`getClaimantChecklist`, `createLocalClaimantTracker`, `toggleClaimantChecklistItem`, `addClaimantStatusNote`, `buildPrintableClaimantSummaryHtml`)**:
   - Provides a staged claimant preparation checklist and timestamped local status-note tracker persisted strictly in local browser storage.
   - Blocks prohibited PII keys and Aadhaar/PAN/IFSC/phone/email/account-number patterns (`containsSensitivePII`, `redactSensitiveText`, `assertNoProhibitedPiiKeys`), while generating XSS-safe printable HTML with `[FILL OFFLINE]` placeholders.

## Verification
```bash
npx vitest run src/services/issue3375CooperativeSocietyLiquidationService.test.js
npm run lint
npm run lint:security
npm run build
```
