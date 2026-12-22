# Safe referrals for missing people and suspected trafficking (#3926)

Open International Services and expand “Missing person or suspected trafficking abroad”. Emergency numbers are labelled by the caller’s physical location. The selected country is the missing person’s last confirmed country. Unknown and contradictory accounts retain cross-border reporting guidance without inferring a destination.

## Sources and scope

The catalogue in `src/components/safeReferral/plan.js` records the authority, canonical link, verification date and effective-date availability. No commencement date is inferred from publication dates.

- India’s Ministry of Home Affairs, GOV.UK and Australia’s Triple Zero service cover emergency contacts. INTERPOL explains how to report international concerns through local police.
- UK reporting draws on GOV.UK and Police.uk. The independent Unseen helpline controls its own hours and disclosure safeguards. Suffolk County Council supplies general anti-confrontation advice.
- Australia’s National Missing Persons Coordination Centre and Attorney-General’s Department cover missing persons and modern slavery reporting respectively.
- Indian government follow-up uses MADAD and mission directories. The guide cannot file a report, establish jurisdiction, authorise disclosure or promise a search outcome.

## Review and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should check numbers, availability, safeguarding language, scope and links before release, after changes and at least every 90 days. Future, missing or 90-day-old verification dates suppress specific guidance. Recheck each source individually and update this history. Human safeguarding, legal and accessibility review remains pending.

To extend coverage, add jurisdiction types and choices, verify emergency and service contacts independently and add explicit country branches for missing adults, children and trafficking. Keep caller location separate. Test conflicts, stale dates and unsupported cases. Increment the saved format version for incompatible changes.

## Privacy and tests

Only fixed choices, ticks and optional dates are used. The guide adds no analytics, URL parameters, uploads, messages or notifications. Loaded content works offline. Reconnect for external sources. Links can leave browser history.

Save stores a versioned tab sessionStorage copy for up to 24 hours. Resume rejects expired snapshots. Cleanup runs on mount, focus, connectivity changes and periodic checks. Clear removes the current plan and snapshot. Changes require another save. Permission for the guide’s print and export buttons is separate and never saved. Copies disclose the selected situation and dates. Clearing cannot recall them. Avoid monitored or shared devices.

Run `npm test -- src/components/safeReferral src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/safe-referral-browser.mjs`. Set CHROME_PATH if necessary. The test intercepts print and download actions and simulates offline, stale and storage failure states.
