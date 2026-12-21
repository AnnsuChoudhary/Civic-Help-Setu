# NRI property evidence planner · #3941

Open the property planner below the guidance panel on /international-services. Its choices are independent of the directory. Property location controls registry, mutation and police resources. Current location controls overseas attestation contacts. Status is self-reported and does not establish tax residence, ownership or eligibility.

## Version 1.0 · 2026-12-21

Initial coverage includes Kerala and Pune in Maharashtra, with London, Dubai and India as current locations. Independent human legal and accessibility review is pending.

Reviewer notes

- Compare the [Kerala registration directory](https://registration.kerala.gov.in/en/contact/), [Ente Bhoomi](https://entebhoomi.kerala.gov.in/citizen-guide/faq.html) and [THUNA](https://www.citizen.keralapolice.gov.in/) with [Pune registration offices](https://igrmaharashtra.gov.in/pdf/documents/OfficesAddress/PUne.pdf), [Mahabhumi](https://mahabhumi.gov.in/Mahabhumilink/MainDashboard/MainDashboard) and [Maharashtra Police](https://citizen.mahapolice.gov.in/Citizen/mh/contactUs.aspx). Verify local coverage and certified copy procedures. Never treat an entry or complaint as a finding of ownership.
- [Specific Relief Act](https://www.indiacode.nic.in/bitstream/123456789/1583/7/A1963-47.pdf) remedies are topics for counsel. No limitation calculation, tenancy determination or allegation of criminal conduct is made. [MEA guidance](https://portal2.madad.gov.in/AppConsular/images/Redressal_Grivences.pdf) separates consular help from resolution in India.
- International services maintainers should check every URL in src/components/propertyPlanner/plan.js on changes and before 90 days. Review current state coverage, mission procedures and amendments. Update verification dates individually. Keep unknown effective dates explicit, bump snapshot version for material changes and append notes here. Review age is editorial. Users flag conflicts themselves. No live lookup occurs.

## Privacy and limitations

One entry per category per UTC calendar date, up to 100 entries. Keep original evidence separately. Changing selections resets ticks but preserves the timeline. Clear before switching cases. No names, addresses, uploads, free text, automatic submissions, planner telemetry or URL parameters. Save explicitly replaces an unencrypted sessionStorage snapshot under civic.property.v1. Resume in the same tab rejects entries after 24 hours. Mount or focus clears expired snapshots. Clear removes the current plan and saved copy. Browser restoration can preserve tab storage. Keep exports, printouts and browsing history private. A loaded tab works offline. Cold offline launch is unsupported.

## Verification

Run npm test -- src/components/propertyPlanner src/pages/InternationalServicesAccessPage.test.jsx and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/property-planner-browser.mjs. Set CHROME_PATH outside macOS. The mobile journey pins the clock and inspects the export before disk write. Check official destinations, screen reader announcements and print pagination manually before release.
