# Emergency Certificate navigator · #3917

International Services → Emergency Certificate. The user selects a known mission jurisdiction. London and Abu Dhabi guidance applies only to those offices. No postcode inference or automatic eligibility checks. UK and Singapore connections have separate border guidance. Other connections, multiple stops and disputed instructions require direct confirmation. No live appointment, visa, passport, employer or boarding checks.

## Version 1.0 · 2026-12-22

Initial source review. Dates reflect content checks. Effective dates were not established. No inferred deadlines or fees. Human consular and accessibility review pending.

- [Passport Seva](https://services1.passportindia.gov.in/psp/FaqLostDamagedPassports) covers passport loss and urgent return.
- [London](https://www.hcilondon.gov.in/page/emergency-certificate/) and [Abu Dhabi](https://www.indembassyuae.gov.in/page/emergency-certificate/) describe their own EC procedures.
- [Singapore ICA](https://www.ica.gov.sg/information-and-e-services/entry-and-departure/entering-singapore/transit-through-singapore/visa-free-transit-facility) and [UK Government](https://www.gov.uk/transit-visa/overview) cover transit. Neither link establishes EC acceptance for an itinerary.
- [Air India conditions](https://www.airindia.com/content/dam/air-india/pdfs/air-india-coc.pdf) illustrate carrier policy only. London and Air India were reviewed through indexed official material. Direct automated requests returned 403 and a timeout respectively. Recheck both manually before release.

International Services maintainers should recheck links and content before 90 days and when changes are reported. Log reviewers and changes here. Set each source verification date individually after review. The client checks age on load, focus, network changes and every minute. Overdue advice is suppressed. There is no live website monitoring. Extend types, choices, source records, mission and transit branches and isolation fixtures together. Bump snapshot version if tasks change meaning.

## Privacy and testing

Save writes categorical answers, one predefined note, dates, ticks, version and timestamp to tab session storage. No free text, uploads, case URLs, analytics events or notifications. Resume checks the 24-hour limit. Cleanup runs while mounted or on return. Session restore may preserve data. Clear removes working and stored progress. Print and download require consent and produce private copies outside app control. External links omit referrers. Avoid shared devices. Offline use needs a loaded tab. External pages need connectivity.

Run `npm test -- src/components/emergencyCertificate src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Serve with `npm run preview -- --host 127.0.0.1` on port 4173 then run `node tests/emergency-certificate-browser.mjs` with CHROME_PATH if needed. Check screen reader output and print privacy before release.
