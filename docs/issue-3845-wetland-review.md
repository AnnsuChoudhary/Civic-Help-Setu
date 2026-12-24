# Wetland boundary review (#3845)

Open /waterbody-restoration or /waterbody-tracker. The wetland panel is independent of the existing restoration observations. Select a state, district and inventory entry. The text list works without downloading any maps. Official map and location links open only on request. Compare the date, scale, name and applicable notification with the authority. The tool neither delineates boundaries nor determines encroachment, representation rights or compensation.

## Coverage and source checks

The waterbody content maintainer owns src/components/wetlands/catalog.js. Public sources checked on 2026-12-23 include the Wetlands of India inventory and the following authority documents.

- Kerala, Kollam — [Ashtamudi inventory](https://indianwetlands.in/view-wetland/?profile=MTI4NA%3D%3D) and [state location map](https://www.swak.kerala.gov.in/images/pdf/wetland-notifications/2.Ashtamudi.pdf#page=16)
- Kerala, Kollam — [Sasthamkotta inventory](https://indianwetlands.in/view-wetland/?profile=MTI4Mg%3D%3D) and [state brief](https://www.swak.kerala.gov.in/images/pdf/wetland-notifications/17.Sasthamkotta-Lake.pdf)
- Tamil Nadu, Chennai — [Pallikaranai inventory](https://indianwetlands.in/view-wetland/?profile=MjA1Mg%3D%3D) and [location record](https://tnswa.tn.gov.in/pdf/ris_document/Pallikaranai%20Marsh%20Reserve%20Forest.pdf#page=3)

Review quarterly and after authority changes. Preserve IDs, check host allowlists and district mappings, increment revision for new source content, and retain previous versions in Git. Update the check date only after verification. Unknown validity dates stay null. The shared consultation freshness logic marks checks aging after 90 days and stale after 180. Restoring a changed record resets the comparison and checklist. Test new states with their own allowed authority hosts.

## Private data and moderation

No GPS request, file upload or automatic draft persistence. Decimal coordinate pairs are optional. Range checks cannot validate a location. Changing site, account or page clears in-memory observations. The unencrypted schema-1 local draft includes coordinates and notes. Delete downloaded files separately. The summary excludes both. Screening cannot catch every identifier. Keep sensitive habitat locations private.

The moderator request carries only site ID, revision, topic, reason and consent. It never sends private text, point, observation date or checklist. Failed requests are not retried automatically. The Firestore document key groups identical requests for one source revision even after review. It does not count individuals. A new source revision permits a fresh review.

Configure FIREBASE_SERVICE_ACCOUNT and CLERK_SECRET_KEY server-side. Deny direct clients access to wetlandSourceReviews. Check hosting logs and set a retention policy for review records and reviewer IDs. The in-memory request limiter is per instance. GET and PATCH check active Clerk sessions and administrator metadata. In the administrator panel compare the linked sources, record a decision and send required catalogue edits through code review. No moderation decision changes the official map or constitutes government filing.

## Verification

Run npm test -- src/components/wetlands wetland-reviews waterbodyRestoration and npm run build. Test both Kollam records and Chennai, a failed lookup, a changed source draft, duplicate review requests, and invalid coordinates. With a keyboard select locations, switch languages offline and inspect exports. Check mobile, tablet and desktop layouts. Staging should verify denial of anonymous reviewer access, authenticated queue loading and concurrent decision rejection using live Clerk and Firestore.
