# Foreign civil certificates for India (#3946)

Open the foreign certificates disclosure on `/international-services`. It has separate inputs from the service directory. Select the jurisdiction of the issuing public registry, not citizenship or residence. The destination is always India. UK excludes dependencies and territories. Diplomatic, private and non-registry records are outside scope.

## Version 1.0 · 2026-12-21

Initial UK and Germany routes for birth, marriage and death. Reviewer notes follow. Independent human legal and accessibility review is pending.

- Check [Convention articles 1–5 and 12](https://www.hcch.net/en/instruments/conventions/full-text/?cid=41), [effective dates](https://www.hcch.net/en/instruments/conventions/status-table/?cid=41) and [India objections and withdrawals](https://www.hcch.net/en/instruments/conventions/status-table/notifications/?csid=929&disp=type) together. Germany’s objection qualifies the broad [MEA summary](https://www.mea.gov.in/apostille-menu.htm). Do not extrapolate from membership.
- [UK Legalisation Office](https://www.gov.uk/get-document-legalised) lists public registry certificates and excludes these certificates from e-Apostilles.
- [German Federal Foreign Office](https://www.auswaertiges-amt.de/de/service/konsularinfo/internationaler-urkundenverkehr) describes legalisation and preliminary authentication. Confirm the local chain with the competent mission. No specific German office, Indian state filing rule, translation standard, provider policy or deadline is assumed.
- Operational pages without an established effective date display “Not stated”. Verification dates record the source check, not legal commencement. MEA and German guidance were checked through indexed official excerpts. Reopen both during human review.

International services maintainers should review each source on changes and within 90 days, check objections and territorial scope, update the catalog in `src/components/apostille/plan.js`, bump the snapshot version for material changes, append review notes here and update fixtures. The 90-day threshold is editorial. Stale, missing or future verification dates suppress recommendations. Users report conflicts themselves. No live lookup or filing occurs.

## Storage and access

The text-only planner works after connection loss in a loaded tab. Cold offline launches are unsupported. Save explicitly replaces one localStorage snapshot (`civic.apostille.v1`). Resume is manual. Expired snapshots are rejected after seven days and cleared on page mount or focus. Delete removes the saved copy. Browser storage is unencrypted. Clear downloaded or printed copies separately. No identity fields, uploads, planner analytics, URL query changes or server sync. External links open only on activation without referrer.

## Checks

Run `npm test -- src/components/apostille src/pages/InternationalServicesAccessPage.test.jsx`. Build with `npm run build`, start `npm run preview -- --host 127.0.0.1` on port 4173, then run `node tests/apostille-browser.mjs` with Chrome (set CHROME_PATH outside macOS). The mobile journey pins the review date. Before release, manually verify keyboard and screen reader announcements, print pagination and official links.
