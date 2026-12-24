# Seafarer employment and welfare (#3924)

Open International Services and expand “Seafarer employment and maritime welfare abroad”. Select the current port, vessel registration and main concern. The flag can differ from the port. Choose At sea when appropriate. Unsupported or contradictory information pauses the affected jurisdiction only. Changing selections resets working progress.

## Sources and scope

The catalogue in `src/components/seafarer/plan.js` contains authorities, canonical URLs, verification dates and effective-date availability. The 2017 date concerns the MLC abandonment financial security amendments. No webpage publication date is treated as a legal commencement date.

- UK Maritime and Coastguard Agency and Australian Maritime Safety Authority guidance inform port and registration routes. Confirm vessel coverage, implementation and the applicable complaint procedure directly. The Australian emergency reference is general safety guidance. Follow vessel-specific instructions.
- India’s e-Navik and Continuous Discharge Certificate pages cover Indian grievances and documentation. Indian nationality alone does not establish flag jurisdiction.
- IMO explains abandonment and financial security. ITF offers union support for wage concerns. ISWAN provides independent welfare support to crew and families. No remedy, payment, transport or eligibility is assured.

## Review history and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should verify each link, scope, safety wording and authority before release, after policy changes and at least every 90 days. Missing, future or 90-day-old checks suppress specific advice. Update verification dates individually and log changes here. Human maritime, safety and accessibility review remains pending.

To add a country, extend the types and choices and verify port and flag procedures separately. Include reversed port and flag combinations, unknown registration, at-sea, conflict and stale cases. Bump the snapshot version when task semantics change.

## Privacy and limitations

No names, vessel identifiers, scans, account details, notes or medical records are entered. The navigator adds no URL parameters, analytics calls or notifications. Loaded content works offline. External sources require connectivity. Links and exports are user initiated.

Save stores a versioned snapshot of selections, ticks and dates in tab sessionStorage. Resume rejects snapshots aged 24 hours or more. Expiry cleanup runs on mount, focus, connectivity changes and periodic checks. Clear removes the working plan and saved snapshot. Copy consent is separate and never saved. Timelines and prints disclose the selected route and dates. Clearing cannot recall external copies. Avoid shared devices.

## Verification

Run `npm test -- src/components/seafarer src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/seafarer-browser.mjs`. Set CHROME_PATH if needed. The fixture intercepts print and downloads, simulates offline and storage errors and advances the clock for freshness checks.
