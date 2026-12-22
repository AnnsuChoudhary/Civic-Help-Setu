# Domestic work abroad · rights and support (#3925)

Open International Services and expand “Domestic work abroad · Rights and support”. Emergency contacts are visible before any selection. Choose where the worker is physically present and the main concern. Changing either clears the working checklist. No address, destination, identity, employer or exit plan is requested.

## Sources and limits

The catalogue in `src/components/workerSafety/plan.js` lists the authority, canonical URL, verification date and effective-date availability. A web publication or review date does not establish legal commencement.

- Singapore Ministry of Manpower pages cover migrant domestic worker distress, unpaid wages and contracts. The Ministry of Home Affairs lists labour trafficking reporting options.
- GOV.UK covers police contacts and the Overseas Domestic Worker visa. Check individual status. Acas guidance is scoped to Great Britain. Unseen is an independent exploitation service. Check its current hours and confidentiality limits.
- Safer Derbyshire provides general safety planning ideas. These prompts are optional. A specialist can help assess an individual situation.
- Indian High Commissions and MEA MADAD provide consular routes. No shelter, wage recovery, immigration outcome or travel is promised. Unknown locations retain general support without local legal advice.

## Privacy and safeguards

The component sends no notifications, reports, analytics events or URL parameters. It does not write to a profile. Loaded content works offline. Reconnect for external resources. Links can leave browser history.

Hide and reset or Escape with focus inside the panel clears working selections, dates, ticks and copy permission and collapses the panel. The summary stays visible. Normal collapse retains progress. Hide cannot delete a saved snapshot, browser traces or external copies. Clear choices and saved copy removes the snapshot and working state. Avoid monitored devices.

Save explicitly writes versioned choices, dates and ticks to tab sessionStorage. Resume rejects snapshots aged 24 hours or more. Cleanup runs on mount, focus, connectivity changes and periodically. No copy permission is saved. The guide requires separate permission for print or timeline download. Ordinary page printing hides the panel. External copies reveal the situation and dates.

## Review history and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should review contacts, eligibility, wording and dates before release, on source changes and at least every 90 days. Future, missing or 90-day-old verification dates suppress specific guidance. Update each verified source individually and record changes here. Human legal, safeguarding and accessibility review remains pending.

When adding countries, extend the types and selectors, verify emergency, labour, anti-trafficking and mission sources independently, and add explicit branches and jurisdiction fixtures. Keep unsupported locations conservative. Bump the snapshot version for incompatible changes.

## Verification

Run `npm test -- src/components/workerSafety src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/worker-safety-browser.mjs` with CHROME_PATH if needed. The test intercepts print and downloads and simulates offline, expired and storage error states.
