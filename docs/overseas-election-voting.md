# Overseas Election Participation and Voting Rights

A neutral checklist for citizens checking whether and how they can vote while abroad.

> Related issue: #4072

## Confirm eligibility and rules
Identify the election and responsible election authority. Check its official website for overseas eligibility, registration deadlines, permitted voting methods and required documents. Rules may differ between election types and jurisdictions.

## Registration and ballot arrangements
- Confirm whether overseas registration or an update is required.
- Check whether postal, in-person, proxy or embassy voting is legally available.
- Verify registration, ballot issue and return deadlines, allowing for international delivery.
- Follow official identity and witness requirements.

## Protect your vote and information
Use official election portals and published contacts. Do not share authentication codes or ballot credentials. Follow ballot secrecy instructions and avoid posting a marked ballot online.

## If there is a problem
Contact the election authority through its official channel. Keep dates, error messages and reference numbers without sharing sensitive voter information publicly.

**Neutrality:** This guide does not endorse any candidate or party. The election authority is the source for current rules.


## Interactive implementation

- Route: `/international-journey/overseas-election-voting`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/overseas-election-voting.js`
- Includes a searchable preparation checklist, progress indicator, official starting-point links, session-only notes and a copyable summary.
- Progress and notes stay in component state and are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- Election registration, voting method and eligibility must be confirmed with the competent election authority.

Run: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
