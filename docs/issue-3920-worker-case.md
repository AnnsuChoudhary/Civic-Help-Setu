# Worker case builder · #3920

International Services → Working abroad. Choose the physical work location first for urgent help. Only Singapore and the UK Metropolitan Police area of London have local routes. Unknown and disputed locations retain Indian consular support without inferring local rules. Pay comparisons use categories. There is no wage calculation, legal determination, automatic reporting or contact.

## Source review

Version 1.0 · 2026-12-22 · Initial service directory and evidence prompts. Reviewer note — the links describe services. Commencement dates are unconfirmed. Confirm coverage for the worker and location before relying on a route. Human safeguarding, accessibility and legal review remain pending.

- India — [MEA MADAD](https://www.madad.gov.in/) for consular grievances.
- Singapore — [police](https://www.police.gov.sg/contact-us), [emergency SMS](https://www.police.gov.sg/SMS-70999), ministry [salary](https://www.mom.gov.sg/employment-practices/salary/paying-salary), [employment enquiries](https://www.mom.gov.sg/contact-us) and [safety or trafficking reports](https://www.mom.gov.sg/eservices/services/report-an-infringement).
- London — [Met Police](https://www.met.police.uk/advice/advice-and-information/ms/report-modern-slavery-and-human-trafficking/), [Acas referral](https://www.gov.uk/pay-and-work-rights) and [HSE](https://www.hse.gov.uk/contact/tell-us-about-a-health-and-safety-issue.htm).

International Services maintainers should recheck these pages every 90 days and immediately after reported changes. Record the reviewer, changes and verification dates here and in plan.js. Age checks run on load, focus, network changes and every minute. They do not detect live page changes. Overdue routes lose detailed instructions. To add a location update types, fields, sources, emergency copy, UI citation and all four routes. Add isolation tests, review with a local specialist and bump snapshot version for changed task meanings.

## Privacy and testing

Use a trusted device. Only categorical choices, optional event dates and completion flags are collected. Save writes a tab session snapshot including version and time. Resume rejects snapshots after 24 hours. Cleanup runs while mounted or on return. Browser session restoration may preserve data. Clear removes the working record and saved copy. No case data enters URLs, logs, notifications or analytics from this component. External links omit referrers. Consented prints and downloads remain outside the app and may reveal the situation. Offline use requires the loaded tab. External pages need a connection.

Run `npm test -- src/components/workerCase src/pages/InternationalServicesAccessPage.test.jsx`, then `npm run build`. Serve with `npm run preview -- --host 127.0.0.1` at port 4173 and run `node tests/worker-case-browser.mjs` with CHROME_PATH if needed. Manually review screen reader announcements and print privacy before release.
