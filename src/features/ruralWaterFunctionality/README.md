# Rural water functionality and repair guide

The Services entry opens `/learn/rural-water-functionality-repair`. Residents can browse published guidance, prepare a private repair follow-up, optionally save a session draft, and export or print a reviewed summary. Site reviewers handle source flags and broad community reports. Administrators with an explicit state or global scope can review reports and verify or withhold source records. No role can submit a government complaint, approve a repair or certify water quality through this tool.

## Sources and scope

- [JJM 2.0 operational guidelines](https://jaljeevanmission.gov.in/sites/default/files/guideline/Operational-Guidelines-JJM-2.pdf) describe village operation and maintenance and the section 3.6.1 assessment and district review flow.
- [JJM 2024 functionality assessment index](https://jaljeevanmission.gov.in/functionality-report-2024) links historical reports. A report year is not a publication date or a current village status.
- [Karnataka 2024 functionality assessment](https://jaljeevanmission.gov.in/sites/default/files/2025-12/FHTC_Karnataka_State%20Report.pdf) section 5.2.6 lists historical district results, including Kolar and Mysuru.
- [Uttar Pradesh JJM](https://jjm.up.gov.in/site/home) links its grievance channel. Confirm the current route on the state site. Other states use national guidance until local sources are verified.

The district selector contains a small indexed set in Uttar Pradesh and Karnataka. Other districts can use the national and state references with local confirmation. The [UP district profiles](https://www.nri.up.gov.in/en/page/district-profiles) and [Karnataka district information](https://revenue.karnataka.gov.in/uploads/media_to_upload1712395448.pdf) provide geographic context. Urban municipal services are outside this rural workflow. No specific village functionality, repair deadline, contact or outcome is inferred.

## Schema and maintenance

`catalog.js` stores stable record and series IDs, predecessor, version, jurisdiction, authority, URL, source locator, publication date when known, verification timestamp and publication state. Add a new ID and increment the version for changes; preserve previous records. The index rejects duplicate IDs, invalid links, cross-jurisdiction records and broken version chains. Review links and applicable updates every 90 days and on a flag. A recently checked historical source remains historical. Update the timestamp only after checking the source and jurisdiction. Keep unpublished dates unknown.

The existing Firestore source-review store uses `ruralWaterFunctionalitySourceReviews` with append-only audit events. `ruralWaterFunctionalityObservations` holds consented district-level reports, status and audit entries. Reports contain only fixed categories, date, district and source ID. A reviewed report remains a community observation. The site does not publish a village finding. Configure `FIREBASE_SERVICE_ACCOUNT` and `CLERK_SECRET_KEY` in the existing deployment. Reviewer metadata must explicitly contain the state name or `*` for global scope. Configure Firestore indexes for the pending status and state query if required by the deployment. Apply retention policies to both collections and audit subcollections. Rate limits are per instance and should be supplemented at the edge.

The optional session draft is stored in browser session storage after a user action. A village label stays local, is omitted from exports by default, and is never sent in a report. Browser session restoration may retain storage. Clear the worksheet and saved draft on shared devices. Report retries use a stable deduplication key. No documents, credentials or identity numbers are accepted.

## QA and rollback

Run `npx vitest run src/features/ruralWaterFunctionality api/_lib/handlers/rural-water-observations.test.js` and `npm run build`. Check keyboard focus, screen-reader status announcements, 200% zoom, narrow screens, print confirmation, storage failure, offline recovery, cross-state review denial and stale sources. Verify an urban selection returns no rural records. Roll back the Services entry, Learn route and both API registrations together. Retain restricted audit records according to policy.
