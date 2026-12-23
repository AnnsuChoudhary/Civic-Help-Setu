# Fair price shop disclosure monitor (#3847)

Open /pds-shops or /fair-price-shops. Use the existing location filters and explicitly select an FPS code in the district tree or equivalent list. The tree shows administrative relationships only. It never estimates coordinates or requests device location. The board contains six directory examples across four states. They are starting points for verification, not a live registry.

## Provenance and update ownership

The PDS maintainer reviews the source links in src/components/pds/monitor/model.js and the dated directory records in src/data/pdsShops.js at least every 30 days and after corrections. Confirm district, shop code, operator, effective period and source before changing the directory through a reviewed pull request. Never infer that an old entry is still assigned. The 30-day freshness threshold is a product warning only.

- NFSA state contacts and grievance directories for [Delhi](https://nfsa.gov.in/State/DL), [Karnataka](https://nfsa.gov.in/State/KA), [Maharashtra](https://nfsa.gov.in/State/MH) and [Uttar Pradesh](https://nfsa.gov.in/State/UP).
- [Delhi distribution dashboard](https://epos.delhi.gov.in/) showed December 2026 at the 2026-12-23 check. The [Delhi appeal order](https://fsd.delhi.gov.in/sites/default/files/FS/circulars-orders/appeal_no_062022.pdf) is a separate example of relinking. It does not establish changes at the displayed shops.
- Maharashtra publishes [district FPS details](https://mahaepos.gov.in/dfso_fps_details) and a [month and year lookup](https://www.mahaepos.gov.in/FPS_Stock.jsp). No shop-level inventory or current dealer change is assumed. Verify the period on the portal before recording a comparison.

## Privacy and moderation

Only the user's device holds the private notes, checklist and self-reported status. The page works after loading if connectivity drops. Download the unencrypted JSON before changing shop or service. Reopen it locally for the same shop. A changed source resets checks. Clear the form and delete downloads separately. Plain-text summaries are also private. Identifier screening is best effort.

POST /api/pds-review accepts only a listed shop ID, month, category, reason and consent. A transaction groups repeated signals under the same key, including after review. A signal is not an individual case or an official grievance. No private notes or credentials are requested. The older observation form is a separate workflow.

Configure FIREBASE_SERVICE_ACCOUNT and CLERK_SECRET_KEY server-side. Keep pdsMonitorReviews inaccessible to direct clients. Signed-in Clerk admins use Load disclosure queue in the admin PDS section. GET and PATCH verify an active session and current admin metadata. Compare records against the dated source. Confirm, reject or leave unresolved. Each decision stores the reviewer ID and timestamp and cannot mutate public records. Review unresolved reports separately before editing the catalogue. Apply deployment retention controls to the restricted collection and avoid logging bodies. Rate limiting is per server instance.

## Checks

Run `npm test -- PdsMonitor pds-review FairPriceShopBoard pdsShopService pds-observations PdsObservationQueue` and `npm run build`. Test the Karnataka ambiguity and failed lookup fixtures, switch language, select mismatched months, restore a draft and verify private notes never reach the review API. In staging verify duplicate suppression, anonymous denial of queue access, active administrator access, and a single recorded decision under concurrent requests.
