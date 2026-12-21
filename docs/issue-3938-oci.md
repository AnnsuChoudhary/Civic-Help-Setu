# OCI navigator · #3938

Open the OCI disclosure on /international-services. Selections are independent of the directory filters. London and San Francisco are the reviewed jurisdictions. Select Other for another mission. No nationality or registration decision is made.

## Version 1.0 · 2026-12-21

Initial former-citizen, ancestry, minor, foreign-spouse, new-passport and changed-particulars routes. Independent legal and accessibility review is pending.

Reviewer notes

- Read [Section 7A](https://www.indiancitizenshiponline.nic.in/Documents/UserGuide/Citizenship_Act_1955_16042019.pdf) with current amendments and the [OCI eligibility FAQ](https://www.ociservices.gov.in/onlineOCI/onlineOCI/faq). Check exclusion history through great-grandparents. Refer military service, conscription, disputed citizenship, custody and marital changes to the mission. Never infer a personal outcome.
- The [current portal](https://www.ociservices.gov.in/onlineOCI/miscFAQs) and [October 2026 notice](https://www.cgitoronto.gov.in/alert_detail/?alertid=378) describe every-passport updates regardless of age. The Toronto notice is used only for its all-cardholder statement. Distinguish its issue-date wording from the portal’s receipt-date fee wording. Verify directly before payment. Do not reuse older age-band instructions or infer travel permission.
- Distinguish local record issuers, Indian mission rules and appointment providers. The [London](https://www.hcilondon.gov.in/page/oci-frequently-asked-questions/) and [San Francisco](https://www.cgisf.gov.in/page/how-to-apply-for-oci/) instructions have separate coverage. England and Wales and California record links apply only to events recorded there.
- International services maintainers should review each URL in src/components/ociNavigator/plan.js on notice of changes and before 90 days. Check effective dates separately from publication dates. Update verification dates individually, preserve unknown dates, bump the snapshot version for material changes and append notes here. The review window is editorial. Users flag conflicts. No live lookup occurs.

## Privacy and access

Only fixed categories and ticks are collected. No names, identifiers, scans, uploads, planner telemetry, public URL parameters or submissions. Save replaces one unencrypted sessionStorage snapshot under civic.oci.v1. Resume in the same tab rejects snapshots after 24 hours. Mount or focus clears expired copies. Clear removes selections and saved progress. Browsers can restore tab storage. Avoid shared devices. Printed and downloaded files include selections and remain under user control. Loaded tabs work offline. Cold offline start is unsupported.

## Verification

Run npm test -- src/components/ociNavigator src/pages/InternationalServicesAccessPage.test.jsx src/components/apostille. After npm run build, start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/oci-browser.mjs. Set CHROME_PATH outside macOS. The mobile journey pins time, simulates expiry, checks print CSS and inspects export content before disk write. Verify screen reader output, physical print pagination and current mission guidance manually before release.
