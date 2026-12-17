# Political Party Registration and Public Financial Disclosure Reference (`#3348`)

## Overview
- **Issue**: `#3348` — `[NSOC26][level2][feature] Political Party Registration and Public Financial Disclosure Reference`
- **Service Module**: `src/services/issue3348PoliticalPartyDisclosureService.js`
- **Test Suite**: `src/services/issue3348PoliticalPartyDisclosureService.test.js`

## Acceptance Criteria Coverage
1. **Link to ECI and Other Competent Authority Records**:
   - `COMPETENT_AUTHORITIES` and `getCompetentAuthorityRecords()` link strictly to verified HTTPS `.gov.in` / `.nic.in` portals with 90-day freshness validation (`evaluateSourceFreshness()`):
     - Election Commission of India (`https://www.eci.gov.in`)
     - ECI Integrated Election Expenditure Monitoring System (`https://iems.eci.gov.in`)
     - State/UT Chief Electoral Officers (e.g., `https://ceodelhi.gov.in`, `https://ceo.maharashtra.gov.in`)
     - State Election Commissions for local-body elections (`https://mahasec.maharashtra.gov.in`)
     - Income Tax Department / CBDT (`https://www.incometax.gov.in`)
     - Ministry of Corporate Affairs (`https://www.mca.gov.in`)
     - RTI Online Portal (`https://rtionline.gov.in`)
2. **Distinguish Registration, Recognition, Audited Accounts, and Contribution Reports**:
   - `RECORD_TYPE_DISTINCTIONS` and `distinguishDisclosureRecordTypes()` separate:
     - **Registration** (Section 29A, Representation of the People Act, 1951 — legal status as a registered party / RUPP)
     - **Recognition & Symbol Allotment** (Election Symbols (Reservation and Allotment) Order, 1968 — National/State recognition and reserved symbol, distinct from SEC local-body rules)
     - **Annual Audited Accounts** (Chartered Accountant-certified Balance Sheet, Income & Expenditure, and Receipts & Payments)
     - **Annual Contribution Reports — Form 24A** (Section 29C RP Act 1951 & Rule 85B — itemized donations exceeding ₹20,000, linked to Section 13A Income-tax exemption)
     - **Party Election Expenditure Statements** (election-specific party spending)
   - `DISCLOSURE_SCOPE_EXPLAINER` and `getDisclosureScopeExplanation()` clearly explain what is publicly disclosed versus what is not disclosed (e.g., donations of ₹20,000 or less not itemized in Form 24A, confidential full ITRs, periodic rather than real-time reporting).
3. **Display Financial Year and Publication Date for Each Document**:
   - `validateFinancialYear()`, `isValidCalendarDate()`, `createDocumentReferenceRecord()`, `formatDocumentReferenceDisplay()`, `listDocumentReferences()`, CSV/JSON exports, and `buildPrintablePartyDisclosureReferenceHtml()` explicitly validate and display `financialYear` and `publicationDate` for every document.
4. **No Political Preference Profiles or Partisan Rankings**:
   - `ISSUE_3348_METADATA` (`createsPoliticalPreferenceProfiles: false`, `createsPartisanRankings: false`), `NON_PARTISAN_DISCLAIMER`, and `enforceNeutralityAndPrivacy()` block/strip profiling and partisan ranking fields alongside sensitive PII, keep document ordering strictly chronological/neutral, and escape HTML/CSV outputs safely.

## Verification
```bash
npx vitest run src/services/issue3348PoliticalPartyDisclosureService.test.js
npx eslint src/services/issue3348PoliticalPartyDisclosureService.js src/services/issue3348PoliticalPartyDisclosureService.test.js
npm run lint:security
npm run build
```
