# Municipal air action plan and ward review

Services and the Learn registry link to `/learn/municipal-air-quality-action-plan`. The workspace shows dated city-plan topics, published stakeholder roles and a private ward review. It does not measure air quality, establish compliance, assign an individual ward’s responsibility or file a complaint.

## Sources and coverage

- [BMC Environment Status Report 2025–26](https://www.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Environment/Docs/BMC%20ENGLISH%20ESR%202025-26.pdf) describes city stakeholders and ward inspection coordination on printed pages 94–96, and monitoring on page 98. The report’s period is historical, even when the link has recently been checked.
- [Delhi Air Pollution Mitigation Plan 2025](https://environment.delhi.gov.in/sites/default/files/environment/circulars-orders/air_pollution_mitigation_plan.pdf) describes proposed measures on pages 1–2. The indexed passages do not identify individual ward owners.
- [BMC ward map](https://portal.mcgm.gov.in/irj/portal/anonymous/BMC-on-Map-Wards-Offices?guest_user=english) is for boundary confirmation. The selectable Mumbai ward names come from the [2017 directory](https://portal.mcgm.gov.in/irj/go/km/docs/documents/HomePage%20Data/CFC/Address%20and%20E-mail%20ID%27s%20of%20Ward%20Assistant%20Commissioner%20%26%20CFC%28Modified%20File%29.pdf); check the current map and office before relying on a ward label. Delhi wards are not indexed.
- [BMC’s city context](https://www.mcgm.gov.in/irj/go/km/docs/documents/Environment/Climate/Mumbai%20Climate%20Action%20Plan.pdf#page=37) describes the Mumbai City and Mumbai Suburban districts. The workspace does not infer ward-to-district mappings.
- [CPCB PRANA](https://prana.cpcb.gov.in/) provides additional city-level progress information. The workspace does not ingest live portal data.

## Maintenance

`catalog.js` defines city, state, district, stable series and record IDs, version and predecessor, source authority, URL, dates, locator and scope. Unknown dates and owners remain null. Add a new record ID and increment the series version to revise a claim; preserve earlier versions. Ingestion rejects duplicate IDs, duplicate topics, invalid dates, cross-jurisdiction links and broken version chains. Check each cited passage and current replacement notices every 90 days or when flagged. Update `checked` only after source review. Record publication dates only when documented. A checked link does not establish that a historical plan remains in force.

The existing Firestore review store uses `municipalAirActionSourceReviews` and append-only event subcollections. Configure `FIREBASE_SERVICE_ACCOUNT` and `CLERK_SECRET_KEY` as for existing review handlers. Only verified administrators scoped to the state or global scope may publish, withhold or inspect audit history. Anonymous flags contain a record ID, revision and fixed reason. Review conflicting sources before publishing a replacement. Rate limits are per instance; use deployment-level protection as well. Apply the project’s retention policy to audit events. No personal case data is stored by this feature.

The worksheet keeps categories and dates in page memory. Switching topics or jurisdictions, clearing, or leaving the page discards it. Download requires explicit confirmation. A resident’s observation and evidence search are self-reported and cannot verify a published outcome. No uploads, credentials or official submissions are supported.

## QA and rollback

Run `npx vitest run src/features/municipalAirActionPlan api/_lib/handlers/municipal-air-action-reviews.test.js` and `npm run build`. Check keyboard focus, screen-reader announcements, 200% zoom, phone widths, unknown wards, stale and conflicting sources, failed review requests and export confirmation. Verify an out-of-scope reviewer cannot act. To roll back, remove the Services link, Learn route and API registration together; retain restricted audit events according to policy.
