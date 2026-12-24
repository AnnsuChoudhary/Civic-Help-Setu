# Overseas marriage navigator · #3945

Open the disclosure below the directory filters on `/international-services`. Its choices are independent of the directory. India is the fixed receiving country. GB means England and Wales only. Select Other for Scotland, Northern Ireland, territories or other jurisdictions. Both local routes cover civil marriages involving an Indian citizen.

## Version 1.0 · 2026-12-21

Initial routes for local ceremonies, possible ceremonies before an Indian Marriage Officer, potential registration of a completed local marriage and administrative use in India. Human legal and accessibility sign-off remains pending.

Reviewer notes and sources

- Check [Foreign Marriage Act](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_3_20_00029_196933_1517807324405&filename=a1969-33.pdf&type=actfile) §§3–5 and 17 separately. [India Code](https://www.indiacode.nic.in/indiacode/handle/123456789/1720?view_type=browse) lists commencement. Mission contacts are starting points only. Confirm coverage and service availability directly. Canberra’s URL was checked against an MEA publication, not a live service listing.
- Compare [England and Wales](https://www.gov.uk/marriages-civil-partnerships/plan-your-ceremony) with [Australia](https://www.ag.gov.au/families-and-marriage/marriage/get-married). Do not extend the rules to other jurisdictions or religious ceremonies.
- Review [HCCH status](https://www.hcch.net/en/instruments/conventions/status-table/?cid=41), India's objections, MEA guidance and issuing-country procedures together. Authentication does not decide legal recognition. Translation, passport, state registration and bank steps are questions for the recipient. No deadlines, fees or case-specific legal conclusions are supplied.
- International services maintainers should check every URL in the source catalog in `src/components/marriage/plan.js` on changes and before 90 days. This is an editorial window. Record verification dates individually, use “Not stated” for unknown effective dates, bump the snapshot version for material changes and append notes here. Conflicts are user-reported. No live rule retrieval.

## Privacy and access

No names, uploads, telemetry events, URL parameters, transmission or automatic saving by the navigator. Save replaces one unencrypted browser snapshot under `civic.marriage.v1`. Resume validates selections and ticks. After seven days resume rejects it and the next mount or focus removes it. Delete removes the saved copy. Avoid shared devices. Printed copies and text downloads remain under user control. Loaded tabs work offline without extra requests. Cold offline launch is unsupported.

## Verification

Run `npm test -- src/components/marriage src/pages/InternationalServicesAccessPage.test.jsx`, then `npm run build`. Start `npm run preview -- --host 127.0.0.1` on port 4173 and run `node tests/marriage-browser.mjs`. Set CHROME_PATH outside macOS. Browser tests use a fixed clock and simulate expiry. Check screen reader announcements, physical print pagination and current mission instructions manually before release.
