# Birth abroad and first Indian passport evidence · #3944

Open the Birth abroad disclosure on /international-services. India is the fixed destination. The two fixtures cover London and Dubai only. The selections are independent of the surrounding directory. Use Other for any other jurisdiction.

## Version 1.0 · 2026-12-21

Initial guide for consular registration and first passport preparation. Independent legal and accessibility sign-off is pending.

Reviewer notes

- Read [Citizenship Act §4](https://www.indiancitizenshiponline.nic.in/Documents/UserGuide/Citizenship_Act_1955_16042019.pdf#page=4) including the provisos on registration, late permission and the foreign passport declaration. The amended provision commenced on 3 December 2004. Historical cases need individual review. The first birthday triggers a timing check, not a finding of lateness. Age bands avoid collecting a birth date. Recheck them when resuming.
- Keep [England's local registration](https://www.gov.uk/register-birth/overview) separate from [London passport evidence](https://www.hcilondon.gov.in/page/passport-for-new-born/). Do not apply the local 42-day limit in Dubai.
- Compare [Dubai registration](https://www.cgidubai.gov.in/new/page/registration-of-birth-and-issue-of-passport-to-new-born-child/) and [newborn passport evidence](https://www.cgidubai.gov.in/new/page/issuance-of-fresh-passport/). Dubai Health Authority’s older service directory is a starting point only. Confirm local deadlines, appointment channels, attendance and exceptions directly. No provider is endorsed.
- International services maintainers should revisit every link in src/components/birthGuide/plan.js before 90 days and when instructions change. Verify dates individually, preserve unknown effective dates, update fixtures and bump the snapshot version on material changes. Append review notes here. The 90-day review window is editorial. Conflicts are user-reported. No live rule lookup.

## Privacy and limits

No names, dates of birth, credentials, uploads, planner analytics, query parameters or automated submissions. Save explicitly replaces one unencrypted browser snapshot under civic.birthGuide.v1 containing selections and progress. Avoid shared devices. Resume rejects expired snapshots after seven days. The next mount or focus clears expired data. Delete removes the saved copy. Downloads and printouts contain selected categories and remain under user control. Loaded tabs work offline. Cold offline launch is unsupported.

## Checks

Run npm test -- src/components/birthGuide src/pages/InternationalServicesAccessPage.test.jsx and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/birth-guide-browser.mjs. Set CHROME_PATH outside macOS. The mobile test pins time and simulates expiry. Manually check screen reader announcements, print pagination and current official instructions before release.
