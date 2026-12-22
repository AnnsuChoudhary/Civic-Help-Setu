# Hospital care and medical return planner (#3928)

Open International Services and expand “Hospital care abroad and medical return to India”. Select the patient’s location, care setting and permission status. Scheduled flights start with an unconfirmed carrier. The checklist supports hospital liaison, discharge, commercial flight preparation and specialist transfer. A change of location resets progress. Matching tasks carry over between complete plans.

## Scope and sources

The catalogue in `src/components/medicalReturn/plan.js` stores the issuing body, canonical URL, verification date and effective-date availability. No effective date is inferred from a website update.

- The US National 911 Program and NHS supply location-specific emergency guidance. Emergency instructions are for someone physically in that jurisdiction.
- HHS guidance concerns providers covered by HIPAA. NHS discharge guidance is scoped to England. Family membership alone is never used to establish permission. Unclear or conflicting instructions pause records and travel tasks.
- The Indian mission links and MEA MADAD portal are for consular enquiries. No transport or payment is guaranteed.
- UK Civil Aviation Authority guidance covers airline clearance and carers. Air India MEDIF prompts appear only for that operating carrier. Verify all legs with their operators.
- Other tasks are planning questions for the hospital, insurer and receiving team. A checklist cannot establish capacity, clinical stability, fitness to fly, insurance cover or carrier acceptance.

## Review and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should check sources before release, on policy changes and every 90 days. Future, missing or 90-day-old verification dates pause specific guidance. Verify each source individually, update its date and record changes here. Human sign-off remains pending for medical wording, consent boundaries, screen reader navigation and printed output.

For new countries extend the country and jurisdiction types, selectors, safety and hospital branches and mission references together. Verify carrier rules independently. Include cross-country, conflict and expiry fixtures. Increment the snapshot version when checklist meanings change.

## Privacy and limitations

Only fixed choices, ticks and optional dates are used. No patient uploads, names, clinical free text, notifications, URL parameters or analytics calls are introduced. Loaded content works offline. External links require connectivity and user action.

Save writes a versioned tab sessionStorage snapshot. Resume rejects copies aged 24 hours or more. Expired copies are cleared at mount, focus, connectivity changes and periodic checks. Clear removes the working plan and saved snapshot. Avoid shared devices. Printouts and timeline downloads disclose the selected situation and dates. Share only with permission. Clearing cannot recall external copies.

## Verification

Run `npm test -- src/components/medicalReturn src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/medical-return-browser.mjs`. Set CHROME_PATH if Chrome is outside the default macOS location. The fixture intercepts print and downloads, simulates offline use and advances the clock to test freshness.
