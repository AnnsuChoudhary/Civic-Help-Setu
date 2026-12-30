# Issue #8137 — Emergency public food safety incident notice and inspection authority tracker

## Workflow and data
The workspace records official notice title/reference, incident category, affected area, issuing authority, publication date, notice status, source URL and a plain-language summary. It supports duplicate detection, source freshness, local review filters and CSV export.

## Public safety boundary
The platform does not test food or determine whether food is safe or unsafe. Follow official recall, inspection and public-health instructions; do not rely on unverified community claims.
An inspection notice, public complaint and official recall are different evidence types. The workspace does not infer contamination, issue a food safety warning or certify that any food is safe.

## Source governance
The tracker stores a local copy of public notice metadata only. It does not ingest FSSAI feeds or make independent safety determinations; all status labels must match the issuing authority's current publication.
Every public summary must link to the original notice and be updated when the issuing authority corrects or withdraws it. Conflicting notices should remain visibly unresolved pending authority clarification.

## Privacy and production requirements
Drafts are local to this browser. Do not add patient, complainant or private individual identities. Production integration needs an official FSSAI/state notice feed, source revision tracking, verified authority accounts, withdrawal propagation and a moderation queue.

## Validation
Automated tests cover strict dates, credential-free HTTPS URLs, duplicate detection, freshness, privacy safeguards, CSV injection protection and workspace interactions. Run the project's lint, test and build commands.
