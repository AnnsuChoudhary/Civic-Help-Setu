# Arrest and consular visits (#3927)

Open International Services and expand “Arrest or detention abroad”. Choose the place of detention and situation. Immediate safety prompts appear before the routine checklist. Record dates are optional. Changing selections resets the working chronology. Save explicitly to update the snapshot.

## Source scope

The catalogue in `src/components/detentionGuide/plan.js` records issuers, canonical links, verification dates and effective-date availability. The Vienna Convention date is its international entry into force. No local commencement date is inferred from a website update.

- England and Wales use the Home Office police notice and GOV.UK criminal charge overview. Free police station advice is scoped to this route.
- New South Wales uses the NSW Police safe custody brochure and Legal Aid NSW police and court guidance. Check lawyer availability and fees directly.
- Article 36 of the Vienna Convention covers consular notification and visits. Check applicability and local procedures with counsel. The London High Commission and Australian government consulate directory provide contacts. MADAD is a separate Indian grievance channel.
- No other regions are mapped. Immigration detention, minors, exceptional powers, conflicts and unclear locations receive general preparation prompts without ordinary police rules. A mission cannot override local law or secure release.

## Review history and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should review each source before release, when policy changes and at least every 90 days. Missing, future or 90-day-old verification dates pause specific guidance. Verify scope and wording before updating individual dates. Record revisions here and bump the snapshot version for incompatible task changes.

To add a region, extend the country and jurisdiction types and choices. Verify local custody, medical, interpretation, family contact, court and mission sources independently. Add explicit branches to safety and plan and tests for scope, stale sources and conflicts. Human review of legal wording, assistive technology and printed output is pending.

## Privacy and limitations

Only fixed choices, ticks and optional dates are used. No uploads, names, case narrative, notifications, analytics calls or URL parameters are introduced. Loaded content works offline. Reconnect for external links. The app does not send a request.

Save explicitly writes a versioned tab sessionStorage snapshot. Resume rejects snapshots aged 24 hours or more. Cleanup runs on mount, focus, connectivity changes and periodic checks. Clear removes the working plan and snapshot. Avoid shared devices. The guide requests separate permission for print and timeline export. Permission is never saved. Copies reveal the detention context and dates. Clearing cannot recall downloads, prints or browser-level copies.

## Verification

Run `npm test -- src/components/detentionGuide src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/detention-guide-browser.mjs`. Set CHROME_PATH if Chrome is outside its default macOS location. The mobile fixture uses keyboard selection, intercepts downloads and print, advances the clock and simulates offline, damaged and blocked storage.
