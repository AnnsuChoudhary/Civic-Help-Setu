# Service Voter and Postal Ballot Eligibility Procedure Explainer (`#3343`)

## Overview
- **Issue**: `#3343` — `[NSOC26][level2][feature] Service Voter and Postal Ballot Eligibility Procedure Explainer`
- **Service Module**: `src/services/issue3343ServiceVoterPostalBallotService.js`
- **Test Suite**: `src/services/issue3343ServiceVoterPostalBallotService.test.js`

## Acceptance Criteria Coverage
1. **Separate Service Voters, Eligible Absentee Voters, and Other Special Categories**:
   - `getSeparatedVoterCategories()` and `ELIGIBLE_VOTER_CATEGORIES` strictly separate:
     - **Service Voters** (`Sec. 20(8)` RP Act, 1950; `Rule 7` Registration of Electors Rules, 1960): Armed Forces (`Form 2`), State Armed Police serving outside their home State (`Form 2A`), and Government of India employees posted outside India (`Form 3`), including ETPBMS & Classified Service Voter (CSV) Proxy options (`Form 13F` / `Form 13G`).
     - **Eligible Absentee Voters** (`Sec. 60(c)` RP Act, 1951; `Part IIIB` Conduct of Elections Rules, 1961; `Form 12D`): Senior Citizens aged **85+ years** (`AVSC`, updated per Conduct of Elections (Amendment) Rules, 2024), Persons with Disabilities with 40%+ benchmark disability (`AVPD`), ECI-notified Essential Services (`AVES`), and health-notified categories (`AVCO`).
     - **Other Special Categories**: Voters on Election Duty (`Form 12` Postal Ballot or `Form 12A` / `Form 12B` Election Duty Certificate), Special Voters holding declared high offices (`Form 1` + `Form 12`), Electors under Preventive Detention (`Rule 18`/`21` State Govt intimation within 15 days), and Notified Class of Electors such as Kashmiri Migrants (`Form 12C` / `Form M`), plus explicit non-eligible clarifications for Overseas/NRI electors (`Form 6A`) and general domestic migrants/students.
2. **Category-Specific Forms, Deadlines, and Official Authority Links**:
   - `getCategoryFormsAndDeadlines()` and `STATUTORY_FORMS_CATALOG` map roll enrollment forms, postal/proxy application forms, statutory deadlines (e.g., 5 days from election notification for `Form 12D`, nomination deadline for service roll & `Form 13F`, 7/4 days before poll for `Form 12`/`12A`, 15 days for preventive detention intimation, and return before commencement of counting), and `Forms 13A/13B/13C/13D` return-packet rules (`POSTAL_BALLOT_RETURN_RULES`).
   - `getOfficialAuthorityLinks()` links exclusively to verified HTTPS `.gov.in` / `.nic.in` portals (`https://servicevoter.eci.gov.in`, `https://etpbms.eci.gov.in`, `https://voters.eci.gov.in`, `https://electoralsearch.eci.gov.in`, `https://www.eci.gov.in`, `https://www.indiacode.nic.in`, State/UT CEO portals) with 90-day freshness validation.
3. **Checklist Without Collecting Service or Deployment Details**:
   - `enforceNoServiceOrDeploymentDetails()` and `generateProcedureChecklist()` strip or reject service numbers, ranks, unit/battalion/regiment names, postings, deployment locations, record-office addresses, ETPBMS PINs, sensitive PII, and vote choices, producing an actionable category checklist with `collectsServiceOrDeploymentDetails: false`.
4. **Clear Election Notification Dependency Statement**:
   - `ELECTION_NOTIFICATION_DEPENDENCY_NOTICE` and `evaluateElectionNotificationContext()` explicitly state across every explainer, checklist, JSON export, and XSS-safe printable HTML guide (`buildPrintableServicePostalBallotHtml()`) that final eligibility, notified categories, and exact cut-off dates depend on the applicable election notification.

## Verification
```bash
npx vitest run src/services/issue3343ServiceVoterPostalBallotService.test.js
npx eslint src/services/issue3343ServiceVoterPostalBallotService.js src/services/issue3343ServiceVoterPostalBallotService.test.js
npm run lint:security
npm run build
```
