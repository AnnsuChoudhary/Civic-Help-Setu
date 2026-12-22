# Student crisis navigator · #3919

Open International Services → Students abroad. Select the current physical location for emergency help before completing routine fields. Select the situation and university for a dated follow-up checklist. Unknown locations and campus mismatches suppress unverified routes. Consular help remains separate from emergency response, institutional decisions, private rental terms and scholarship awards.

## Version 1.0 · 2026-12-22

Initial review of public service pages. Service commencement dates were not established. No eligibility, deadline or award assumptions. Independent human accessibility and safeguarding review pending.

- Australia — [Triple Zero](https://www.triplezero.gov.au/), University of Melbourne [Stop 1](https://students.unimelb.edu.au/support-and-wellbeing/stop-1) and [scholarship guidance](https://scholarships.unimelb.edu.au/faq), [National Student Ombudsman](https://www.nso.gov.au/complaints).
- England — [police](https://www.gov.uk/contact-police), [NHS](https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/), [askUCL](https://www.ucl.ac.uk/study/current-students/askucl), [international appointments](https://www.ucl.ac.uk/study/international/international-support/international-student-drop-ins-and-appointments), [Student Funding](https://www.ucl.ac.uk/scholarships/contact-student-funding), [OIA](https://www.oiahe.org.uk/students/can-you-complain-to-us).
- India — [MEA MADAD](https://www.madad.gov.in/madad/) for consular grievances.

International Services maintainers should recheck each page before 90 days and on reported changes. Log the reviewer, date and changes here. Update individual verification dates in plan.js only after checking. The client checks age on load, focus, network changes and each minute. It cannot detect live edits. Overdue instructions are withheld and links remain available. Extend the types, fields, emergency map, safety wording, campus matching and referral branches together. Add positive, mismatch and stale fixtures. Bump the snapshot version when task meanings change.

## Privacy and testing

No names, uploads, medical notes, automatic messages, analytics events or case URLs. Only Save writes categories, ticks, dates, version and timestamp to tab session storage. Resume rejects expired snapshots after 24 hours. Cleanup runs while mounted and on return. A restored browser session may retain data. Clear removes the snapshot and working choices. External links omit referrers. Consented prints and downloads remain outside app control. Avoid shared devices. The open tab works offline. Opening official sites requires connectivity.

Run `npm test -- src/components/studentCrisis src/pages/InternationalServicesAccessPage.test.jsx` and `npm run build`. Serve with `npm run preview -- --host 127.0.0.1` on port 4173 and run `node tests/student-crisis-browser.mjs` with CHROME_PATH set outside macOS. Review screen reader announcements and printed output before release.
