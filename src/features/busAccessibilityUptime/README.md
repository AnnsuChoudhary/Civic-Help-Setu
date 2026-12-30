# Public bus accessibility observation workspace

## Scope and roles

Residents can browse official accessibility and complaint guidance, record private observation windows, and optionally submit a broad DTC observation for site review. The private worksheet calculates availability only over known observed minutes. It excludes unknown minutes and does not estimate fleet uptime, prove a fault or establish an individual bus's status. Windows can cover different buses and must not overlap within a worksheet. Times use India Standard Time.

Site reviewers with an explicitly scoped administrator account inspect broad submissions, mark them reviewed or rejected, and inspect their audit events. Reviewed submissions remain community observations. Public groups show distinct days only when at least three reviewed days exist for the same category and outcome. They do not show individual reports. Administrators maintain source snapshots and account scopes. No action files an official complaint or dispatches assistance.

## Sources

- [MoRTH accessibility guidelines for bus terminals and stops](https://morth.gov.in/backend/old_files/circulars_document/N_3012405_1637043131682.pdf), terminal facilities section. The document's cover identifies the November 2021 edition. A precise publication day is unknown.
- [MoRTH notification of 30 April 2025](https://egazette.gov.in/WriteReadData/2025/262874.pdf), Gazette notification.
- [DTC citizen charter](https://dtc.delhi.gov.in/dtc/citizen-charter), customer information and grievance mechanism.
- [DTC complaint section](https://dtc.delhi.gov.in/dtc/complaintlost-property-section), control room and complaint cell.

The catalog covers national guidance and Delhi DTC complaint references. It contains no verified live equipment feed and no district-specific uptime data. State, district and local-body filters retain national and applicable broader records. Geographic selectors do not establish an individual vehicle's jurisdiction. The source snapshots are explanatory and do not establish current equipment operation.

## Data and maintenance

`catalog.js` contains authority hosts, source versions, publication dates where known, day-precision verification timestamps and status. `model.js` validates links, version ordering, dates, duplicate IDs and jurisdiction. Preserve earlier snapshots and increment the version when changing a record. Withhold conflicting records and recheck the official document before publishing a correction. The 90-day stale threshold is an editorial reminder. Review sources at least every 90 days and after a new notification.

The shared source-review store uses `busAccessibilitySourceReviews` and audit event subcollections. Broad observations use `busAccessibilityObservations` and separate audit events. The server validates fixed fields, deduplicates by operator, category, day and outcome, and requires a scoped active Clerk administrator for review. A bucket may represent more than one incident. Published groups are counts of distinct reviewed days, not incident totals. Aggregation is capped at 500 records in the 90-day window and shows an explicit coverage warning if exceeded. The pending queue is capped at 500 and reports its limit.

Configure the existing `CLERK_SECRET_KEY` and `FIREBASE_SERVICE_ACCOUNT` server settings and restricted Clerk public metadata. Assign the administrator's jurisdiction explicitly, such as `Delhi`; reserve `*` for authorized global administrators. The in-process rate limiter is per instance and should be backed by deployment-level controls. Apply the deployment retention policy to review collections. Audit reviewer identifiers are hashed.

Private worksheets stay in page memory unless explicitly saved in session storage. Signed-in drafts use an account-specific local key. Clear saved drafts on shared devices. No names, vehicle identifiers, precise locations, credentials, files or free-text narratives are collected. Exports require confirmation and include source references. Public reports contain only fixed categories and a day.

## Manual QA

1. Open Services on mobile and desktop. Use the keyboard to filter Delhi, another state, source status and search. Reset and page through results.
2. Add adjacent and overlapping observation windows. Confirm overlaps and future times fail, unknown minutes are excluded, and export requires review. Save, recover and clear a session draft.
3. Check screen-reader labels, status announcements, focus and 200 percent zoom. Verify print preview contains only the reviewed summary.
4. Disconnect and reconnect. Confirm private planning remains available and source reviews and community groups show recovery messages.
5. With synthetic scoped administrators, submit a broad report twice, review it, inspect the audit and verify a different jurisdiction is denied. Confirm groups remain hidden below the three-day threshold.
