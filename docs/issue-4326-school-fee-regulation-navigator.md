# School fee regulation evidence navigator

## Scope and integration

The Learn route `/learn/school-fee-regulation-evidence-navigator` serves
families preparing a factual fee clarification. It links to the existing
receipt comparison workspace, which uses illustrative sample orders and
local review simulation. The new navigator separates official legislation
from user-entered amounts and server-reviewed references.

A family selects a state, school category, notice type and fee head, then
checks whether the amounts refer to the same school and period. The
comparison reports arithmetic differences only. Families can collect a
checklist, edit a dated summary, review it, and download or print it with
citations. Official complaints and decisions remain with the relevant
authority. The navigator does not establish illegality, eligibility or a
refund and does not submit applications.

## Sources and coverage

The initial catalog covers Uttar Pradesh, Maharashtra and Tamil Nadu.
Other jurisdictions have no indexed state reference. The linked portals
are navigation starting points, and their current complaint procedures
must be checked independently.

- [UP Self-Financed Independent Schools (Fee Regulation) Act, 2018](https://upload.indiacode.nic.in/showfile?actid=AC_UP_88_500_000010_000010_1651489796231&filename=english_40_of_2018.pdf&type=actfile)
  was published 12 September 2018. The India Code copy includes a 2020
  amendment. Section 8 describes the District Fee Regulatory Committee.
  Check section 1 for applicability.
- [Maharashtra Educational Institutions (Regulation of Fee) Act, 2011](https://www.indiacode.nic.in/bitstream/123456789/15812/3/the_maharashtra_educational_.pdf)
  was first published as Maharashtra Act VII of 2014 on 21 March 2014.
  Sections 7 and 11 describe divisional and revision committees.
  Check subsequent amendments and the school category.
- [Tamil Nadu Act 8 of 2026](https://stationeryprinting.tn.gov.in/extraordinary/2026/274_Ex_IV_2_2026.pdf)
  was published 5 June 2026. Its commencement depends on a notification.
  Commencement has not been verified in this catalog.
- [RTE Act section 13](https://www.education.gov.in/sites/upload_files/mhrd/files/document-reports/RTEAct.pdf)
  provides national context on capitation fees during admission. Check the
  Act’s scope and amendments. It does not determine every school fee.

References were checked on 9 August 2026. The refresh interval is an
editorial target. No automatic fetch, legal interpretation or school-specific
fee determination is performed. Overlapping order periods are flagged for
review. A missing reference does not establish that no rule exists.

## Data and editorial operations

Sources have stable IDs, schema and content versions, jurisdiction,
state or district scope, title, authority, official URL, publication and
verification dates, optional effective period, status and refresh interval.
Official hosts are allowlisted by state. New source proposals are validated
and deduplicated by ID and source identity. A maintainer must approve
publication. Corrections, revisions, rejections and retirement are recorded
with a reason. The audit stores previous and next versions. A catalog revision
transaction prevents concurrent publication from overwriting a review.

Reviewers should check the original document, amendments, school and district
scope, dates and the authority’s current procedure. An administrator with
a jurisdiction in Clerk public metadata can review only that jurisdiction.
Use `IN-UP`, `IN-MH` or `IN-TN` for a scoped reviewer. An unscoped admin may
review all states. Revise or reject unpublished proposals and submit a
corrected version. No user-entered observation becomes an official finding.

## Privacy and deployment

Local storage is opt-in and contains only allowlisted selections and
checklist flags. Account drafts have the same restricted fields. Amounts,
dates and editable summaries remain in memory until the user chooses to
export. Exports redact recognized sensitive patterns and require review.
Redaction cannot detect all personal information.

An optional redacted RGB/RGBA PNG is limited to 128 KiB and 1024 pixels
per side. The server validates image structure and checksums, bounds
decompression and strips ancillary metadata. Only its owner can retrieve
or delete it. It becomes inaccessible after 30 days. Configure Firestore
TTL on `feeNavigatorReceipts.deleteAfter` to delete expired documents
physically. Without TTL, operators must remove expired documents.
Account drafts remain until deleted. Set an operational retention policy
for corrections and audit records. Do not upload unredacted receipts.

Private features require Clerk and Firestore Admin configuration.
The API uses server-verified roles and bypasses shared caches and replay
storage. Client Firestore rules deny access by default. Writes have a
transactional per-account rate limit and requests have a per-instance
limit. Production verification of Clerk, Firestore, TTL and security rules
remains necessary. Catalog reads are capped at 200 stored sources and
review lists at 200 records. Add pagination before those limits are reached.

No schema migration is needed for the bundled catalog. Roll back by removing
the new route and API registration, retaining audit records and deleting
private data according to the retention policy.

## Verification

Run the focused navigator, API, existing fee workspace and Learn registry tests.
The API tests use an in-memory store and injected authentication.

Manual scenarios

1. Select UP and compare matching tuition amounts. Expect a neutral
   difference and a district committee reference.
2. Select Tamil Nadu. Expect the amendment commencement warning.
   Select another state and expect an unavailable reference message.
3. Change an amount after confirming scope. Expect a new scope confirmation.
4. Generate and edit a summary. Export must remain disabled until reviewed.
   Verify the downloaded and printed citations.
5. Disconnect the network. Check the bundled snapshot and retry control.
6. With two accounts, save a draft and upload a redacted PNG. Confirm
   neither account can read the other’s data. Delete the private file.
7. Flag a source as a citizen. Review as a scoped admin, test a mismatched
   state and an invalid version, then approve a valid revision and inspect
   the audit.
8. Test keyboard focus, labels, live announcements and layout at mobile,
   tablet and desktop widths. Switch language and verify the unofficial
   interface-label notice. Source text remains in its published language.
