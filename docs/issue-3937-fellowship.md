# Research abroad fellowship tracker · #3937

Open Research abroad on /international-services. The tracker has independent choices for country, fellowship round, host, stage and instructions. India is the home jurisdiction. This is a planning tool. It does not verify an affiliation, determine eligibility or submit applications.

## Version 1.0 · 2026-12-21

Initial examples cover two named rounds. Host examples are independent and do not imply an approved affiliation. Independent human compliance and accessibility review is pending.

Reviewer notes

- Verify the [Royal Society Newton call](https://www.royalsociety.org/-/media/grants/newton-fellowships/newton-international-fellowships-scheme-notes.pdf) separately from [general grant conditions](https://royalsociety.org/-/media/grants/standard-conditions-of-award.pdf). Check the actual offer for applicable terms. Use the [UK ATAS guidance](https://www.gov.uk/guidance/academic-technology-approval-scheme) conditionally.
- The [USIEF postdoctoral call](https://usief.org.in/fulbright-fellowships/fellowships-for-indian-citizen/fulbright-nehru-postdoctoral-research-fellowships/) restricts extensions and visa sponsorship transfers. The [return undertaking](https://usief.org.in/contact-us/general-prerequisites/) is distinct from [US exchange visitor law](https://travel.state.gov/content/travel/en/us-visas/study/exchange.html). Do not extrapolate across awards.
- [Oxford CUREC](https://researchsupport.admin.ox.ac.uk/files/decision-flowchart-curec) and [Stanford IRB](https://irb.stanford.edu/for-researchers/irb-application-submission-guide) are host-specific. Other hosts receive a general referral. Conflicting instructions and mismatches pause normal milestones. Payroll, tax and insurance are questions for the relevant professionals.
- International services maintainers should review each source in src/components/fellowshipNavigator/plan.js before 90 days and on changes to calls, host guidance or immigration rules. Update verification dates individually. Record edition or round separately from unknown legal commencement. Add fixtures for new rounds and bump the snapshot version for material changes. Append reviewer notes here. The freshness threshold is editorial. No live lookup occurs.

## Privacy and limitations

No identities, uploads, research details, planner analytics, URL parameters or automatic submissions. Dates are optional personal targets. Moving between known stages preserves progress. Changing the route clears it. Save replaces an unencrypted sessionStorage snapshot under civic.fellowship.v1. Resume in the same tab rejects snapshots after 24 hours. Mount or focus removes expired copies. Clear removes the current selections and snapshot. Browsers can restore tab data. Avoid shared devices. Print and export include selections and target dates. Loaded tabs work offline. Cold offline startup is unsupported.

## Verification

Run npm test -- src/components/fellowshipNavigator src/pages/InternationalServicesAccessPage.test.jsx and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/fellowship-browser.mjs. Set CHROME_PATH outside macOS. The browser test pins time, simulates expiry and captures export content before disk write. Check screen reader announcements, physical print pagination and current award terms manually before release.
