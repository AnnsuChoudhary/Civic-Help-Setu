# Overseas scholarship obligation tracker · #3936

Open Overseas scholarships at the end of /international-services. The controls are independent of the directory. Select the award year from your signed documents. Destination, programme and institution are separate. The examples do not establish an approved pairing, recognition, entitlement or visa category.

## Version 1.0 · 2026-12-21

Initial routes for the UK and US. Independent human compliance and accessibility review is pending.

Reviewer notes

- [Ministry of Social Justice and Empowerment NOS 2026–27](https://socialjustice.gov.in/writereaddata/UploadFile/68641776927848.pdf) covers the SC etc. scheme. Review the award annexure, terms on employed recipients, progress monitoring, duration and return. Distinguish the 30-day return and one-year stay provisions from conditional government service and separate employer bonds. The mission obtains progress reports. No automatic extension or waiver is assumed.
- [USIEF Fulbright-Nehru Master’s 2026–27](https://usief.org.in/fulbright-fellowships/fellowships-for-indian-citizen/fulbright-nehru-masters-fellowships/) is a separate funding context. Do not transfer NOS terms. Check signed agreements for actual service and reporting requirements.
- Keep [UK sponsor guidance](https://www.gov.uk/government/publications/student-sponsor-guidance/sponsorship-duties-accessible), [F-1 instructions](https://studyinthestates.dhs.gov/assets/sample_formi20.pdf#page=3) and [J-1 guidance](https://travel.state.gov/content/travel/en/us-visas/study/exchange.html) separate. Check the actual visa with the institution. [Oxford](https://www.ox.ac.uk/students/graduation/certificates) and [Stanford](https://studentservices.stanford.edu/my-academics/request-transcripts-certifications/certifications-and-verifications) identify evidence options. The funder decides which proof it accepts.
- International services maintainers should check every source in src/components/scholarshipTracker/plan.js before 90 days or on policy changes. Record scheme years and verification dates separately. Preserve unknown effective dates. Add fixtures for new rounds, bump snapshot versions for changed obligations and append reviewer notes here. The review interval is editorial. No live lookup occurs. Conflicts are user-reported.

## Privacy and reminders

Only category selections, optional personal dates and ticks are accepted. No uploads, identifiers, planner analytics, public URL parameters or automatic submissions. Stage changes retain progress. Route changes reset it. Save replaces an unencrypted sessionStorage snapshot under civic.scholarship.v1. Resume in the same tab rejects snapshots after 24 hours. Mount or focus clears expired data. Clear removes the snapshot and current selections. Browser session restoration can preserve tab storage. Avoid shared devices.

Dates use UTC calendar days for the on-page seven-day window. The text export is chronological with undated tasks last. Calendar export includes unfinished tasks dated today or later with generic task numbers and a one-day alarm. Import manually and check calendar settings. Alarms already in the past may not fire. Reimporting can duplicate entries. Printed copies, downloads and calendar entries remain outside this app. Loaded tabs work offline. Cold offline startup is unsupported.

## Verification

Run npm test -- src/components/scholarshipTracker src/components/fellowshipNavigator src/pages/InternationalServicesAccessPage.test.jsx and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/scholarship-browser.mjs. Set CHROME_PATH outside macOS. The browser test pins time, simulates expiry and checks exports before disk write. Check actual calendar imports, screen readers, physical print pagination and current signed terms manually before release.
