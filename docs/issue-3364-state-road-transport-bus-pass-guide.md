# State Road-Transport Bus Pass Eligibility and Renewal Guide (`#3364`)

## Overview
- **Issue**: `#3364` — `[NSOC26][level2][feature] State Road-Transport Bus Pass Eligibility and Renewal Guide`
- **Service Module**: `src/services/issue3364StateBusPassDirectoryService.js`
- **Test Suite**: `src/services/issue3364StateBusPassDirectoryService.test.js`

## Acceptance Criteria Coverage
1. **State/Operator-Specific Eligibility & Current Official Forms**:
   - Covers 15 major Indian State Road Transport Corporations / city bus undertakings (`DTC`, `MSRTC`, `BEST`, `BMTC`, `KSRTC (Karnataka)`, `MTC / TNSTC`, `UPSRTC`, `GSRTC`, `RSRTC`, `TGSRTC`, `APSRTC`, `KSRTC (Kerala)`, `HRTC`, `OSRTC`, `PRTC / PUNBUS`) plus a national fallback (`OTHER_STATE_UT`).
   - Covers all required pass categories (`PASS_CATEGORIES`):
     - `student` (school, college, ITI/polytechnic, university, institution-attested forms, TN EMIS, Seva Sindhu, GSRTC ESCPS, KSRTC Kerala portal, HRTC Him Bus Card)
     - `senior_citizen` (state age thresholds such as 60+, 65–74, 75+ *Amrit Varishtha Nagrik Yojana*, 80+ slabs, token/smart card/ID rules)
     - `disability` (`>=40%` benchmark disability, UDID / Swavlamban Card, AP/Telangana SADAREM API/certificates, UPSRTC ETIM QR, TN e-Sevai PwD portal)
     - `other_notified` (Freedom Fighters, Accredited Journalists, notified state women free/concession schemes such as *Shakti*, *Vidiyal Payanam*, *Mahalakshmi*, *Mahila Samman*, chronic-illness patients, and general monthly/quarterly commuter passes)
2. **Renewal, Route Validity & Identity Proof Requirements**:
   - `getBusPassEligibilityAndRenewalGuide()` returns per-operator `officialForm`, `submissionMode`, `renewal` cycle & `universalRenewalPrinciples`, `routeValidity` & service-class exclusions (Non-AC/Ordinary vs Volvo/AC/Sleeper/Inter-state), and `identityProofRequirements` (core photo ID + category proof).
3. **Source Verification Dates & Official Counter/Portal Links**:
   - Every national source (`OFFICIAL_NATIONAL_SOURCES`) and every SRTC entry (`STATE_TRANSPORT_CORPORATION_DIRECTORY`) records `lastVerified` (`YYYY-MM-DD`), `officialPortalUrl`, `passPortalUrl`, `sourceReferenceName`, and `officialCounterChannels`.
   - `evaluateSourceFreshness()` enforces a 90-day freshness window and valid HTTPS official URLs.
4. **Strict Separation from Indian Railways Concessions**:
   - `RAILWAY_CONCESSION_NON_CONFLATION_NOTICE`, `BUS_PASS_VS_RAILWAY_CONCESSION_BOUNDARY`, and `checkRailwayConflation()` explicitly separate State Road-Transport Bus Passes from Indian Railways concessions, Railway Divyangjan Photo ID cards, UTS/PRS Season Tickets (MST/QST), and Metro rail cards.
5. **Privacy-Safe Local Checklist & Printable Reference**:
   - `sanitizeBusPassPrepInput()`, `saveLocalBusPassChecklist()`, and `loadLocalBusPassChecklist()` redact Aadhaar, PAN, phone, and email patterns before storing locally; `buildPrintableBusPassChecklistHtml()` outputs XSS-safe offline reference HTML.

## Verification
```bash
npx vitest run src/services/issue3364StateBusPassDirectoryService.test.js
npx eslint src/services/issue3364StateBusPassDirectoryService.js src/services/issue3364StateBusPassDirectoryService.test.js
npm run lint:security
npm run build
```
