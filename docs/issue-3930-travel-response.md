# Travel response guide (#3930)

Open International Services and expand “Denied boarding, refused entry or removal abroad”. Immediate safety and trusted-person communication are visible before selection. Current location determines emergency and mission links. A separate connecting country determines transit guidance only.

## Scope and sources

The catalogue in `src/components/travelResponse/plan.js` holds canonical URLs, issuers, verification dates and effective-date availability. No legal commencement date is inferred from a web publication date.

- US coverage uses the National 911 Program, Department of State admission and transit guidance, USAGov detention resources and the Department of Justice immigration court provider list.
- UK coverage uses GOV.UK emergency, border, transit, removal notice, removal centre and immigration adviser guidance.
- The Indian mission links and MEA MADAD portal support consular enquiries. London’s emergency page is for emergencies only. Check local consular jurisdiction. Air India is a carrier contact example only.
- General safety, family check-in and evidence prompts are suggestions. No universal detention rights, appeal windows, carrier compensation, legal representation or outcomes are assumed. Unsupported locations retain general steps. Conflicting accounts require clarification from the issuers.

## Maintenance and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should verify links, scope, publication history and wording before release, on policy changes and at least every 90 days. Future, missing or 90-day-old verification dates pause relevant advice. Update verification dates individually and record changes here. Human review remains pending for local legal wording, contact scope, screen reader navigation and print layout.

To extend coverage, add the country type and label, verify emergency, mission, admission, removal, transit and legal resources independently, and implement explicit branches in safety and plan. Keep unknown routes conservative. Add cross-country fixtures, check stale and conflict behaviour and increment the snapshot version when task meanings change.

## Privacy and limitations

No case narrative, name, document upload, URL parameter, analytics call or notification is used. The loaded guide works offline. Reconnect to open official sources. External actions are manual.

Save writes fixed choices, dates, ticks, version and time to this tab’s sessionStorage. Resume rejects snapshots aged 24 hours or more. Expiry cleanup runs on load, focus, connectivity changes and periodic checks. Clear removes the snapshot and current choices. Avoid shared devices. Prints and text downloads reveal the selected situation. Keep them private. Clearing cannot recall exported files.

## Checks

Run `npm test -- src/components/travelResponse src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/travel-response-browser.mjs`. Set CHROME_PATH for non-default Chrome locations. The browser fixture intercepts downloads and printing, simulates offline operation and advances the review clock.
