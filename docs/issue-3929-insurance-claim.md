# Travel insurance claim workspace (#3929)

Open International Services and expand “Travel insurance · Prepare a claim or dispute”. Select the incident country, type, policy issuer and situation. Use the dated checklist and contact log together. Moving to a dispute keeps matching tasks and log entries. Changing country, incident or issuer starts a new working record. Save explicitly to replace the previous snapshot.

## Sources and scope

The catalogue in `src/components/insuranceClaim/plan.js` records canonical URLs, authorities, verification dates and effective-date availability. No commencement dates were inferred from page dates.

- The US National 911 Program and UK NHS provide emergency guidance for people physically there. GOV.UK covers UK police reporting.
- US Department of Transportation and UK Civil Aviation Authority guidance concerns applicable airline reporting. Confirm the flight falls within scope. Incident location alone cannot establish passenger rights.
- IRDAI Bima Bharosa and the Council for Insurance Ombudsmen cover Indian grievance procedures. The Indian route depends on policy issuer, independently of the incident country. Confirm eligibility and applicable deadlines directly.
- Medical, baggage, theft and disruption evidence prompts are preparation suggestions. Actual policy wording, endorsements and the insurer’s written instructions must be checked. The tool neither reads contracts nor decides coverage. Unresolved conflicts pause specific procedural advice.

## Review history and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should verify wording, jurisdiction and links before release, at policy changes and every 90 days. Update verification dates individually and record revisions here. Future, missing or 90-day-old verification dates pause specific guidance. Human sign-off remains pending for source scope, accessibility and print review.

For new countries extend the country model, selectors, safety checks and reporting branches with official local sources. Add independent insurer routing only when verified. Add unsupported, stale, conflict and cross-jurisdiction tests. Bump the snapshot version for incompatible changes.

## Privacy and limitations

No notes, uploads, identifiers, notifications, analytics calls or URL parameters are used by this component. Fixed choices, dates, tick marks and contact events are held in memory until Save writes a versioned tab sessionStorage snapshot. Resume rejects snapshots at 24 hours. Expired copies are removed during periodic, focus, connectivity and mount checks. Clear removes the current workspace and snapshot. Avoid shared devices. Timelines and printouts reveal incident categories and dates. Keep them private. Clearing cannot recall exported copies.

Loaded content works offline. External links require connectivity. No claim, communication or payment is sent.

## Checks

Run `npm test -- src/components/insuranceClaim src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/insurance-claim-browser.mjs`. Set CHROME_PATH if needed. The browser fixture intercepts print and downloads, simulates offline use and advances the clock to verify stale warnings.
