# Electoral Roll Name Inclusion, Deletion and Correction Rights Navigator (`#3340`)

## Overview
- **Issue**: `#3340` — `[NSOC26][level2][feature] Electoral Roll Name Inclusion, Deletion and Correction Rights Navigator`
- **Service Module**: `src/services/issue3340ElectoralRollRightsNavigatorService.js`
- **Test Suite**: `src/services/issue3340ElectoralRollRightsNavigatorService.test.js`

## Acceptance Criteria Coverage
1. **Explain Form 6, Form 7, and Form 8 Purposes Using Current ECI Sources (and Keep Distinct from General ID Correction Services)**:
   - `getFormsGuide()` and `ECI_FORMS_CATALOG` document **Form 6** (new/first-time inclusion; shifting removed w.e.f. 1 August 2022), **Form 7** (objection to proposed inclusion or deletion on statutory grounds with mandatory Rules 18–20 & 26 notice/hearing safeguards), and **Form 8** (consolidated form for intra/inter-constituency shifting of residence, correction of entries, replacement EPIC, and PwD marking, merging abolished Form 8A), plus boundary clarifications for **Form 6A** and **Form 6B**.
   - `IDENTITY_DOCUMENT_DISTINCTION_MATRIX` and `GENERAL_ID_DISTINCTION_NOTICE` strictly separate Electoral Roll / EPIC procedures from general identity-document correction services (**Aadhaar / UIDAI**, **PAN**, **Passport**, **Driving Licence**) and surface the voluntary-Aadhaar rule under **Section 23(4)/(5) RP Act, 1950**.
2. **State / UT and Constituency-Specific Official Lookup and Application Links**:
   - `getConstituencyLookupAndApplicationLinks()` resolves all **36 State/UT Chief Electoral Officer (CEO)** portals alongside national ECI lookup and application portals (`https://electoralsearch.eci.gov.in`, `https://voters.eci.gov.in`, `https://www.eci.gov.in`, `https://www.indiacode.nic.in`, `https://ecisveep.nic.in`), strictly validated for HTTPS `.gov.in` / `.nic.in` domains and 90-day freshness, with AC/Part PDF lookup instructions and Helpline `1950`.
3. **Claims / Objections Windows, Appeals, and Supported Reference Tracking**:
   - `getClaimsObjectionsAndTrackingGuide()` documents Special Summary Revision (SSR) 30-day / 15-day windows (Rule 12), 7-clear-day notice-board exhibition (Forms 9/10/11/11A/11B), continuous year-round updation, the **Section 23(3)** pre-election statutory freeze, and **Section 24** first/second appeals (15 days to DM/DEO; 30 days to CEO).
   - `REFERENCE_TRACKING_GUIDE` documents supported official tracking channels (`https://voters.eci.gov.in`, Voter Helpline App, Helpline `1950` / ERO-BLO acknowledgement slip), lifecycle stages, and offline/freeze-window caveats.
4. **Zero Voter Credential Collection & No Eligibility Inference from Incomplete Data**:
   - `sanitizeNavigatorInput()` strips and redacts EPIC numbers, passwords, OTPs, captchas, session tokens, Aadhaar, PAN, mobile numbers, emails, DOBs, house addresses, and Reference IDs.
   - `assessElectoralRollAction()` returns `INDETERMINATE_INCOMPLETE_DATA` (`eligibilityInferred: false`) whenever required statutory confirmations are missing or incomplete, and `exportElectoralRollGuideJson()` / `buildPrintableElectoralRollGuideHtml()` produce credential-free JSON and XSS-safe printable HTML.

## Verification
```bash
npx vitest run src/services/issue3340ElectoralRollRightsNavigatorService.test.js
npx eslint src/services/issue3340ElectoralRollRightsNavigatorService.js src/services/issue3340ElectoralRollRightsNavigatorService.test.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/services/issue3340ElectoralRollRightsNavigatorService.js
npm run contracts:check
npm run build
```
