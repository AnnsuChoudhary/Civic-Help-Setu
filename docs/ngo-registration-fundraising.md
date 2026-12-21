# NGO Registration and Charitable Fundraising Due Diligence

A due-diligence checklist for organisations preparing to register or fundraise across borders.

> Related issue: #4069

## Establish the legal context
Identify where the organisation is incorporated, operates, raises funds and where donors are located. Confirm the appropriate legal form and registration route with the official regulator or qualified local adviser.

## Governance file
- Proposed name, purpose and governing documents.
- Founders, directors or trustees and eligibility declarations.
- Governance, conflict-of-interest and financial-control policies.
- Registered address and authorised contact details.
- Required registrations, licences and reporting obligations.

## Fundraising readiness
Verify solicitation registration, permits, tax disclosures and platform checks in each target location. Publish accurate descriptions of the organisation, intended use of funds, fees and refunds. Protect donor information.

## Ongoing compliance
Document approvals and unusual transactions, maintain independent accounts and meet filing and audit requirements. Never describe a pending application as approved charitable status.

**Caution:** Requirements vary by jurisdiction. Confirm current rules before accepting donations or making public claims.


## Interactive implementation

- Route: `/international-journey/ngo-registration-fundraising`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/ngo-registration-fundraising.js`
- Includes a searchable preparation checklist, progress indicator, official starting-point links, session-only notes and a copyable summary.
- Progress and notes stay in component state and are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- Verify current jurisdiction-specific requirements with the issuing authority; links are starting points, not endorsements.

Run: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
