# Power of attorney for India · #3942

Open the power of attorney disclosure on /international-services. Its inputs are independent of the directory filters. London and Dubai are the signing locations. Kerala and Pune in Maharashtra are the receiving areas. Select Other outside these areas. Status is self-reported for routing only. The guide does not determine tax residence, transaction eligibility or the validity of an instrument.

## Version 1.0 · 2026-12-21

Initial property, administrative and revocation checklists. Independent legal and accessibility review is pending.

Reviewer notes

- [Registration Act](https://www.indiacode.nic.in/bitstream/123456789/5753/1/indian_registration_act_1908_searchable.pdf#page=13) §§32–33 concerns presentation for registration. Distinguish the agent's role from execution of the underlying transaction. Review [Contract Act](https://www.indiacode.nic.in/bitstream/123456789/2187/2/A187209.pdf#page=45) §§201–208 before advising on revocation, especially interests and prior acts.
- London publishes separate in-person and postal instructions. Confirm current availability for the precise document before use. [UK legalisation](https://www.gov.uk/get-document-legalised) and [Dubai attestation](https://www.cgidubai.gov.in/page/attestation-services/) are distinct paths. No provider or mission channel is assumed mandatory.
- The Kerala judgment illustrates a relationship exception. Confirm current amendments with the [Sub-Registrar](https://registration.kerala.gov.in/en/contact/). Do not reuse historic duty rates. [Maharashtra Stamp Act](https://www.indiacode.nic.in/bitstream/123456789/22026/1/the_maharashtra_stamp_act%2C_1958.pdf) §18 concerns chargeable instruments executed only outside Maharashtra. State receipt, adjudication and registration must be assessed separately.
- International services maintainers should review each authority in src/components/poaGuide/plan.js on notice of changes and before 90 days. Check amendments, update verification dates individually, preserve unknown effective dates, bump the snapshot version for material changes and append notes here. The review window is editorial. Conflicts are self-reported. No live lookup occurs.

## Privacy and access

Fixed choices only. No names, credentials, uploads, navigator telemetry, URL parameters, automatic sharing or submissions. Save replaces an unencrypted localStorage snapshot under civic.poa.v1. Resume rejects snapshots after seven days. Mount or focus removes expired entries. Delete removes the snapshot. Avoid shared devices. Downloads and printouts contain selections and remain under user control. A loaded tab works offline. Cold offline launch is unsupported.

## Checks

Run npm test -- src/components/poaGuide src/pages/InternationalServicesAccessPage.test.jsx and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/poa-browser.mjs. Set CHROME_PATH outside macOS. The mobile test pins time and simulates expiry. Manually review screen reader announcements, print pagination and current authority instructions before release.
