# Environmental restoration bond explorer

The explorer is available at `/learn/environmental-restoration-bond-explorer`. It helps readers trace published restoration conditions, monitoring references and bond recommendations. It does not certify compliance, release a bond, submit an application or determine legal rights.

## Data and provenance

`src/features/environmentalRestorationBond/catalog.js` contains the curated catalog. The initial entries cover the [Ruppura mine clearance letter](https://www.tourism.rajasthan.gov.in/content/dam/environment/Env/EC%202021/57261.pdf), [997th Tamil Nadu SEIAA meeting minutes](https://environmentclearance.nic.in/writereaddata/FormB/agenda/0505202630532977997thSEIAAMoMSigned.pdf#page=12) and [29th Coal Mining EAC meeting minutes](https://environmentclearance.nic.in/writereaddata/Form-1A/Minutes/3107202548449884MoMof29thEACMeetingCoalheldon22-23July2025.pdf#page=29). The meeting entries reference earlier clearances and monitoring reports that are not independently indexed. No release order is established by these entries. Document dates are labelled by their meaning. Publication dates and effective periods remain unknown where not established.

Schema version 1 contains `authorities`, `projects`, `sources` and `documents`. Documents reference authority, project and source IDs, related document IDs and an optional previous version ID. Sources retain the document date, optional publication date and checksum, URL, locator, retrieval time and last verification time. Curated checksums are SHA-256 hashes of the downloaded PDF bytes. Compare a newly retrieved file with the recorded checksum during review. An imported JSON file can receive a local SHA-256 checksum when Web Crypto is available; that checksum covers the selected metadata file only.

`engine.js` validates IDs, official HTTPS hosts, dates, references, version chains and periods. Identical IDs with identical content are idempotent. Changed content requires a new document ID and a version linked through `supersedesId`. Related documents must belong to the same project. Downloads include the filtered records, linked source metadata, methodology and disclaimer. Linked records needed to interpret the selected records are included in the normalized bundle.

## Verification and maintenance

Review sources at least every 90 days. Open the primary document, check the page and context, and confirm the authority, dates, project linkage and wording. Check for later notices and actual release orders before indexing a release order. Preserve earlier records and add a new version for changes. Record the actual verification and retrieval timestamps, and update the source locator. Keep publication dates and effective periods unknown until the source establishes them. The allowlist in `engine.js` requires review before adding a new official host.

The source-health endpoint performs bounded, allowlisted GET requests, compares SHA-256 checksums and caches results for five minutes per process. Downloads are limited to 8 MB and five seconds. Changed checksums and overdue reviews are queued for editors when Firestore is available. Unavailable sources require manual review. A matching checksum does not establish that a later notice has not been published. Servers may reject requests or redirects. Checks run on demand when the page is opened or refreshed, with no scheduled monitoring. Metadata previews remain in browser memory and never become curated official records. Clear the preview or leave the page to discard it.

## Editorial review and retention

Readers can flag a curated document using a fixed reason. No free-text evidence, contact details or identity documents are accepted. The API stores a deduplicated document/reason pair in the `environmentalRestorationReviews` Firestore collection. Status changes use a revision check and append an event in its `events` subcollection. Administrators authenticated through the existing Clerk verifier can view the pending queue and record a review decision. A decision does not alter the catalog or file a complaint. Maintainers must independently verify and submit catalog changes through code review.

The deployment needs the existing `FIREBASE_SERVICE_ACCOUNT` configuration for the queue and `CLERK_SECRET_KEY` for editor verification. Without them, the affected operations fail closed. The endpoint uses the shared in-process rate limiter. Operators should apply the deployment's distributed abuse controls where needed. Review records and actor IDs are restricted to backend administration. The feature does not automatically expire these audit records. Operators must apply their approved retention and deletion policy, including the events subcollection, and restrict administrative access.

## Recovery and rollback

For a broken or conflicting source, flag the record, inspect the original authority material and preserve the prior version when correcting it. Do not interpret a recommendation as a release. If the review service is unavailable, readers can still use the bundled catalog and retry later. To roll back a catalog change, revert the reviewed code change while preserving historical source records and the review audit collection. No client-side data migration is required for schema version 1. Plan a versioned migration before changing the schema.

## Verification

Run `npx vitest run src/features/environmentalRestorationBond/engine.test.js src/features/environmentalRestorationBond/Explorer.test.jsx api/_lib/handlers/environmental-restoration-bond.test.js` and `npm run build`.

Manually check the Learn route on a narrow screen and at 200% zoom. Navigate filters, related records and review controls using a keyboard and a screen reader. Confirm that reset restores results, source links identify their page, and recommendations never appear as releases. Disconnect the browser and verify the catalog remains readable with an offline message. Check editor access with and without an authorized session, and verify that a failed review can be retried without duplicate submissions. Test downloads with and without an explicitly included local preview.
