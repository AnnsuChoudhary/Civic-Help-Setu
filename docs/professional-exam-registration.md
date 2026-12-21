# Professional Exam Registration and Test-Centre Access

A practical checklist for candidates registering for an overseas professional examination.

> Related issue: #4066

Confirm the examining body and the country where the exam will be taken. Use only the examining body's official website and verify that the exam and test centre are approved for the relevant qualification.

## Before registration
- Check eligibility, prerequisites, application windows and deadlines.
- Confirm accepted identity documents and exact name-matching rules.
- Review accessibility and accommodation request procedures.
- Check fees, currency, refund rules, rescheduling limits and payment methods.

## Registration checklist
- Create an account using an accessible email address.
- Enter your legal name exactly as shown on the required identity document.
- Select the correct exam, location, language and session.
- Review entries before submitting and save the confirmation reference.
- Confirm the booking in the candidate portal and retain the official receipt.

## Test-day preparation
Recheck the venue, local time zone, arrival instructions and permitted items. Verify the accepted identity document and validity requirements. Keep the admission notice and official support details available.

## If registration fails
Record the date, error message, exam name and candidate reference without sharing passwords or full identity numbers. Contact official support and request written confirmation. Use the published complaints process if unresolved.

**Note:** General information only. The examining body controls current rules and eligibility.


## Interactive implementation

- Route: `/international-journey/professional-exam-registration`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/professional-exam-registration.js`
- The workspace provides a searchable checklist, completion progress, official starting-point links, private session-only notes and a copyable preparation summary.
- Checklist progress and notes remain in component state; they are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- Source links are starting points, not endorsements. Confirm current jurisdiction-specific requirements with the issuing authority.

Run the focused test with: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
