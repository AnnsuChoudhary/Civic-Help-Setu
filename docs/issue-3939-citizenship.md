# Indian citizenship and foreign naturalisation · #3939

Open the citizenship disclosure on /international-services. The selections are independent of the surrounding directory. London and San Francisco are the reviewed Indian missions. Use Other if the naturalisation country and mission do not match. The guide does not decide nationality or submit anything.

## Version 1.0 · 2026-12-21

Planning, voluntary acquisition, Section 8 declaration, post-certificate and exceptional cases. Independent human nationality-law and accessibility review is pending.

Reviewer notes

- Read [Citizenship Act §§8–9](https://www.indiancitizenshiponline.nic.in/Documents/UserGuide/Citizenship_Act_1955_16042019.pdf) with current amendments. Keep the consequences for minor children under Section 8 separate from Section 9. Prioritise specialist advice on minors, statelessness, disputed acquisition and travel.
- The [MHA FAQ](https://www.indiancitizenshiponline.nic.in/Renounce/Documents/Notice/ic_faq_05072024.pdf) distinguishes the hard-copy submission period from estimated processing after the office uploads the signed copy. Do not apply either to passport surrender.
- [London](https://www.hcilondon.gov.in/page/surrender-passport/) distinguishes surrender from a parallel Section 8 application. [San Francisco](https://www.cgisf.gov.in/page/faqs-on-renunciation-of-indian-citizenship/) uses combined certificate terminology. Its estimate excludes mailing. Do not infer travel permission from a certificate window or calculate liability. Provider logistics are separate from Indian and destination-country law.
- International services maintainers should check each official URL in src/components/citizenshipGuide/plan.js before 90 days or on changes. Verify amendments, mission coverage and terminology. Record effective dates separately from publication and review dates. Update fixtures and bump the snapshot version for material changes. Append reviewer notes here. The review interval is editorial. Conflicts are user-reported. No live rule retrieval occurs.

## Privacy and limitations

Fixed choices only. No passport numbers, dates of birth, scans, passwords, free text, planner analytics, URL parameters or automatic submissions. Save replaces an unencrypted sessionStorage snapshot under civic.citizenship.v1 with categories and progress. Resume in the same tab rejects snapshots after 24 hours. Mount or focus removes expired data. Clear removes selections and the saved snapshot. Browsers can restore sessions. Avoid shared devices. Downloads and printouts include selections and remain under user control. Loaded tabs work offline. Cold offline launch is unsupported.

## Checks

Run npm test -- src/components/citizenshipGuide src/pages/InternationalServicesAccessPage.test.jsx and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/citizenship-browser.mjs. Set CHROME_PATH outside macOS. The mobile test pins time, simulates expiry and captures the export before disk write. Check screen reader output, printed pagination and current instructions manually before release.
