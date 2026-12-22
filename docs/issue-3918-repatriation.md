# Death abroad and return to India · #3918

Open International Services → Death abroad. Select where the death occurred, the family preference and the local release status. Callers may be in another country. Unknown or conflicting locations withhold local rules. Release pending or disputed pauses funeral and transport tasks. Covers bodies transported by air. Ashes, other transport modes, costs and compensation need separate confirmation.

## Version 1.0 · 2026-12-22

Initial service directory. Reviewer notes — the MEA reply is historical context for questions about consent. Section 20 covers qualifying registrations only. No universal second registration, deadlines or cost coverage inferred. Air India is a carrier example. Effective dates are unresolved where indicated. Independent accessibility and subject-matter review pending.

- Singapore — [SCDF](https://www.scdf.gov.sg/home/about-scdf/emergency-medical-services), [ICA](https://www.ica.gov.sg/information-and-e-services/birth-and-death/death/death-certificate), [NEA](https://www.nea.gov.sg/our-services/after-death/post-death-matters/arranging-a-funeral).
- England — [NHS](https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/), GOV.UK [registration](https://www.gov.uk/after-a-death) and [funerals](https://www.gov.uk/after-a-death/arrange-the-funeral).
- India — [MADAD](https://www.madad.gov.in/madad/), [MEA reply to Parliament](https://sansad.in/getFile/loksabhaquestions/annex/177/AS99.pdf?source=pqals), [India Code](https://www.indiacode.nic.in/bitstream/123456789/1682/3/a1969-18.pdf), [eCARe](https://ecare.mohfw.gov.in/Home/about_us).
- Private transport — [Air India Cargo](https://cargo.airindia.com/content/cargo/in/en/personal-cargo/human-remains.html).

International Services maintainers should recheck sources before 90 days and after reported changes. Log reviewer, edits and dates here. Update individual verification dates in plan.js after review. Age checks run on load, focus, connectivity changes and every minute. They cannot detect live website changes. Stale instructions are hidden and links remain accessible. Extend the country types, fields, emergency references, safety text and both local branches together. Add scope and conflict fixtures. Bump snapshot version when task meaning changes.

## Privacy and verification

Only Save stores choices, ticks, optional dates, timestamp and version in tab session storage. Resume rejects snapshots after 24 hours. Cleanup runs when mounted or on return. Browser session restore may retain data. Clear removes working choices and saved progress. No names, uploads, case URLs, analytics, notifications or automatic external actions. Links suppress referrers. Consented downloads and prints remain outside app control. Avoid shared devices. The loaded tab works offline. External services need connectivity.

Run `npm test -- src/components/repatriation src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Serve with `npm run preview -- --host 127.0.0.1` on port 4173 then run `node tests/repatriation-browser.mjs` with CHROME_PATH if needed. Check screen reader output and print privacy before release.
