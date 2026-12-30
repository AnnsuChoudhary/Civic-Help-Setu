# Public works contractor safety register

The register links published incident, inspection, corrective action, closure
and violation records. It does not inspect sites, determine liability, certify
safety, submit government complaints or rank contractors. For immediate danger,
move to safety and contact local emergency services.

## Journeys and permissions

- Residents search the loaded authority records by location, authority, type
  and source status. Open the primary document and linked versions to verify
  context. A repeat finding is shown only when an authority document explicitly
  states it and links to an earlier finding. Multiple incident references are
  a count of loaded records, not a conclusion about a contractor.
- Residents can prepare a broad, structured observation, review it and consent
  to site review. No name, precise address, attachment or narrative is requested.
  A source flag contains only a record ID and a reason. Neither action files an
  official complaint. The optional session draft stays in the browser tab and
  can be cleared. Printing and downloading are user initiated.
- A scoped site reviewer can publish or reject a community observation and
  resolve or reject a source flag. Reviewed observations remain unverified
  community observations. Resolving a flag does not alter an authority record.
- A scoped administrator checks the public document and publishes a structured
  record. The existing Clerk admin role serves both reviewer and publisher
  journeys. Access requires an explicit jurisdiction in Clerk public metadata
  matching the state, full jurisdiction, or an explicit global `*` scope.
  The server checks the active session, role and scope for every privileged
  operation. Citizens cannot publish findings.

## Sources and schema

The reference catalog in `catalog.js` links the
[CPWD EPC safety code](https://cpwd.gov.in/Publication/GCC_EPC_Contracts_2019.pdf),
[CPWD Works Manual procedures](https://www.cpwd.gov.in/Publication/SOP_for_CPWD_Works_Manual_2022_13122022.pdf),
[Delhi PWD](https://pwd.delhi.gov.in/), and
[central OSH rules](https://www.labour.gov.in/static/uploads/2026/05/ee246f790cad0b8e99c3828f34fa09a6.pdf).
The directory also links the [Delhi PWD website](https://pwd.delhi.gov.in/)
and [CPGRAMS](https://pgportal.gov.in/) with their scope cautions.
These are reference material, not evidence of a specific incident or proof
that a central rule applies to every worksite. The 2019 and 2022 documents
are historical references. Confirm current contract terms and jurisdiction.
Publication dates are left unavailable when not established.

No incident dataset is fabricated. Administrators add records only from
public authority documents. The schema in `model.js` requires authority,
state and optional district/municipality, public document, contract and
incident codes, kind, category, published measure, source URL, publication
date, status and version. An optional contractor code must itself be public.
Only approved HTTPS authority hosts are accepted. A host match alone does
not verify document contents. The publisher must check the actual document.
Unknown measures and effective dates remain explicitly unavailable.

Records are immutable in `contractorSafetyRecords`. The
`contractorSafetyHeads` pointer identifies the latest version in a series.
Version updates must link the previous head and retain the same scope,
contract, document, kind, incident and contractor codes. Corrective actions
and closures link to the same incident. A repeat finding links a distinct
incident with the same public contractor code and jurisdiction. Conflicting,
withdrawn, incomplete and superseded records remain visible with status
labels. The server records verification timestamps and hashed actor IDs in
revision event subcollections.

Observations and source flags use `contractorSafetyObservations`. A
deterministic digest deduplicates submissions; review transitions and event
writes occur in a transaction. Source flags cannot be published as observations.
The API returns only selected public fields. Rate limits are per function
instance; configure a shared gateway limit for production abuse protection.
No private documents or identity fields are accepted.

## Maintenance and operations

The feature maintainer owns the source allowlist and catalog. Review reference
links at least every 90 days and after relevant notices change. Record the
actual check date and preserve historical context. For a disputed record,
review its source, publish a new version or a withdrawn/conflicting status,
then resolve the flag. Do not turn a community report into an official finding.
Keep audit events under the deployment's retention policy. There is no
automatic retention deletion or live source monitoring. Review stored public
records and pending reports under that policy.

The feature uses the existing Firestore Admin and Clerk configuration.
Without either service, reads or privileged writes fail safely. Validate
permissions and transaction behaviour in a configured test deployment before
release. To roll back, revert the route and feature release and retain the
collections and audit events for review. Do not delete audit history as part
of a rollback.

## Manual QA

- Open Services, then the contractor safety register. Check the empty state
  with an unseeded database and retry after a network interruption.
- Use Tab and Shift+Tab at phone and desktop widths. Confirm visible focus,
  labelled controls, progress announcements and readable print output.
- Prepare an observation, reject an invalid date, restore an opt-in draft,
  clear it and submit only after consent. Confirm the report stays pending
  until reviewed and never appears as an authority finding.
- With scoped test administrators, publish a synthetic test document in a
  non-production environment. Check duplicate retries, an out-of-scope
  denial, a linked correction and a superseded version. Flag a source and
  resolve it without publishing the flag.
- Inspect stale, incomplete and conflicting records and export the filtered
  public summary with its source links. Load additional pages before assuming
  the search covers the complete register.
