# Cross-border family support · #3943

Open Family support across borders on /international-services. India is the fixed counterpart. England and Wales and New South Wales are the two reviewed areas. Use Other for any other area. The surrounding directory filters are independent. Emergency numbers refer to the caller's location.

## Version 1.0 · 2026-12-21

Five resource routes, including separate child support and spousal advice prompts. Reviewer notes follow. Independent family-law, safeguarding and accessibility review remains pending.

- Keep [Indian emergency services](https://112.gov.in/), [UK domestic abuse help](https://www.gov.uk/guidance/domestic-abuse-how-to-get-help) and [Australian Triple Zero](https://www.triplezero.gov.au/) visible before selection and during uncertainty. Never require a user to save, contact another party or gather evidence to get safety help.
- [India Code](https://www.indiacode.nic.in/handle/123456789/1844) and [NALSA](https://nalsa.gov.in/legal-aid/) are separate court and assistance starting points. No determination of jurisdiction, entitlement, recognition or enforcement is made. [GOV.UK](https://www.gov.uk/legal-aid) and [Legal Aid NSW](https://www.legalaid.nsw.gov.au/my-problem-is-about/my-family-or-relationship) cover local support.
- Recheck the [HCCH 1980 status table](https://www.hcch.net/en/instruments/conventions/status-table/?cid=24), including territorial scope, dates and acceptances. India was absent from the table reviewed. Do not extend this finding to other treaties or decide return or custody from it.
- International services maintainers should review every authority and URL in src/components/familySupport/plan.js before 90 days or whenever guidance changes. Update verification dates individually, record unknown effective dates explicitly, bump the snapshot version on material changes and append review notes here. The review window is editorial. Conflicts are self-reported. There is no live legal lookup.

## Privacy and access

The navigator accepts fixed choices only. No names, narratives, uploads, analytics events, URL parameters or automatic submissions. Save explicitly replaces one unencrypted sessionStorage entry (civic.resources.v1) containing categories and progress. Resume in the same tab rejects snapshots after 24 hours. Opening the page or refocusing clears expired entries. Clear removes selections and the snapshot. Browser session restoration can preserve tab data. Avoid monitored devices. Downloads, printouts and external browsing history remain outside the app's control. The loaded text works after connection loss. Cold offline startup is unsupported.

## Checks

Run npm test -- src/components/familySupport src/pages/InternationalServicesAccessPage.test.jsx and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/family-support-browser.mjs with Chrome (set CHROME_PATH outside macOS). The test pins time, simulates expiry and intercepts the export before disk write. Manually check screen reader announcements, downloaded files, print pagination and current authority links before release.
