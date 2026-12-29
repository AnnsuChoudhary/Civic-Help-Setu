# District renewable energy disclosures (#5802)

The Services link opens a public-source explorer and a private follow-up
worksheet. Residents can filter records, inspect source versions, flag a
source issue and prepare a printable or downloadable summary. The worksheet
does not send an application or complaint. It has no connection to live meters.

## Coverage and boundaries

The initial catalogue includes selected BMC reports, an ANERT tender and a
Pazhayannur audit entry. These are examples of published records, not a
complete national inventory. The BMC report describes historical installed
capacity and calculates annual generation using assumptions. The ANERT
document describes proposed tender scope. The audit entry describes a proposal
and missing completion documentation at the time of the audit. None establishes
present operation, actual metered output or completion of maintenance.
Districts and publication dates remain unavailable when the source does not
identify them. The authority and locality filters follow the source scope.

The [BMC Climate Budget Report](https://mcap.mcgm.gov.in/wp-content/uploads/2025/06/English_CB-Report-2025-26_digital.pdf#page=141),
[ANERT tender](https://anert.gov.in/sites/default/files/inline-files/Solar_City_71_sites_0.pdf#page=32)
and [Pazhayannur audit report](https://pazhayannurpanchayat.lsgkerala.gov.in/en/node/38)
are the primary documents. Each record identifies its relevant section.
Source dates have day precision. The ANERT document contains differing
reference numbers on its cover and an interior page; confirm the reference
with ANERT. A document date is distinct from a publication date. Source titles
and descriptions retain their original language.

## Data and review

The versioned schema and authority host allowlist live in `catalog.js` and
`engine.js`. Stable IDs identify a public record. Add a new sequential
version when the source changes, retain earlier versions and preserve scope.
The importer rejects invalid dates, mismatched authorities and jurisdictions,
invalid units, conflicting IDs and gaps in version history. Exact duplicate
deliveries are ignored. Keep source calculations separate from measured output
and proposed capacity separate from installed capacity.

Maintainers own catalogue updates. Check primary documents and their scope
before changing a version, and review at least every 90 days or when a flag
arrives. That interval is an editorial threshold, not a government deadline.
The source review endpoint stores revisions and timestamped audit events in
`districtRenewableDisclosureReviews` using the shared Firestore review store.
The existing server-only Firestore access rules deny direct client access.
Anonymous flags contain only a record ID, version, reason and revision.
An authenticated administrator in the matching jurisdiction can confirm a
source or withhold it for correction. Review history is restricted to those
administrators. A flag is not an official finding or a complaint.

Review availability requires the existing Firebase Admin and Clerk server
configuration. When review storage is unavailable, the explorer hides
source-derived figures and offers retry. Public source links and the local
worksheet remain available. Source verification is manual. There is no
automated government feed or independent authentication of documents.

## Privacy and recovery

The worksheet collects a record choice, checklist, optional reminder and
categorical dated events. It requests no personal identifiers, credentials,
documents or free-text case notes. Drafts stay in memory unless the user
opts into browser session storage. Clear draft removes that copy. Exports
require an explicit action and contain the source, review status and local
events. Review before sharing. The browser may disable session storage, in
which case the worksheet continues in memory.

For a correction, verify the source, add a version in the catalogue, run the
tests and deploy. Reviewers should withhold uncertain records until the source
is resolved. Preserve review events and prior catalogue versions. No migration
is required for the new collection. To roll back, disable the route and retain
the review history under the deployment's retention policy.

## Manual QA

- On a narrow screen, use the Services link, filter by state and district,
  reset and page through results. Unknown districts should remain unknown.
- Use only the keyboard and a screen reader to navigate filters, source links,
  review messages, the three follow-up steps and print controls.
- Check English and Hindi explanations, original source titles, and the
  distinction between proposed and reported installed capacity.
- Disconnect the network or disable review storage. Figures should be hidden
  until review is available, while the local worksheet remains usable.
- In an isolated test environment, flag a source, verify that figures are
  withheld, and check the authorized review history and jurisdiction checks.
- Print and download a summary and confirm it contains no personal details.
