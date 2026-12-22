# Pre-departure emigration checker (#3923)

Open International Services and expand “Overseas jobs · Check emigration clearance before departure”. Choose the country of employment, passport marking, occupation, employer type and hiring route. Changing any selection clears working dates and ticks. Completed tasks never produce a travel approval.

## Scope and source register

The catalogue in `src/components/emigration/plan.js` records issuer, canonical URL, effective-date availability and verification date. Publication and verification dates are never treated as commencement dates.

- India’s Ministry of External Affairs advisory and eMigrate portal cover agent verification and the official service entry point. The Riyadh mission explains ECR markings, eligibility for non-ECR passport reissue and the role of the Protector of Emigrants.
- The Dubai consulate and Riyadh embassy describe destination-specific recruitment and attestation routes. The historical nursing notice effective 2015-04-30 is flagged for current confirmation. Do not infer a nursing or domestic work exemption from passport status alone.
- UAE government fraud guidance and Saudi ministry Article 33 cover separate destination checks. Article 33 is shown only on the skilled company route. No employer, agent, hospital or permit is verified by this app.
- Coverage is limited to new employment in the UAE and Saudi Arabia. Other occupations, uncertain routes, employer mismatches and conflicting records prompt official confirmation. This tool does not assess return travel, immigration status or final legal eligibility.

## Review and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should verify each link, special occupation notice and current mission process before release, after a policy change and at least every 90 days. Missing, future or 90-day-old verification dates pause specific guidance. Update verified dates individually and record rule changes here. Human legal, accessibility and print review remains pending.

To add a country, extend the country and jurisdiction types and selector. Verify Indian clearance applicability, the specific mission’s instructions, local work permits and occupation exceptions independently. Add explicit branches and tests for ECR, non-ECR, special, conflict and unsupported combinations. Increment the snapshot version when checklist meanings change.

## Privacy and limitations

No uploads, identity fields, URL parameters, analytics calls or notifications are added. The loaded guide works offline. Reconnect for external links. No government service receives input from the checker.

Save writes a versioned tab sessionStorage snapshot of fixed choices, dates and ticks. Resume rejects snapshots aged 24 hours or more. Expiry cleanup runs on mount, focus, connectivity changes and periodic checks. Clear removes working progress and the saved snapshot. Permission to print or export is separate and never saved. Copies reveal employment choices and dates. Clearing cannot recall external copies. Avoid shared devices.

## Verification

Run `npm test -- src/components/emigration src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/emigration-browser.mjs`. Set CHROME_PATH for non-default Chrome locations. The fixture intercepts printing and downloads, simulates offline and storage errors, and advances the clock for stale guidance.
