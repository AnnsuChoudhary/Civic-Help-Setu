# Employment contract comparison (#3922)

Open International Services and expand “Compare overseas job offers and contract risks”. Choose the workplace and role separately for A and B. Use the same jurisdiction to compare drafts. Each clause has two example descriptions, a missing option and a conflict option. Matching labels do not prove identical wording or economic value. Compare actual amounts, currency and dates privately.

Changing a workplace or role clears the affected offer’s answers and all joint ticks and dates. Clause edits reset only the edited row. A review tick records work done, never a validity finding.

## Source scope

The register in `src/components/contractCheck/plan.js` contains official URLs, issuers, verification dates and effective-date availability. Publication dates are never assumed to be commencement dates.

- India’s Ministry of External Affairs advisory concerns verification of recruitment agents.
- Singapore’s Ministry of Manpower addresses Employment Act coverage, key employment terms, separate migrant domestic worker arrangements and passport custody. The April 2016 threshold concerns contracts covered by the written terms rule. TADM provides dispute guidance.
- GOV.UK covers written employment particulars and the Overseas Domestic Worker visa. The comparison limits the UK route to Great Britain. Acas provides employment advice.
- Unknown status, unsupported countries and conflicting workplaces receive general questions without local rules. The ten comparisons are review prompts. The tool does not parse contracts, calculate net pay, assess enforceability or certify either offer.

## Review and extension

Version 1.0, 2026-12-22 UTC. International Services maintainers should review links, employment categories and scope before release, after changes and every 90 days. Future, missing or 90-day-old verification dates suppress affected wording. Check and date each source separately. Record revisions here. Independent legal and accessibility review remains pending.

Add country and jurisdiction types, choices and explicit employee and domestic branches together. Test each direction against existing jurisdictions and include unknown and conflict cases. Bump the stored version whenever clause order, options or meaning changes.

## Privacy and verification

No uploads, amounts, employer identifiers, analytics calls, URL parameters or notifications are introduced. The loaded comparison works offline. Reconnect for external sources. Save explicitly stores fixed selections, dates and ticks in tab sessionStorage. Resume rejects snapshots at 24 hours. Cleanup runs periodically and on mount, focus or connectivity changes. Clear removes the working comparison and snapshot. Print and export require separate permission, which is never saved. Copies reveal the selected terms and locations. Clearing cannot recall them.

Run `npm test -- src/components/contractCheck src/components/visaRefusal src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Start `node_modules/.bin/vite preview --host 127.0.0.1 --strictPort` on port 4173 and run `node tests/contract-check-browser.mjs`. Set CHROME_PATH if needed. The browser test intercepts downloads and printing, checks narrow and wide layouts, and simulates offline, stale and storage failure states.
