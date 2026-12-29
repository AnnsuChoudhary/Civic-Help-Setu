# State forest rights claim journey

Services and the Learn registry link to `/learn/state-forest-rights-claim-journey`. This focused workspace complements the existing Gram Sabha documentation guide and hearing workspace. It provides preparation guidance and a local activity history. It cannot file or decide claims, check live status, or provide legal advice.

## Sources and scope

- The [Ministry of Tribal Affairs Act, Rules and Guidelines](https://tribal.nic.in/downloads/acts-and-rules/FRARulesBook.pdf) is the national reference for section 6 and Rules 11, 12A, 13, 14 and 15. The Act describes decision or resolution dates for petitions. Confirm dates and the applicable process promptly with the authority or qualified legal aid.
- The [Maharashtra Governor's assessment](https://tribal.maharashtra.gov.in/Site/Upload/GR/Administrative%20Report%2020-21%20Final%2017092024.pdf#page=3) describes the Scheduled Area appeal amendment and corrigendum in 2020. Confirm the current notification, corrigenda and area coverage before relying on it. The report is not the notification itself.
- [Maharashtra](https://plan.maharashtra.gov.in/en/36-districts/) and [Odisha](https://odisha.gov.in/en/about-us/districts) district directories supply indexed district names. They do not establish local claim rules or Scheduled Area status. Other districts and states use the national reference and require local confirmation.

Sources were checked on 29 December 2026. The index contains no live claims or district-specific decisions. A district selection never determines Scheduled Area status. Evidence categories are examples to discuss and do not require a particular document. No deadlines are calculated from a user-entered date.

## Maintenance and review

`catalog.js` stores source authority, jurisdiction, locator, publication and effective dates when known, check date, stable ID, series and predecessor version. Unknown dates are null. Add a new ID and increment the version for changes, preserving the predecessor. The index rejects duplicate IDs, broken chains and ambiguous versions. Review primary sources and state corrigenda at least every 90 days or on a correction report. Update the check date only after verification. Stale, conflicting, changed or unavailable guidance is withheld until reviewed.

The existing checklist review store records revisions and append-only audit events in `stateForestRightsSourceReviews`. Anonymous flags contain only an ID, revision and fixed category. Administrators must be authenticated and scoped to the record's state, or have global scope, to verify, withhold or inspect history. Configure `FIREBASE_SERVICE_ACCOUNT` and `CLERK_SECRET_KEY` in the existing deployment. Review storage failure leaves the dated bundled references visible with an unavailable review status. Apply deployment retention rules to the collection and event subcollections. Rate limits are per instance and should be supplemented by edge controls.

## Privacy and QA

No document uploads, names, identity numbers, exact locations or free-text case notes are collected. Selections and dates stay in memory until navigation or clearing. A text export requires explicit confirmation. No official application or appeal is submitted.

Run `npx vitest run src/features/stateForestRightsJourney api/_lib/handlers/state-forest-rights-reviews.test.js` and `npm run build`. Manually check keyboard focus, screen-reader announcements, zoom and mobile layout. Try an unindexed district, a missing acknowledgement, a conflicting source, and an out-of-scope reviewer. Compare a Maharashtra DLC decision with Scheduled Area status confirmed and unknown. Verify the export and clear controls. Roll back the route, Services link and API registration together; retain restricted audit events according to policy.
