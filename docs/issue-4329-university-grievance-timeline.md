# Public university grievance routing and timeline

## Scope and existing product

Open /learn/university-grievance-timeline from the Learn index. The existing
/university-grievance-ombudsperson tracker (issue 3834) already covers general
SGRC escalation, private chronology and evidence indexing. Its model supplies
the date, official URL and sensitive-input validators reused here. The new
workspace adds category-specific routes, reviewed state and institution
overrides, receipt-based reference dates, account-isolated drafts and a
maintainer correction queue. The generic student grievance assistant also
remains available.

Students and applicants can explore routes and prepare a private timeline.
Signed-in citizens can save drafts, upload one redacted image and request source
corrections. Administrators review source changes. The workspace never files a
complaint, adjudicates rights, guarantees a result or checks an official case
status. External links open the authority's own service. Consult specialist
channels for urgent access, safety, harassment or other matters with separate
procedures.

## Data and provenance

The version 1 source schema in the feature model contains a stable ID, version,
scope, jurisdiction, authority, title, official URLs, publication and effective
dates, verification date, refresh interval, kind, status and conflict flag.
Optional routes identify the category, first office, grievance office, appeal
office and published submission URL. National routes apply broadly. State
routes require an exact state match and a state university. Institution routes
require the exact published institution slug entered by the student. Editors
must establish that slug and the institution's public status before approving
a record. The most specific matching scope wins. Multiple routes at that scope
are flagged as conflicting. A stale or unverified local route is withheld.

The national reference is the UGC 2023 regulations. The UGC listing is
https://www.ugc.gov.in/regulations/UGC_Regulations_Student_Centric and the
Gazette copy is https://www.sanskrit.nic.in/uploads/2023_07_01_UGC_Notification_SGRC.pdf .
Sections 5–8 describe the SGRC, appeal and procedure. The Gazette notification
is dated 11 April 2023. The seed records the verification date and a 180-day
review interval. The source is a reference, and local procedures require
confirmation. The e-Samadhan link is an external UGC portal. The seed contains
no invented university contacts or state-specific deadlines.

Drafts use schema version 1 and contain category, institution type, optional
state and institution slug, dated user-recorded events, a personal reminder,
private notes and an editable summary. Events are observations, not official
findings. Reference dates use the SGRC receipt, decision receipt and appeal
receipt events. The SGRC 15-working-day preferred target excludes weekends
only, so holidays must be checked. The 15-day appeal period and 30-day
Ombudsperson effort target are not guaranteed outcomes. Dates are withheld
for stale, changed or unavailable national rules and conflicting local routes.
The hard-coded national calculation applies only to version 1 of the UGC
source. Review and update the calculation before enabling it for a new version.

## Editorial operation

An authenticated user submits a reason for a correction after reviewing it.
An administrator can also queue a new source ID. In the maintainer queue,
check the issuing authority, current publication, effective period, jurisdiction,
links and competing rules. Choose revise, reject, approve or retire and record
a reason. For approval, enter the reviewed source JSON, retaining its current
version or using version 0 for a new record. The server validates fields and
URLs, checks the current version and reserves the source URL transactionally.
Repeated correction IDs are idempotent for the same account. Version snapshots
and reasons are stored in the source versions subcollection. Review history
is retained with the correction. The first seed version remains in source
control. Revision requests require a new editorial decision.

Refresh sources manually before their interval expires. Unavailable, conflicting,
retired and unverified records must be marked accordingly. Do not turn
explanatory guidance into a statutory rule. The current implementation does not
crawl sources or automatically resolve legal conflicts. Review the official
sources again when regulations change.

## Privacy and deployment

The API requires the existing Clerk integration and Firebase Admin credentials
(CLERK_SECRET_KEY and FIREBASE_SERVICE_ACCOUNT). Roles come
from verified Clerk public metadata. Private documents are keyed by a hash of
the authenticated account ID. The server enforces access and rate limits.
Firestore client access must remain denied for the new collections. There is
no public reporting or analytics of case contents. The user may explicitly
save a structured timeline to local storage, which excludes notes, location,
institution slug and summary. Device storage is visible to other users of the
same browser profile and can be removed in the workspace.

Only redacted, non-interlaced 8-bit RGB/RGBA PNGs up to 128 KiB and 1024 × 1024
are accepted. The server checks extension, MIME type, signature, checksums,
dimensions and decompressed size, and strips ancillary metadata. It cannot
redact visible pixels. One image per account is accessible for 30 days and can
be deleted immediately. Configure Firestore TTL on the expiresAt timestamp
in the universityTimelineEvidence collection group for physical deletion after
expiry. TTL deletion is asynchronous. Without TTL, expired documents remain
until the owner retrieves or deletes them. Restrict IAM access and configure
backup retention before enabling uploads in production. Drafts remain until
the owner deletes them. Corrections and audit records are retained for editorial
accountability. No evidence is shared with maintainers or authorities.

The API creates new collections without modifying existing data. To roll back,
remove the route registration and workspace route, retain restricted backups
as required by policy, and delete the new collections only after the retention
and recovery requirements have been satisfied. Existing grievance tools remain
unchanged.

## Verification and manual scenarios

Run `npx vitest run src/features/universityGrievanceTimeline api/_lib/handlers/university-grievance-timeline.test.js src/learn/LearnRoutes.test.jsx`
and `npm run build`. Run ESLint on the changed JavaScript and JSX files.

- Select an examination grievance and an affiliated college. Confirm the
  examination office, SGRC and affiliating university route appear.
- Record a decision receipt and check the 15-day reference date. Mark a
  source stale or conflicting in a test environment and confirm dates or local
  routing are withheld.
- Search by authority and jurisdiction, combine filters and reset them.
  Test keyboard focus, labels, status announcements and narrow-screen layout.
- Save and restore a device timeline. Sign in to save an account draft and
  verify a second account cannot retrieve it. Upload a redacted PNG and try
  an invalid file. Delete both private records.
- Submit a correction, review it as an admin, and check its history as the
  submitting user. Verify a citizen cannot review it. Approve an updated
  source, then attempt to approve the old version again.
- Generate and edit a summary. Export and print only after review. Verify
  citations remain in the output. Disconnect the network and confirm the
  source warning and local recovery path.

Automated API tests use an in-memory Firestore substitute and injected identity
verification. Live Clerk, Firestore IAM, TTL, actual screen readers and
production response latency require deployment testing. Source listing is
bounded to 100 stored records per request. No automatic notification service
or authority integration is provided.
