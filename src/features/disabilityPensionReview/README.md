# Disability pension review and hearing planner

The Services entry opens `/learn/disability-pension-review-hearing`. This is an informational preparation tool. It cannot book hearings, file appeals, determine entitlement or access pension accounts.

## Sources and scope

- The [Kerala LSGD pension page](https://lsgkerala.gov.in/en/welfarepension/ipcp) identifies a district collector route for beneficiary-list appeals. Its publication and effective dates were not established.
- [Kerala Gazette 2573, section 4.3](https://principaldirectorate.lsgkerala.gov.in/sites/default/files/2024-08/RTS_LSGD_2024_August.pdf#page=53), published 7 August 2024, identifies the appellate authority for the disability pension service in the service-delivery schedule. This is a separate context from a beneficiary-list appeal.
- Both sources were checked on 29 December 2026. These are statewide references, not district notices. No hearing dates, deadlines, contacts or case outcomes are inferred. Other states have no verified records in this catalog.
- Kerala district names follow the [state ePOS directory](https://epos.kerala.gov.in/index.jsp). A selected district narrows the jurisdiction but does not establish that a particular notice or hearing exists.

## Schema and review

`catalog.js` contains stable IDs, versions, predecessor links, state and jurisdiction, a route type, issuing authority, and source URL, title and dates. Unknown dates are null. Validate the host, dates and jurisdiction before adding a record. Duplicate IDs or route versions are withheld by the index. Add a new ID and increment the version with a predecessor link for changed guidance, retaining the old version for audit. Review the original authority publication and applicable scope before changing any claim. Recheck at least every 90 days and when a correction is reported.

The source review endpoint uses the shared checklist review store and Firestore collection `disabilityPensionReviewSources`. Anonymous flags contain only a catalog ID, version, revision and fixed reason. Authorized administrators scoped to Kerala can verify or withhold a source and inspect its bounded audit history. Revisions and transactional events make retries safe. Content changes invalidate prior review digests. Changed, conflicting, broken, stale and withheld sources do not show guidance as current. Configure `FIREBASE_SERVICE_ACCOUNT` and `CLERK_SECRET_KEY` using the existing deployment setup. Without the service, the page labels review status unavailable and retains dated source links. Apply the deployment's retention policy to review records and event subcollections. Rate limits are per instance and should be supplemented by edge controls.

## Private preparation

The user may record notice and activity dates, optional access preferences, and a hearing date or time only after checking with the issuing office. These are self-reported events, not official bookings. The checklist describes preparation tasks and does not assert mandatory documents. No names, identifiers, documents, medical details or free-text notes are requested. State is held in memory and cleared on navigation or when the jurisdiction changes. A user-confirmed text download contains the selected jurisdiction, local dates, preferences and source references. The user can clear the plan at any time.

## Verification and rollback

Run `npx vitest run src/features/disabilityPensionReview api/_lib/handlers/disability-pension-review-sources.test.js` and `npm run build`. Manually check keyboard navigation, focus indicators, screen-reader announcements, zoom and narrow-screen layout. Select Kerala and a district, then switch to an unsupported state, test invalid dates, record an access plan, confirm a hearing only after contacting the office, and verify download confirmation and clearing. Test offline, a failed review lookup, and an out-of-scope reviewer. To roll back, remove the route and Services entry and revert the API registration. Retain restricted audit events according to policy.
