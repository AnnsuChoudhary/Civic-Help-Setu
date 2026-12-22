# Visa and residence permit expiry calendar (#3931)

Open International Services and expand the expiry calendar. Add a separate record for each visa, authorised stay, work authorisation or confirmed renewal deadline. Compare the resulting cards. Editing resets the verification tick and keeps previous versions in the history. Only the latest version schedules events. Checking a record confirms comparison with the original, so it does not suppress reminders.

## Sources and maintenance

The catalogue in `src/components/visaExpiry/calendar.js` lists authority, canonical URL, verification date and effective date availability. No commencement date is inferred from a webpage update.

- US Department of State visa validity and I-94 guidance distinguishes visa validity from authorised stay. For duration of status choose the undated option. USAGov links to USCIS work permit renewal guidance.
- UK Government eVisa guidance covers status and rights. Standard Visitor, Student and Skilled Worker extension pages apply only to their named routes.
- Unknown destinations support personal tracking without country rules. Conflicts suppress specific instructions. Unknown and conflicting dates create no events. Confirm exceptions and urgent questions directly. Indian procedures and provider policies are outside the calendar.

Version 1.0, 2026-12-22 UTC. International Services maintainers should review before release, on policy changes and every 90 days. Check links, applicability and wording, update verification dates individually, record revisions here and bump the snapshot version for incompatible changes. Missing, future or 90-day-old verification dates pause specific guidance.

Human sign-off pending. Reviewers should confirm jurisdiction boundaries, screen reader announcements, printed output and privacy on shared devices.

## Dates and privacy

UTC day arithmetic avoids daylight-saving shifts. Check destination-local cutoffs separately. Reminder and appointment offsets independently subtract 0 to 365 days from the entered date. Defaults of 30 and 14 days are editable preferences. No grace period, automatic extension, renewal window or appointment availability is calculated.

Only fixed choices, dates, offsets, checkmarks and revision times are tracked. There are no uploads, URL parameters, analytics or API requests from the calendar. The loaded page works offline. Reconnect for external links. Save explicitly snapshots the tab in sessionStorage. Resume replaces current work and rejects snapshots aged 24 hours or more. Expired copies are removed on mount, focus, connectivity changes and periodic checks while loaded. In-memory work remains until cleared or unloaded. Clear all removes records, history and the saved snapshot.

Print and text exports reveal routes and dates. Calendar exports include upcoming personal reminders with generic record numbers. Import manually into a trusted calendar. Calendar settings control delivery. No background alerts are sent. Remove previously imported reminders yourself when dates change. Clearing cannot recall exported copies.

## Verification

Run `npm test -- src/components/visaExpiry src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/visa-expiry-browser.mjs`. Set CHROME_PATH if Chrome is outside the default macOS location. The mobile test intercepts downloads and print, simulates offline operation and advances the clock for expiry checks.
