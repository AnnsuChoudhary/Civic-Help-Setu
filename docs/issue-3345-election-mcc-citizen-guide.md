# Election Model Code of Conduct Citizen Reference and Reporting Guide (`#3345`)

## Overview
- **Issue**: `#3345` — `[NSOC26][level2][feature] Election Model Code of Conduct Citizen Reference and Reporting Guide`
- **Service Module**: `src/services/issue3345ElectionMccCitizenGuideService.js`
- **Test Suite**: `src/services/issue3345ElectionMccCitizenGuideService.test.js`

## Acceptance Criteria Coverage
1. **Current ECI Instructions, Election-Specific Notices & Applicability Period**:
   - `MCC_APPLICABILITY_RULES` and `evaluateMccApplicability()` explain that the Model Code of Conduct (MCC) takes effect immediately upon press announcement of the election schedule and remains active until completion of the election process, covering:
     - **Lok Sabha General Elections** (entire country)
     - **State Assembly General Elections** (entire State/UT)
     - **Bye-Elections** (constituency only in State capitals / metropolitan cities / municipal corporations; otherwise entire district(s))
     - **Local-Body Elections** (Panchayat/Municipal elections governed by the respective **State Election Commission (SEC)** under Articles 243K & 243ZA)
     - **48-Hour Silence Period** (Section 126 RP Act, 1951)
   - `SAMPLE_ELECTION_SPECIFIC_NOTICES`, `validateElectionSpecificNotice()`, and `getActiveElectionNotices()` validate official HTTPS `.gov.in` / `.nic.in` sources, real calendar dates (`isValidIsoDate()`), and 90-day freshness (`evaluateSourceFreshness()`).
2. **Difference Between MCC and Statutory Offences**:
   - `MCC_VS_STATUTORY_COMPARISON` and `getMccVsStatutoryComparison()` contrast MCC (Article 324 consensus/administrative code enforced by ECI/CEO/DEO/RO/FST) with statutory offences under the **Representation of the People Act, 1951** (Secs. 123, 125, 126, 126A, 127, 127A, 128, 130, 133, 135A, 135C), **Bharatiya Nyaya Sanhita, 2023 (BNS)** Chapter IX (Secs. 169–177) & Sec. 223, and public-property defacement / noise statutes.
   - `MCC_PROHIBITED_CONDUCT_CATEGORIES` and `getProhibitedConductGuide()` map common prohibited conduct across MCC Chapters I–VIII to administrative vs. statutory enforcement.
3. **Official cVIGIL / Reporting Links & Safe Evidence Guidance**:
   - `OFFICIAL_MCC_REPORTING_CHANNELS` and `getOfficialReportingChannels()` link strictly to verified HTTPS `.gov.in` / `.nic.in` portals (`https://cvigil.eci.gov.in`, `https://voters.eci.gov.in`, `https://www.eci.gov.in`, State CEO/SEC portals, `https://112.gov.in`, `https://cybercrime.gov.in`) plus Helpline `1950`.
   - `SAFE_EVIDENCE_GUIDANCE` and `getSafeEvidenceAndReportingPlan()` explain cVIGIL's live in-app photo/audio/2-minute video capture & 100-minute response framework, 100m booth perimeter & voting secrecy rules, and personal safety precautions.
4. **Never Host Unmoderated Accusations or Expose Complainant Identities**:
   - `ISSUE_3345_METADATA` (`hostsUnmoderatedAccusations: false`, `exposesComplainantIdentities: false`, `submitsOfficialComplaints: false`), `NON_ACCUSATION_AND_PRIVACY_NOTICE`, and `enforceAntiAccusationAndComplainantPrivacy()` block/reject complainant identity fields, sensitive PII, and unmoderated public-accusation fields, while `buildPrintableMccReferenceHtml()` escapes all HTML outputs safely.

## Verification
```bash
npx vitest run src/services/issue3345ElectionMccCitizenGuideService.test.js
npx eslint src/services/issue3345ElectionMccCitizenGuideService.js src/services/issue3345ElectionMccCitizenGuideService.test.js
npm run lint:security
npm run build
```
