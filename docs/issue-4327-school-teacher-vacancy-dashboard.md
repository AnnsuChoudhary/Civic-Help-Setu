# Government school teacher vacancy dashboard

## Scope and integration

Residents, parents and researchers can search the dashboard under
`/learn/school-teacher-vacancy-coverage-dashboard`, compare compatible
disclosures, and prepare a reviewed evidence summary. Signed-in residents
can save structured drafts and flag records. Administrators can propose and
review catalog changes. Official requests remain with the competent state
education department or recruitment board. The workspace does not determine
eligibility, certify staffing, or file a complaint.

Repository inspection found a district government **college** faculty vacancy
notice timeline, which covers a different education sector and recruitment
workflow. The existing school meal and school zone tools also do not index
school teacher vacancies by stage and subject. The new route is registered
through the existing Learn route discovery mechanism and the API dispatcher.

## Provenance and interpretation

The catalog is a manually transcribed, versioned snapshot. It contains no
staff names or candidate records.

- [NITI Aayog School Education System in India](https://www.niti.gov.in/node/2288),
  Table 3.20, published 7 May 2026, cites PAB Minutes 2025–26. It is a research
  compilation, not a live policy or vacancy register. The table does not give
  a common exact snapshot date. Its 30 rows include explicit “not specified”
  and “no vacancy reported” entries. Other jurisdictions are not inferred.
- [Tamil Nadu Teachers Recruitment Board notification 02/2025](https://www.trb.tn.gov.in/admin/pdf/1660068677PG%20Notification%20final%2009.07.2025.pdf),
  dated 10 July 2025, section 3 row A, gives 1,699 Directorate of School
  Education current notified posts by subject or post category. Other
  departments and backlog posts are excluded. These are historical
  notification figures, subject to corrigenda.
- [Ministry of Education Rajya Sabha question 376 annexure](https://www.education.gov.in/sites/upload_files/mhrd/files/parliament_annexure_en/RSUQ_376_en.pdf),
  dated 3 December 2025, supplies selected government-school teacher counts
  in position for UDISE+ 2024–25. It does not supply subject breakdowns or
  vacancies. The [question 43 annexure](https://www.education.gov.in/sites/upload_files/mhrd/files/parliament_annexure_en/RSSQ_43_en.pdf)
  and [parliamentary reply](https://sansad.in/getFile/annex/269/AU376_RjmECe.pdf?source=pqars)
  provide related context for the reporting period and state responsibility.

The recorded source verification date is 9 August 2026. Review intervals are
editorial refresh targets, not statutory deadlines. A dated reference never
establishes a current vacancy. A missing figure, “no vacancy reported,” and
an explicit numeric zero remain distinct. Comparisons require the same
measure, stage, subject, reporting period, snapshot date and district scope.
Conflicting counts for the same scope are flagged. No cross-source subtraction
or inferred subject shortage is provided.

## Data and editorial process

Sources carry stable IDs, schema and content versions, jurisdiction, authority,
URL, publication and verification dates, refresh interval and status. Records
reference a source and carry state, optional district, management, department,
stage, subject or post, metric, period, snapshot date, count and status.
Validation restricts official URLs to HTTPS government domains, checks dates,
counts, classifications and source jurisdiction. A source and record scope
form the import key. New proposals are deduplicated and remain unpublished
until approved. A revised record keeps its ID and scope and increments its
version. Source URLs and jurisdiction cannot be silently changed.

A maintainer uses the admin review panel to propose JSON or inspect a
correction. Check the original publication, corrigenda, exact jurisdiction,
scope, date, and privacy before approving. Reject, request revision, or
retire with a reason when appropriate. Revised proposals must be resubmitted
with corrected content. Publication and audit history are written in the
same Firestore transaction, with a catalog revision guard. The history
retains previous and next versions and the reason. Source refresh is manual.
No automated fetch or legal interpretation is performed.

## Privacy and operations

Clerk session verification and server-read public metadata determine access.
Only the global admin role may review or propose. Private endpoints bypass
shared API caches and replay storage. Account drafts contain allowlisted
filters and checklist selections only. Search text and edited summaries are
not saved. Summaries stay in memory until the user explicitly reviews and
downloads or prints them with citations. Correction requests contain a target
and a structured reason, not free-text allegations.

An optional private redacted PNG is limited to 128 KiB, 1024 pixels per side,
8-bit RGB or RGBA and a simple PNG filename. The server checks the signature,
chunk checksums and decompressed dimensions and strips ancillary metadata.
Only the owning account can retrieve or delete it. It is unavailable after
30 days. Configure Firestore TTL on `schoolVacancyReceipts.deleteAfter` for
physical deletion and monitor TTL operation. Without TTL, expired documents
remain stored until an operator deletes them. Drafts persist until deleted.
Moderation history and correction records require an operator retention
policy. Never add staff identifiers to source notes or proposals.

The API requires `CLERK_SECRET_KEY` and `FIREBASE_SERVICE_ACCOUNT` for private
features. Firestore Admin bypasses client rules, whose default deny covers
these collections. Public access falls back to the bundled historical
snapshot when storage is not configured. A storage failure is shown as
unavailable. The API limits reads per function instance and uses a
transactional per-account write limit. The catalog and review list currently
cap reads at 500 stored documents. Plan pagination before exceeding that
limit. A deployment must configure secrets and TTL and verify the actual
Clerk and Firestore integration. No schema migration is required for the
bundled data. To roll back, remove the route and dispatcher registration,
retain the collections for audit, and remove private data only under the
applicable retention policy.

## Verification

Run the focused model, UI, API and Learn registry tests with
`npx vitest run src/features/schoolTeacherVacancyDashboard api/_lib/handlers/school-teacher-vacancy-dashboard.test.js src/learn/LearnRoutes.test.jsx`.
Run focused ESLint and `npm run build`. Tests use an in-memory Firestore
substitute and injected authentication. They do not replace a deployed
Clerk/Firestore integration test.

Manual checks

1. Open the Learn route using a keyboard. Filter Tamil Nadu and Mathematics.
   Expect the historical notified count and a dated TRB citation.
2. Filter Bihar and Mathematics. Expect no matching breakdown, with no
   inferred zero. Reset filters and compare records with matching scopes.
3. Disconnect the network and reload the workspace. Expect an unavailable
   source message and a historical snapshot. Reconnect and retry.
4. Generate a summary, edit it, and confirm export is disabled until reviewed.
   Download and print after review and check citations.
5. Sign in as two different users. Save and restore a draft, upload a
   redacted valid PNG, and confirm the other user cannot retrieve it.
6. Submit a correction as a citizen. As an admin, revise or reject it and
   inspect history. Approve a valid next version and confirm the public
   catalog changes. Try an invalid URL, wrong jurisdiction and stale version.
7. Check mobile and tablet horizontal table scrolling, focus indicators,
   screen-reader labels and live status announcements. Switch language to
   check translated interface headings and the English-content notice.

A local model benchmark on the 81-record seed ran 1,000 filtered searches
and conflict scans in approximately 35 ms. This is not a production
latency measurement. Private uploads and account integration require
deployment testing. Interface headings use the existing English, Hindi,
Bengali and Tamil dictionaries. Official text and remaining labels stay in
English and are marked accordingly.
