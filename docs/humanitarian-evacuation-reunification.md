# Humanitarian Evacuation and Family Reunification

A safety-first information checklist for people seeking evacuation or family-reunification assistance.

> Related issue: #4071

## Prioritise immediate safety
For an immediate threat, follow local emergency services and recognised humanitarian organisations. Do not travel to a crossing, shelter or assembly point unless current official guidance says it is safe.

## Identify trusted channels
Use official government emergency pages, recognised humanitarian agencies and verified consular channels. Confirm contact details independently. Be cautious of anyone demanding payment, passwords or documents in exchange for guaranteed evacuation.

## Prepare essential information
Where safe, keep accessible copies of identity and travel documents, essential medication information and emergency contacts. Share only the minimum information requested through a verified channel. Do not post locations or document images publicly.

## Family tracing
Use the recognised tracing service identified by the relevant humanitarian agency or authority. Provide accurate details only through its secure process. Keep the case reference and follow the agency's instructions.

**Important:** This guide cannot confirm live routes, border status or availability. Follow current instructions from competent authorities and trusted responders.


## Interactive implementation

- Route: `/international-journey/humanitarian-evacuation-reunification`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/humanitarian-evacuation-reunification.js`
- Includes a searchable preparation checklist, progress indicator, official starting-point links, session-only notes and a copyable summary.
- Progress and notes stay in component state and are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- This is not an emergency dispatch or rescue service; follow current official instructions.

Run: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
