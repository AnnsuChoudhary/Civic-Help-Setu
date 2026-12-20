# Cross-Border Online Scam and Cybercrime Reporting Guide for Indians (#3960)

A local-first, privacy-minimised reporting guide and evidence organizer helping Indians respond to cross-border online fraud involving overseas callers, platforms, payment accounts, or perpetrators — without ever collecting credentials, OTPs, PINs, CVVs, card numbers, or remote-access codes, and without claiming to submit complaints or guarantee recovery.

## Routes & Key Files

- **Routes**: `/cross-border-scam-guide`, `/overseas-scam-reporting`, `/services/cross-border-scam-guide` (registered in `src/App.jsx` and `src/utils/diagnostics.js`)
- **Typed Models, Canonical Sources, Glossary & Country Fixtures**: `src/data/crossBorderScamGuideData.js`
- **Classification, Jurisdiction Routing, Freshness, Validation & Export Service**: `src/services/crossBorderScamGuideService.js`
- **Consent-Gated Local Storage & Revocation**: `src/services/crossBorderScamGuideStorage.js` (allowlisted as `chs_cross_border_scam_guide_v1` in `src/services/sensitiveStorageGuardService.js`)
- **Accessible, Printable & Low-Bandwidth UI**: `src/pages/CrossBorderScamGuidePage.jsx`, `src/pages/CrossBorderScamGuidePage.css`
- **Tests**:
  - Unit tests: `src/services/crossBorderScamGuideService.test.js`
  - Integration tests: `src/services/crossBorderScamGuideStorage.test.js`
  - End-to-end UI, accessibility, mobile & offline/error tests: `src/pages/CrossBorderScamGuidePage.test.jsx`

## Typed Models & 3-Layer Channel Separation

1. **Nine Runtime-Validated Models** (`validateCountryModel`, `validateJurisdictionModel`, `validateIncidentCategoryModel`, `validateAuthorityModel`, `validateEvidenceModel`, `validateSourceModel`, `validateWorkflowStateModel`, `validateConsentModel`, `validateUserControlledDataModel`).
2. **Strict Three-Layer Separation (`CHANNEL_LAYERS`)**:
   - **Indian Government & Statutory Channels (`INDIAN_GOVERNMENT`)**: I4C National Cyber Crime Reporting Portal (`https://cybercrime.gov.in/`) + Helpline `1930`, Emergency `112` (`https://112.gov.in/`), DoT Sanchar Saathi Chakshu (`https://sancharsaathi.gov.in/`), RBI Integrated Ombudsman CMS (`https://cms.rbi.org.in/`), MEA MADAD (`https://www.madad.gov.in/`), CERT-In (`https://www.cert-in.org.in/`), and MHA/CBI MLAT reference (`https://cbi.gov.in/MLATs-list`, strictly law-enforcement-to-law-enforcement).
   - **Destination-Country Official Authorities (`DESTINATION_COUNTRY_AUTHORITY`)**: US (`US` FBI IC3 `ic3.gov`, FTC ReportFraud `reportfraud.ftc.gov`), UK (`GB` Report Fraud `reportfraud.police.uk`), Singapore (`SG` ScamShield `scamshield.gov.sg`), UAE (`AE` Dubai Police eCrime `ecrime.ae`), Australia (`AU` ReportCyber `cyber.gov.au/report` conflicting-source fixture), Canada (`CA` CAFC stale verification fixture), plus `UNKNOWN` (spoofed/masked caller origin) and `XX` (unsupported destination fallback).
   - **Private Provider Processes (`PRIVATE_PROVIDER`)**: Issuing Bank / Card / UPI Fraud Desk (`npci.org.in`), PayPal Resolution Center (`paypal.com/disputes/`), WhatsApp In-App Safety Reporting (`faq.whatsapp.com/1142502316896996`), and Google Safe Browsing (`safebrowsing.google.com/safebrowsing/report_badware/?hl=en`).
3. **Urgent vs. Routine Action Separation**:
   - `classifyCrossBorderIncident()` explicitly separates immediate physical safety (`112`, MEA MADAD) and financial golden-hour freeze steps (`1930`, official card-back bank fraud helpline, uninstalling remote-access tools) from routine filing steps (`cybercrime.gov.in`, Chakshu, RBI CMS, foreign tips, platform abuse reports).

## Source Governance, Ownership & Limitations

- **Source Citations & Freshness**: Every channel links to an official primary `SourceModel` with `issuingAuthorityName`, `effectiveDate`, `lastCheckedAt`, `lastVerifiedAt`, `expiresAt`, `linkHealth`, `versionHistory[]`, and `reviewerNotes[]`.
- **Update Ownership & Review Queue**: `CrossBorderScamSourceReviewStore` allows users/maintainers to flag `STALE_SOURCE`, `BROKEN_LINK`, `CONFLICTING_SOURCE`, `JURISDICTION_GAP`, or `CORRECTION_REPORT` items and requires authorized reviewer roles (`reviewer`, `cyber_reviewer`, `moderator`, `admin`) plus mandatory written rationales before updating verified dates and bumping versions.
- **Explicit Limitations**:
  - This guide **never** files complaints, contacts police/banks/embassies, freezes accounts, or guarantees fund recovery.
  - Citizens cannot submit MLAT or Interpol NCB requests directly; foreign portals act as intelligence/local-nexus intake and cannot compel Indian bank reversals.
  - Conflicting (`AU`) and stale (`CA`) fixtures automatically withhold unverified procedural claims while retaining direct canonical links.

## Privacy Behaviour & Security Controls

- **Zero Secrets & Zero Card/Remote-Access Collection**: `validateNoProhibitedSecretsOrPII()` rejects OTPs, PINs, MPINs, CVVs, 13–19 digit card numbers, passwords, AnyDesk/TeamViewer/RustDesk session codes, Aadhaar, PAN, passport numbers, phone numbers, email addresses, IFSC codes, JWTs, and base64 scans. The UI provides zero password or file upload inputs.
- **Consent-Gated Save/Resume & Retention**: Disabled by default (`NOT_GRANTED`); supports `7`, `30`, or `90`-day bounded retention with auto-expiry on read, revocable minimised share grants (`CHECKLIST_ONLY`, `CHRONOLOGY_SUMMARY_ONLY`), and immediate full purge on consent withdrawal (integrated with `purgeCitizenStorageOnConsentWithdrawal()`).
- **Zero Sensitive Data in URLs, Analytics & Logs**: `sanitizePublicUrlParams()` and `buildPublicShareQueryString()` allowlist only non-sensitive enum/boolean filters (`cat`, `origin`, `payCountry`, `lowBw`, `plain`, `tab`). `buildSafeAnalyticsEvent()` excludes all notes and chronology payloads.

## Verification

```bash
npx vitest run src/services/crossBorderScamGuideService.test.js src/services/crossBorderScamGuideStorage.test.js src/pages/CrossBorderScamGuidePage.test.jsx
npx eslint src/data/crossBorderScamGuideData.js src/services/crossBorderScamGuideService.js src/services/crossBorderScamGuideStorage.js src/pages/CrossBorderScamGuidePage.jsx src/services/crossBorderScamGuideService.test.js src/services/crossBorderScamGuideStorage.test.js src/pages/CrossBorderScamGuidePage.test.jsx src/App.jsx src/utils/diagnostics.js src/services/sensitiveStorageGuardService.js
npm run lint:security
npm run contracts:check
npm run build
```
