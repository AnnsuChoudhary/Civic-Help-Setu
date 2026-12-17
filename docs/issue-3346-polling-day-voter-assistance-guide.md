# Polling Day Voter Assistance and Queue Information Rights Guide (`#3346`)

## Overview
- **Issue**: `#3346` — `[NSOC26][level2][feature] Polling Day Voter Assistance and Queue Information Rights Guide`
- **Service Module**: `src/services/issue3346PollingDayVoterAssistanceService.js`
- **Test Suite**: `src/services/issue3346PollingDayVoterAssistanceService.test.js`

## Acceptance Criteria Coverage
1. **Link to Current ECI Voter Guidance and Helplines**:
   - `OFFICIAL_ECI_GUIDANCE_LINKS` and `getOfficialVoterGuidanceAndHelplines()` link strictly to verified HTTPS `.gov.in` / `.nic.in` portals with 90-day freshness validation (`evaluateSourceFreshness()`):
     - ECI Voters' Service Portal (`https://voters.eci.gov.in`)
     - ECI Electoral Roll & Polling Station Search (`https://electoralsearch.eci.gov.in`)
     - Election Commission of India Main & PwD Portals (`https://www.eci.gov.in`, `https://www.eci.gov.in/persons-with-disabilities`)
     - State/UT Chief Electoral Officer Portal reference (e.g., `https://ceodelhi.gov.in`)
     - National Emergency Support (`https://112.gov.in`)
   - `OFFICIAL_ELECTION_HELPLINES` covers National Voter Helpline `1950` (including `ECI <EPIC_NO>` SMS), `Saksham-ECI` App, `Voter Helpline App (VHA)`, `cVIGIL` App, and `112` Emergency Helpline.
2. **Explain Assistance Rules for Eligible Voters and Accessibility Needs**:
   - `QUEUE_ARRANGEMENT_RULES` and `ACCESSIBILITY_AND_ASSISTANCE_RULES` (via `getVoterAssistanceAndQueueRules()`) explain separate queues, priority/out-of-turn entry for PwDs, senior citizens, pregnant women, and mothers with infants, closing-hour queue protection (Rule 49O), 100m/200m booth perimeter & device rules, Assured Minimum Facilities (AMF: ramps, wheelchairs, Braille overlays, volunteers, water, shaded seating), Form 12D pre-poll context, and statutory **Rule 49N companion rules** (companion aged 18+, max 1 elector per companion per day, signed secrecy declaration), plus Rules 49J, 49MA, and 49P.
   - `IDENTIFICATION_ALTERNATIVES` and `getIdentificationAlternatives()` cover EPIC plus all **12 ECI-approved alternative photo ID documents** and remind electors that Voter Slip alone is insufficient and Electoral Roll listing is mandatory.
3. **Show Only Verified Polling-Station Information & Label Live Queue Data Unavailable**:
   - `validatePollingStationRecord()` and `getVerifiedPollingStations()` display only `VERIFIED` records backed by fresh HTTPS `.gov.in` / `.nic.in` sources, excluding crowd-sourced, unverified, or stale records.
   - `evaluateLiveQueueStatus()` explicitly labels live queue data as `UNAVAILABLE` (`LIVE_QUEUE_UNAVAILABLE_LABEL`) unless a verified, fresh official `.gov.in`/`.nic.in` live queue feed is configured.
4. **Never Request or Store Vote Choice or Ballot Information**:
   - `ISSUE_3346_METADATA` (`requestsVoteChoice: false`, `storesBallotInformation: false`, `nonPartisan: true`), `NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE` (Section 128 RP Act, 1951), and `enforceBallotSecrecyAndPrivacy()` block/reject vote-choice, candidate/party preference, EVM, and VVPAT fields alongside prohibited PII, and escape all HTML/JSON outputs.

## Verification
```bash
npx vitest run src/services/issue3346PollingDayVoterAssistanceService.test.js
npx eslint src/services/issue3346PollingDayVoterAssistanceService.js src/services/issue3346PollingDayVoterAssistanceService.test.js
npm run lint:security
npm run build
```
