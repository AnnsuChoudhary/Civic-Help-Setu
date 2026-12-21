# Overseas Name Change and Identity-Record Consistency

A checklist for managing identity records after a legal name change across jurisdictions.

> Related issue: #4074

## Confirm the legal basis
Determine which authority legally recognises the name change and whether the destination country requires registration, recognition or additional documentation. Check official civil registry, court or consular guidance.

## Prepare supporting records
Depending on the jurisdiction, you may need the legal name-change order or certificate, current and previous identity documents, birth or marriage records, and certified translations or legalisation. Keep originals secure.

## Update records systematically
Ask each authority or institution about its process and required sequence. This may include passport and immigration, national identity, tax and banking, education and professional records. One update may not change every database.

## Handle differences carefully
Use the spelling and format required by each authority. Where an older document remains valid or cannot yet be updated, carry linking evidence as instructed. Do not alter identity documents yourself.

## Keep a change log
Record the institution, submission date, reference, documents provided and confirmation received. Store copies securely and redact identifiers when seeking general help.

**Important:** Procedures are jurisdiction-specific. Confirm the current process with each issuing authority or a qualified adviser.


## Interactive implementation

- Route: `/international-journey/overseas-name-change-identity`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/overseas-name-change-identity.js`
- Includes a searchable preparation checklist, progress indicator, official starting-point links, session-only notes and a copyable summary.
- Progress and notes stay in component state and are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- Confirm recognition and document sequencing with every relevant issuing authority before changing or surrendering original records.

Run: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
