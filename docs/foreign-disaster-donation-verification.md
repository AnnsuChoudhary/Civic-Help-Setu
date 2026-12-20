# Foreign Disaster Donation Verification

A donor checklist for verifying overseas emergency appeals and reducing fraud risk.

> Related issue: #4070

## Verify the appeal
- Find the organisation independently rather than relying on a forwarded link.
- Check its legal identity and registration with the relevant charity regulator where available.
- Confirm the appeal appears on its verified website or authenticated channel.
- Review the implementing partner, destination, purpose and intended use of funds.
- Check explanations of fees, currency conversion and reporting.

## Donate safely
Use a payment method linked from the verified organisation's website. Check the recipient name. Be cautious of pressure, guaranteed outcomes, personal accounts, cryptocurrency-only requests or requests for OTPs and passwords.

## Keep evidence
Save the appeal page, date checked, organisation details, receipt and relevant transfer documentation. Do not publish sensitive payment information.

## If something appears wrong
Pause payment, contact the organisation through independently verified details and report suspected fraud to the payment provider or competent authority. Preserve transaction references if payment was made.

**Note:** Registration alone does not prove a specific appeal is genuine or effective.


## Interactive implementation

- Route: `/international-journey/foreign-disaster-donation-verification`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/foreign-disaster-donation-verification.js`
- Includes a searchable preparation checklist, progress indicator, official starting-point links, session-only notes and a copyable summary.
- Progress and notes stay in component state and are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- Verify current jurisdiction-specific requirements with the issuing authority; links are starting points, not endorsements.

Run: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
