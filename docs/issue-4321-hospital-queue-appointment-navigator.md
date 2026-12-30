# Government hospital queue and appointment navigator

## Scope and existing functionality

The existing `public-hospital-department-opd-schedule-directory` workspace
provides a generic schedule checklist and local source notes. The
`publicOfficeAppointmentTokenQueueNavigator` covers multiple public offices and
general appointment preparation. The new
`/learn/government-hospital-queue-appointment-navigator` route adds a curated,
jurisdiction-aware hospital source directory and private review workflow.
The existing routes and services remain available.

Patients and carers select a jurisdiction, facility, department and information
type, inspect the source date and scope, and confirm details with the hospital.
They can prepare a checklist and editable dated enquiry. Signed-in residents
can save structured drafts and flag a source or report an information gap.
Administrators review reports and source corrections. The workspace does not
book appointments, verify attendance, issue tokens, show live queues, decide
eligibility or submit complaints. Urgent care belongs with the hospital
emergency service.

## Source ownership and limits

The versioned registry in `src/features/hospitalQueueAppointment/model.js`
records stable IDs, facility ownership, jurisdiction, source type, department,
URL, publication and page-update dates when known, check date, status, and
refresh interval. The checked date describes editorial inspection of a page or
search index. It does not establish current availability.

- Central institution: [AIIMS online appointment guidance](https://www.aiims.edu/index.php/en/2015-01-23-06-34-59/2021-02-02-05-28-34)
  links to [ORS](https://ors.gov.in/). Confirm participating hospitals and
  slots on the official portal. AIIMS is centrally administered even though it
  is in Delhi.
- [AIIMS surgery OPD workflow](https://www.aiims.edu/index.php/en/opd-workflow_surg)
  describes registration windows and different clinic days. The page is a
  historical reference. The [walk-in memorandum](https://www.aiims.edu/images/pdf/notice/director2-14-12-24.pdf)
  includes a March 2024 registration process and exceptions.
- [AIIMS citizen charter](https://aiims.edu/index.php/en/citizen-charter?id=114)
  describes enquiry desks and social guides. Current accessibility support
  requires facility confirmation. The linked grievance page is indexed but
  could not be opened during review and is marked unverified.
- Delhi state: [Online OPD registration](https://health.delhi.gov.in/health/online-opd-registration)
  is a 2022 page linking to the state health mission. The
  [Delhi grievance portal](https://pgms.delhi.gov.in/) was indexed but could
  not be opened during review. Confirm state administration before using it.
- Tamil Nadu: [MMC citizen charter](https://mmc.tn.gov.in/en/aboutus/citizen-charter/)
  and [RGGGH teleconsultation schedule](https://mmc.tn.gov.in/en/teaching-hospitals/telemedicine/)
  were indexed but could not be opened during review. They are marked
  unverified. Teleconsultation is a separate channel from in-person OPD.
  [CM Helpline](https://cmhelpline.tnega.org/portal/en/home) routes state
  service grievances to departments. Confirm facility applicability.

Unknown publication dates remain unknown. No fees, deadlines, token caps,
priority entitlements or live wait times are inferred. Facility-wide records
appear alongside department-specific results. Reference notes are editorial
summaries, and official source documents remain authoritative.

## Review and operation

A signed-in resident flags a source using structured fields. An administrator
checks the official source and scope, edits its metadata, records the actual
check date and selects a status and reason. The server verifies the Clerk role,
validates source ownership and HTTPS host, and increments the version in a
transaction. Audit entries include previous and next versions, timestamp,
reason and a hashed reviewer identity. Reject or request revision for
unsupported observations. Retire superseded records. Individual observations
remain unverified and never become public findings.

Refresh intervals vary by source. Historical, stale, conflicting, unavailable,
retired and unverified records are labelled. No automated crawler or live
queue integration exists. Adding a new facility or source requires a reviewed
registry change and tests. The current registry covers only the listed
institutions and jurisdictions.

## Privacy and deployment

Public browsing needs no account. Local drafts contain structured selections
only. Account drafts and reports are isolated by server-verified identity.
Reports contain only jurisdiction, facility, department, category, date and an
optional source ID. No free text, identifiers or files are sent. Reports and
audit entries persist until an operator applies a retention policy. Configure
Clerk, Firebase Admin, restricted Firestore rules, backups, retention and
monitoring before production use. Per-instance IP limits and transactional
account write limits are in place. Distributed abuse protection requires
infrastructure controls.

Optional JPEG/PNG evidence is processed locally with MIME, extension, size
and signature checks and the existing metadata stripper. Images are never
uploaded. Metadata removal cannot remove personal information in pixels.
Use only redacted administrative notices. The user must review an editable
summary before downloading or printing it. Exports retain source citations.

No existing schema is migrated. New Firestore collections use the
`hospitalQueue` prefix and must remain inaccessible to direct clients. Roll back
by reverting the route and handler, then retain or securely remove the new
collections according to the retention policy.

## Verification

Run `npm test -- src/features/hospitalQueueAppointment src/learn/LearnRoutes.test.jsx`
and `npm run build`. Tests cover source validation, jurisdiction matching,
freshness, conflicts, filters, keyboard navigation, export review, offline
fallback, local file rejection, private ownership and administrator review.
The ten-source search averaged approximately 0.013 ms per search over
10,000 iterations on the development machine. This is a local microbenchmark,
not production latency or assistive-technology validation.

Manual checks

1. Open Learn and the navigator. Filter AIIMS New Delhi and appointments.
   Expect an external ORS link and historical caveats.
2. Select Delhi or Tamil Nadu and a department. Confirm facility-wide references
   remain visible and missing matches do not imply unavailable care.
3. Generate a summary, edit it and review it. Download and print stay disabled
   until review, and editing resets review.
4. Disconnect the network. Expect bundled references and retry. Check keyboard
   focus, labels, announcements and layout at mobile, tablet and desktop widths.
5. Select an unsupported local file. Expect rejection and no upload. Test a
   redacted PNG locally and clear the copy.
6. In staging, use two accounts to verify draft and report isolation. A citizen
   cannot access the review queue. As an administrator, review a source
   correction and check its version and audit history. Verify direct-client
   Firestore denial, real external links and assistive technology separately.
