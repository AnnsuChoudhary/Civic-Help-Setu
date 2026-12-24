# Traffic e-challan evidence review · #4319

## Before implementation

App.jsx maps /traffic-echallan-workspace, /echallan-dispute and /traffic-fine-contest to TrafficChallanWorkspace. Rule167AAuditorCard and ChallanDefectAnalyzerCard score potential defects. TrafficChallanDrafterModal generates petitions and trafficChallanStorage persists cases. None combines a private receipt and signage inventory with a reviewed, jurisdiction-specific directory. Do not read, score or migrate those cases.

Drivers, vehicle owners and helpers enter from the traffic workspace or Learn, select the issuing jurisdiction, compare dates, record what evidence is available and check payment and court status. They review a neutral request, download a private checklist and follow an external official link themselves. No lookup, adjudication, payment or filing. Moderators handle directory corrections only.

## Authority and provenance

The Learn route is /learn/traffic-echallan-review. The directory covers Delhi Traffic Police, Maharashtra and Tamil Nadu. For other issuers consult the authority on the original notice. Never substitute an adjacent jurisdiction.

- [MoRTH grievance directory](https://echallan.parivahan.gov.in/gsticket/) points Delhi Traffic Police cases to [Delhi Traffic Police](https://traffic.delhipolice.gov.in/) and MH and TN to [NextGen](https://echallan.parivahan.nic.in/grievance). Confirm the issuer before leaving the app.
- The [pending transaction service](https://echallan.parivahan.gov.in/payment-verification) applies to payments on that service. Follow the original payment authority for other receipts.
- The [Virtual Courts FAQ](https://vcourts.gov.in/virtualcourt/faq.php/view_agree.php) describes the contest option on [listed cases](https://vcourts.gov.in/virtualcourt/). Consult the assigned court for other matters.

Publication dates are unknown. No fee, deadline, outcome or eligibility is inferred. Explanations and translated labels are unofficial. Directory maintainers should verify the links, destination, issuer, original wording and jurisdiction every 30 days for payment and grievance links and 60 days for court guidance. Record the actual UTC check date and reason in Git. Do not extend freshness by approving a correction alone.

## Source review

The version 1 catalogue in src/features/challanReview/catalog.js keys each record by issuer and topic. Add the jurisdiction, destination and authority mappings together. Confirm routing explicitly before extending the Delhi or NextGen choices. Validate same-area references and run the catalogue tests. Identical imports collapse and conflicts stop ingestion.

GET /api/traffic-echallan-review reads directory status only. Bundled sources start approved at revision zero when Firestore is available. A public correction sends a fixed reason, source ID, revision and report action. Anonymous reports remain unverified. The server limits writes per client to 12 per minute per running instance. Add edge limits for distributed traffic.

Admins use the review queue to investigate the original source. Reject unsupported reports with a reason or request revision and keep the record flagged until a corrected catalogue patch is deployed. Approve after checking the patch. Retirement is terminal. Refresh on conflicting revisions. The handler verifies Clerk admin role and matching jurisdiction or global scope using the existing approval actor verifier. That verifier defaults an unset admin jurisdiction to global. Assign explicit scopes when provisioning restricted admins.

Firestore Admin transactions update challanSourceReviews/{id} and append events/{revision} with time, actor, reason and source snapshot. Keep direct Firestore access private. Do not enter personal evidence in moderation notes. Retain the audit history for maintainers. No migration of existing cases. Roll back by reverting the feature commit, retaining restricted audit records.

## Privacy and manual verification

1. Open the existing traffic workspace and follow the evidence link. Tab through filters and reset. Expect visible focus, an announced count, deterministic ordering and an empty message for unmatched words.
2. Select Maharashtra. Compare a notice dated before an incident, pending payment and a referred case. Expect separate conflict, transaction and court guidance. Switch to Delhi and confirm an independent checklist.
3. Try a malformed PNG then a redacted PNG under 2 MB and up to 3000 pixels per side. Only a decoded, redrawn preview should appear. Original files and visible faces, plates and text are unaffected. Check network traffic for absence of case information.
4. Review and download. Change a field and confirm download is disabled. Clear and restore a matching version 1 JSON file up to 16 KiB. Expect fresh references, no imported approval and no image. Downloads remain readable on disk until deleted. The text guard cannot catch all identifying information.
5. Simulate partial, offline and failed review responses. Expect unverified labels and continued checklist access after page load. Test live Clerk and Firestore in staging with a restricted admin, concurrent decisions and an unauthorized user.
6. Run Vitest for challanReview, trafficChallan services and components, TrafficChallanWorkspace, LearnRoutes, serviceSearchAliases and OfficialSourceFreshnessBadge. On base 933bd760a, 45 tests in 13 suites passed. The diagnostic build measured 7.60 kB gzip for the lazy JS chunk excluding shared dependencies. Both upstream and the feature fail parsing InterStateAddressChangeChecklist.jsx line 11. Only the isolated diagnostic copy corrected that apostrophe. Repeat the production build after upstream repairs it.
7. Chrome checks at 360, 768 and 1280 pixels with simulated reviews showed no workspace overflow or scoped axe violations after restoration. Repeat with keyboard input and a screen reader before release.
