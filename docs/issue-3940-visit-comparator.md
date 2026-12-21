# India visit service comparator · #3940

Open India visit on /international-services below the directory guidance. Its choices are independent of the directory. Select one service to see all four statuses with your selection highlighted. The seven service areas are examples, not a complete entitlement catalogue. Residence is self-reported. The planner does not establish nationality, tax residence, FEMA residence or entitlement.

## Version 1.0 · 2026-12-21

Initial coverage includes London, Dubai, India, Kerala and Maharashtra. Independent legal and accessibility review remains pending.

Reviewer notes

- Check the [OCI notification](https://www.mea.gov.in/images/pdf/gazettenotificationonrightsofocicardholdersmarch042021.pdf), mission guidance and current amendments together. An OCI card is distinct from citizenship. Treat [JEE Advanced 2026](https://jeeadv.ac.in/documents/IBEnglish_2026.pdf#page=16) as a dated example only. Verify the current admission cycle and court decisions.
- Review [RBI property guidance](https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=52995) separately from account rules. Do not extend a banking definition to PM-KISAN, [overseas voting](https://www.eci.gov.in/Overseas-voters/) or [Aadhaar](https://www.uidai.gov.in/images/LR_Aadhaar_Handbook_2026.pdf#page=7).
- Kerala nativity and Maharashtra domicile references are conditional document checks. They do not impose state certificate requirements for the seven domains. Banks, carriers and institutions decide their own supporting document policies within applicable law.
- International services maintainers should revisit each official link in src/components/visitComparator/plan.js before 90 days and on changes. Update verification dates individually, preserve unknown effective dates, bump snapshot version for material changes and append reviewer notes. Ninety days is an editorial interval. No live lookup occurs. Users flag conflicts. Uncertain cases retain general comparisons and suppress personalised steps. Expired sources also hide comparisons.

## Privacy and access

Fixed choices only. No names, identifiers, scans, analytics events, planner URL parameters or automatic submissions. Save explicitly replaces an unencrypted sessionStorage snapshot under civic.visit.v1 containing categories and progress. Resume in the same tab rejects snapshots after 24 hours. Mount or focus removes expired data. Clear removes selections and the saved snapshot. Browsers may restore tab storage. Avoid shared devices. Printouts and text exports remain under user control. Loaded tabs work offline. Cold offline launch is unsupported.

## Checks

Run npm test -- src/components/visitComparator src/pages/InternationalServicesAccessPage.test.jsx and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/visit-comparator-browser.mjs. Set CHROME_PATH outside macOS. The mobile journey pins time, simulates expiry and inspects export content before disk write. Check screen readers, physical print pagination and current official instructions manually before release.
