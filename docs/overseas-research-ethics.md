# Overseas Research Ethics and Human-Participant Compliance

A planning checklist for research involving people across national or institutional borders.

> Related issue: #4068

## Determine applicable oversight
Identify where participants are located, the sponsoring institution, host institution and local partners. Ask each research ethics office which approvals, registrations and local permissions apply. One country's approval may not satisfy another jurisdiction.

## Protocol preparation
- Describe purpose, methods, recruitment and participant population.
- Assess risks, benefits, burdens and safeguards.
- Explain consent, withdrawal, compensation and participant support.
- Plan privacy, data minimisation, retention, access and secure transfer.
- Address translation, accessibility and culturally appropriate recruitment.
- Document safeguards for vulnerable participants.

## Before recruitment
Obtain written ethics determinations and required local permissions. Use approved participant materials and consent versions. Train the team and document access to identifiable data.

## During and after the study
Report adverse events, deviations and amendments through required channels. Store records for the approved retention period and follow approved cross-border transfer procedures.

**Important:** This checklist is not legal advice or ethics approval. Relevant committees and authorities determine requirements for each study.


## Interactive implementation

- Route: `/international-journey/overseas-research-ethics`
- React workspace: `src/pages/InternationalJourneyWorkspace.jsx`
- Guide configuration: `src/data/international-journey-guides/overseas-research-ethics.js`
- Includes a searchable preparation checklist, progress indicator, official starting-point links, session-only notes and a copyable summary.
- Progress and notes stay in component state and are not uploaded or persisted. Do not enter sensitive identity, health or financial data.
- Verify current jurisdiction-specific requirements with the issuing authority; links are starting points, not endorsements.

Run: `npx vitest run src/pages/InternationalJourneyWorkspace.test.jsx`.
