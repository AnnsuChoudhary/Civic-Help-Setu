# Unsolicited Commercial Communication and Telecom Preference Complaint Guide (`#3328`)

## Overview
- **Issue**: `#3328` — `[NSOC26][level2][feature] Unsolicited Commercial Communication and Telecom Preference Complaint Guide`
- **Domain**: `telecom-consumer-protection-ucc-dnd`
- **Source Version**: `2026.12.19-trai-tcccpr-2018` (last verified `2026-12-19`)
- **Service Module**: [`src/services/issue3328TelecomPreferenceUccGuideService.js`](../src/services/issue3328TelecomPreferenceUccGuideService.js)
- **Test Suite**: [`src/services/issue3328TelecomPreferenceUccGuideService.test.js`](../src/services/issue3328TelecomPreferenceUccGuideService.test.js)

## Official TRAI / DoT Channels & Verified TSP Portals
All regulatory channels use verified HTTPS `.gov.in` endpoints and official shortcodes (`1909`, `1930`, `1915`) with zero published personal or caller phone numbers:
- **TRAI 1909 Short Code (SMS / Voice IVRS) & TRAI DND App**: `https://trai.gov.in` | Shortcode: `1909`
- **DoT Sanchar Saathi — Chakshu (Suspected Fraud & Spam Reporting)**: `https://sancharsaathi.gov.in`
- **National Cyber Crime Reporting Portal (Financial Fraud Loss)**: `https://cybercrime.gov.in` | Helpline: `1930`
- **CPGRAMS (DoT Grievance Escalation)**: `https://pgportal.gov.in`
- **National Consumer Helpline (`1915`) & e-Jagriti**: `https://consumerhelpline.gov.in` / `https://e-jagriti.gov.in`
- **Verified TSP DND & Support Portals**: `TELECOM_SERVICE_PROVIDERS` (Bharti Airtel, Reliance Jio, Vi, BSNL, MTNL) validated via `isVerifiedTspUrl()`.

## Acceptance Criteria Coverage
1. **Explain Current TRAI Preference Categories and Reporting Channels**:
   - `TRAI_PREFERENCE_CATEGORIES` and `explainPreferenceCategoriesAndChannels()` document Category `0` (Fully Blocked — `START 0` to `1909`) and Categories `1`–`8` (Banking/Insurance/Financial Products/Credit Cards, Real Estate, Education, Health, Consumer Goods & Automobiles, Communication/Broadcasting/Entertainment/IT, Tourism & Leisure, Food & Beverages), plus `SMS_HEADER_SUFFIXES` (`-P`, `-S`, `-T`, `-G`) and `CALLER_NUMBER_SERIES_TYPES` (`140` telemarketing, `160` service/transactional, 10-digit UTM, alpha DLT headers, OTT/spoofed).
2. **Provide a Safe Message/Call Evidence Checklist with Number Masking by Default**:
   - `maskPhoneNumber()`, `detectPhoneNumbers()`, `redactNumbersAndPII()`, `captureLocalUccEvidence()`, and `buildSafeUccEvidenceChecklist()` mask phone numbers by default (`******3210`), redact OTPs/UPI/emails/PII, classify sender series, and verify the **7-day TRAI UCC filing window** (with 30-day Sanchar Saathi context).
3. **Show Complaint Reference Tracking and Escalation Stages**:
   - `ESCALATION_STAGES`, `trackLocalComplaintReference()`, and `advanceComplaintEscalation()` track complaint/docket/appeal references strictly locally (`localOnlyTracking: true`, `remoteUploadEnabled: false`) across the 4-stage escalation path: Stage 1 (`1909` / TRAI DND App / TSP initial UCC report) -> Stage 2 (TSP Complaint Centre docket, standard 3-day window) -> Stage 3 (TSP Appellate Authority appeal within 15 days under TCCRR 2012) -> Stage 4 (DoT CPGRAMS / TRAI / NCH `1915` / e-Jagriti), plus parallel Sanchar Saathi Chakshu / Cybercrime `1930` routing for fraud.
4. **Do Not Publish Phone Numbers or Encourage Retaliation Against Callers**:
   - `PHONE_MASKING_AND_NO_PUBLICATION_NOTICE`, `ANTI_RETALIATION_NOTICE`, `detectRetaliationOrDoxxing()`, `generateUccComplaintGuidePackage()`, and `exportUccComplaintGuideText()` enforce zero published phone numbers and actively block call/SMS/OTP bombing, harassment, threats, or doxxing.

## Verification
```bash
npx vitest run src/services/issue3328TelecomPreferenceUccGuideService.test.js
npx eslint src/services/issue3328TelecomPreferenceUccGuideService.js src/services/issue3328TelecomPreferenceUccGuideService.test.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/services/issue3328TelecomPreferenceUccGuideService.js
npm run contracts:check
npm run build
```
