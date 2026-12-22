# Visa document matrix (#3932)

Open International Services and expand “Visa document matrix”. Choose a destination, purpose and instruction status. Open the comparison to change the second route without resetting primary progress. Only the primary route prints, saves and exports. Changing its selections clears current ticks and dates.

## Scope and official records

The source catalogue in `src/components/visaMatrix/plan.js` holds issuer, canonical URL, effective-date availability and last check. A page check date is never treated as a legal commencement date.

- US Department of State pages cover B-2 tourism and short family visits, B-1 business visits, F/M study, selected petition-based temporary workers and C transit.
- UK Government pages cover Standard Visitor activities and supporting documents, Student, Skilled Worker, transit applications and identity steps.
- This is a preparation aid for Indian applicants. It does not determine visa need, settlement eligibility, subclass exceptions, Indian document formalities or provider policies. Confirm the exact subclass, local appointment and individual checklist directly. Insurance and notarisation remain questions where these sources do not establish a rule.
- A reported conflict, unclear route, unsupported selection or expired source pauses specific advice. No automated live regulator search occurs.

## Review history

Version 1.0, 2026-12-22 UTC. International Services maintainers own review before release, when policy changes and every 90 days. Check each URL and route against the current issuing authority, confirm effective dates where established, update verification dates individually and record changes here. Increment the snapshot version when changing task semantics. Future, missing or 90-day-old verification dates trigger warnings.

Human review pending. Check subclass boundaries, translation wording, appointment exceptions, screen reader table navigation and printed output.

## Privacy and limitations

Selections are fixed choices. No identity fields, uploads, URL parameters, analytics or network calls are introduced. Official links open only on user action. The loaded page works offline. Reconnect to verify sources.

Save writes choices, ticks, target dates, time and version to this tab’s sessionStorage. Resume rejects snapshots at 24 hours. Cleanup runs on mount, focus and connectivity changes. Clear removes the snapshot. Avoid shared devices. Prints and timelines disclose the chosen route. Calendar exports use numbered unfinished tasks with personal dates and a one-day alarm. Import manually. Calendar delivery depends on settings. Clearing cannot recall exported files.

## Verification

Run `npm test -- src/components/visaMatrix src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/visa-matrix-browser.mjs`. Set CHROME_PATH if Chrome is outside the default macOS location. The mobile test intercepts downloads and print and advances the clock for freshness checks.
