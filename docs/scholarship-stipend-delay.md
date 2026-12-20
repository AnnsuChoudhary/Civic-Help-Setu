# Scholarship Stipend Delay and Sponsor Complaint Preparation

A record-keeping and escalation guide for delayed scholarship or sponsored stipend payments.

> Related issue: #4067

## First checks
- Read the award letter for payment schedule, conditions and required reports.
- Check the sponsor's official portal for pending documents or notices.
- Confirm submitted bank details only through the sponsor's approved process.
- Check whether the institution must certify enrolment or progress.

## Build a payment timeline
Record expected payment dates, actual credits, portal status, submissions and replies. Keep award letters, official emails, receipts and relevant bank entries. Redact unrelated transactions and account identifiers when sharing evidence.

## Prepare a complaint
Include the award reference, payment period, expected amount, amount received, steps already taken and the resolution requested. Attach relevant documents and use the sponsor's published complaint channel.

## Escalation
Allow the published response period. If unresolved, follow the formal appeal route and ask the institution's scholarship office to verify its submission where appropriate. Keep copies and reference numbers.

**Safety:** Do not pay an intermediary or disclose OTPs, passwords or full bank details. Verify contacts through the sponsor's official website.


## Interactive implementation

- Route: `/international-journey/scholarship-stipend-delay`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/scholarship-stipend-delay.js`
- The workspace provides a searchable checklist, completion progress, official starting-point links, private session-only notes and a copyable preparation summary.
- Checklist progress and notes remain in component state; they are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- Source links are starting points, not endorsements. Confirm current jurisdiction-specific requirements with the issuing authority.

Run the focused test with: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
