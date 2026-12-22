# Education loan, forex and fee readiness · #3935

Open Study abroad on /international-services. Choose the destination, host, graduate programme, funding, remitter, stage and evidence status. Controls are independent of the directory. The guide does not send payments, calculate tax, confirm recognition or submit applications.

## Version 1.0 · 2026-12-21

Oxford and Stanford examples for taught graduate and research degrees. Independent banking, compliance and accessibility review remains pending.

Reviewer notes

- Check the [RBI LRS direction](https://www.rbi.org.in/scripts/BS_ViewMasterDirections.aspx?id=10192) including studies abroad and remitter documentation. Never transfer individual LRS instructions to direct institutional sponsorship. Refer uncertain residence, mixed funding and current tax questions to competent professionals.
- The [SBI Global Ed-Vantage terms](https://sbi.bank.in/documents/16012/49183003/MITC-Global%2BEd-Vantage-%2BNov%272024.pdf/5df57fed-7229-40ca-b367-ccfd7d267264?t=1734939448211) describe a specific product edition. Check the signed sanction letter and current bank instructions. Other lenders receive questions only.
- [Oxford payments](https://www.ox.ac.uk/admissions/graduate/fees-and-funding/fees-and-other-charges/payments-and-refunds) can vary by college and course. [Stanford billing](https://studentservices.stanford.edu/my-finances/understand-your-student-bill-and-payment-system) and [third-party sponsorship](https://studentservices.stanford.edu/my-finances/other-funding-sources/third-party-contract-invoicing) are separate procedures. Keep institution billing distinct from government visa evidence. Suspicious changes, conflicting instructions and unchecked invoices pause payment steps.
- International services maintainers should recheck every URL in src/components/feeReadiness/plan.js on changes and before 90 days. Record effective dates separately from publication or edition dates. Preserve unknown dates. Update verification dates individually and bump the snapshot version for material changes. Append review notes here. The review interval is editorial. Users flag conflicts. There is no live lookup or automated payee verification.

## Privacy and access

Only fixed categories, ticks and optional target dates are accepted. No amounts, account numbers, PAN values, uploads, planner analytics, URL parameters or automatic submissions. Save explicitly replaces an unencrypted sessionStorage snapshot under civic.feeReadiness.v1. Resume in the same tab rejects snapshots after 24 hours. Mount or focus clears expired data. Clear removes current and saved progress. Browsers can restore sessions. Avoid shared devices. Changing stages retains progress. Route changes reset it.

Dates use UTC days for the on-page seven-day reminder window. The text timeline lists dated tasks first. Calendar export contains generic task numbers for unfinished targets today or later. Import it manually. Calendar settings control alerts. A one-day alarm may have already passed and re-importing may duplicate events. Printouts and downloads remain under user control. Loaded tabs work offline. Cold offline startup is unsupported.

## Verification

Run npm test -- src/components/feeReadiness src/pages/InternationalServicesAccessPage.test.jsx src/components/fellowshipNavigator and npm run build. Start npm run preview -- --host 127.0.0.1 on port 4173 and run node tests/fee-readiness-browser.mjs. Set CHROME_PATH outside macOS. The browser test pins time, simulates expiry and captures export content before disk write. Manually check calendar imports, screen reader announcements, print pagination and official instructions before release.
