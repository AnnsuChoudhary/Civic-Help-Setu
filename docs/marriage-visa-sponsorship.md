# Marriage Visa Sponsorship and Relationship Evidence

A document-planning checklist for genuine spouse or partner immigration applications.

> Related issue: #4073

## Start with official rules
Identify the destination country's immigration authority and exact spouse, partner or family route. Check sponsor and applicant eligibility, financial requirements, language rules, fees, processing steps and document validity periods.

## Organise truthful evidence
Depending on the official checklist, records may include marriage or civil partnership certificates, identity documents, shared-address records, joint financial commitments, communication history and evidence of time together. Explain gaps honestly.

## Translation and certification
Check whether documents need certified copies, legalisation, apostilles or approved translations. Confirm spelling and date consistency and follow the authority's process for discrepancies.

## Application preparation
Use current official forms, answer accurately, upload documents in the required format and retain submission and payment confirmations. Never fabricate or alter relationship evidence.

## Further information requests
Note the deadline, provide relevant evidence and keep proof of submission. Seek qualified advice for complex circumstances or refusals.

**Caution:** General preparation information only; requirements vary and change.


## Interactive implementation

- Route: `/international-journey/marriage-visa-sponsorship`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/marriage-visa-sponsorship.js`
- Includes a searchable preparation checklist, progress indicator, official starting-point links, session-only notes and a copyable summary.
- Progress and notes stay in component state and are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- Visa requirements and outcomes must be confirmed with the relevant destination-country immigration authority.

Run: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
