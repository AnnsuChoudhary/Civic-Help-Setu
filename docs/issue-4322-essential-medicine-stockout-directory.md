# Public hospital medicine stock-out directory

## Scope and existing work

Issue #3336 already provides entitlement, list-layer, checklist and local report
helpers in `src/services/issue3336FreeMedicineEntitlementGuideService.js`.
The #3837 medicine-price comparison board covers price notifications and
availability-gap observations. Neither is the jurisdiction-filtered stock-out
source directory with persistent private observations and source review delivered
at `/learn/essential-medicine-stockout-directory`. Existing guides remain unchanged.

Patients and carers can browse official references, choose a jurisdiction, check
the pharmacy enquiry steps and prepare an editable dated summary. They may save
structured drafts locally or, when signed in, in their account. An optional
account observation sends only a category, jurisdiction, date and applicable
source ID to the review queue. Administrators can review observations, correct
or retire source metadata and inspect the audit history. The platform never
submits official complaints, verifies stock or determines entitlement.

## Authority and source ownership

The source registry in `src/features/essentialMedicineStockout/model.js` holds
stable IDs, schema and record versions, authority, jurisdiction, URL, publication
and check dates, refresh intervals, status and scope notes.

- [NHM Free Drugs and Diagnostics](https://www.nhm.gov.in/index1.php?lang=1&level=2&lid=192&sublinkid=1218)
  is national programme context. The indexed page could not be opened during
  review and is marked unverified.
- [NHM operational guidance](https://nhm.gov.in/images/pdf/NHM/NHM-Guidelines/Free_Drugs_Service_Intitiative.pdf)
  describes historical facility and district grievance arrangements. It does
  not establish a current local deadline or helpline.
- [Delhi grievance cell](https://health.delhi.gov.in/health/grievance-cell)
  identifies the State Health Agency. Check whether it handles the specific
  hospital and issue. [Delhi PGMS](https://pgms.delhi.gov.in/) is an indexed
  government grievance portal whose live page could not be opened during review;
  it is marked unverified. [Delhi DGHS](https://health.delhi.gov.in/health/directorate-general-health-services)
  describes procurement functions and is not a patient stock lookup.
- [Tamil Nadu NHM guidance](https://nhm.tn.gov.in/wp-content/uploads/2026/Guidelines/Grievance%20Redressal/Grievance%20Redressal.pdf)
  describes a historical public-facility grievance model.
  [Madras Medical College charter](https://mmc.tn.gov.in/en/aboutus/citizen-charter/)
  was indexed but could not be opened during review. Its scope is institutional
  and it is marked unverified. The [Tamil Nadu CM Helpline portal](https://cmhelpline.tnega.org/portal/en/home)
  routes state government grievances to the relevant department. Confirm
  facility jurisdiction before using it.

Publication dates are unknown where not stated. A check date records editorial
inspection of the source or index, not confirmation of stock, entitlement or
an active submission channel. Other states have no state-specific record in
this initial registry. Facility ownership and the official route must be checked
locally. Essential lists, facility formularies and counter stock are separate.
The prescribing clinician makes any treatment decision. No alternative drugs,
dose changes or substitutions are recommended.

## Review and updates

A signed-in resident can flag a source without submitting personal details.
An administrator verifies the official page, jurisdiction, scope, publication
date and status. The reviewer can edit the title, URL on the same official host,
scope note and freshness interval, then record the actual check date and
decision. Reject unsupported reports, request revision when evidence is
insufficient, and retire superseded sources. Observations remain unverified
and never alter public records without review. Version increments and audit
entries record previous and next values, reason, timestamp and a hashed
reviewer ID. Concurrent source changes are checked in a transaction.
The seeded source registry is intentionally limited. Adding a jurisdiction or
new source requires a reviewed registry change and validation tests.

Refresh intervals vary by source. Stale, historical, conflicting, unavailable,
retired and unverified states are displayed explicitly. There is no automatic
crawler or live stock feed. Check links manually before directing someone to an
official channel. Do not infer availability from a national list.

## Privacy and operations

No names, patient identifiers, medicine names, clinical records or free-text
reports are sent to the server. Account drafts and observations are isolated by
server-verified Clerk identity. Administrators see structured reports without
the owner ID. Public views never show individual reports. Drafts can be deleted
by their owner. Reports and audit entries persist until an operator applies a
retention policy. Configure Firestore access, backups, retention and monitoring
before production use. Requests have per-instance IP limits and transactional
per-account write limits. Distributed abuse protection needs infrastructure
controls.

Optional JPEG/PNG evidence is processed locally, limited to 5 MiB, checked for
extension, MIME and signature, and stripped with the existing metadata utility.
It is never uploaded or saved by the workspace. Users can explicitly save a
local copy or clear it. Metadata removal cannot remove text or faces in pixels.
Use only redacted administrative notices. Local structured drafts exclude free
text and images. Reviewed exports retain official references. Users must review
and redact their editable summaries before downloading or printing.

No existing schema migration is needed. New Firestore collections use the
`stockout` prefix and must remain inaccessible to direct clients. Private
features require Clerk and Firebase Admin configuration. To roll back, revert
the route and handler and retain or securely remove only the new collections
under the applicable retention policy. Public browsing falls back to the
bundled directory when storage or the network is unavailable.

## Verification

Run `npm test -- src/features/essentialMedicineStockout src/learn/LearnRoutes.test.jsx`
and `npm run build`. Tests cover source validation, dates, freshness, filters,
version merging, keyboard navigation, export review, failure fallback, private
ownership and administrator review using an in-memory store.

The eight-source search averaged about 0.010 ms per search over 10,000 local
iterations. This does not measure production network latency or accessibility
with assistive technology.

Manual checks

1. Open Learn and the directory. Filter Delhi and grievance channels. Expect
   the source scope caveat and an external link. Select another state and
   expect an explicit missing-state message.
2. Complete checklist items, save and restore a local draft. Generate a summary.
   Download and print remain disabled until review and reset after editing.
3. Disconnect the network. Expect bundled references and a retry button.
   Check keyboard focus, labels, status announcements and narrow-screen layout.
4. Select a redacted PNG or JPEG locally. Invalid formats and oversized files
   must be rejected. Save the stripped copy or clear it. No network upload
   should occur.
5. With two test accounts, save a draft and submit a structured observation.
   The other account must not see it. A citizen must not access the queue.
   As an administrator, review a source, record a reason and inspect history.
6. Verify Clerk and Firestore in a staging deployment, including direct-client
   access denial. Test actual external links and assistive technology there.
