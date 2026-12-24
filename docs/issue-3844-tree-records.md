# Tree permission and planting records (#3844)

Visit /public-tree-permission-guide. Select the state, district and exact project in the record explorer. Its choices are independent of the free-form guide below. The accessible project list contains all records without a map request. Optional OpenStreetMap links search only the public locality. They cannot identify a permitted tree or prove a site boundary.

## Catalogue maintenance

The environmental records maintainer owns src/components/treeRecords/catalog.js. Sources checked on 2026-12-23 cover selected historical documents. No current validity, completed planting, survival rate, project-specific inspection finding or legal conclusion is implied.

- [Kothnur depot planting plan, page 4](https://site.bbmp.gov.in/departmentwebsites/Forest%20Department/forest/Compensatory%20Plantation%20Plan%20for%20Kothnur%20Depot%20entry%20line.pdf#page=4) describes 33 approved removals and a 330-plant proposal. Compare the cited 8 April 2021 order with the 9 April memorandum in the index. Keep the discrepancy visible until their relationship is confirmed.
- [BBMP Forest Department downloads](https://site.bbmp.gov.in/departmentwebsites/Forest%20Department/downloads.html) lists the Kadugodi memorandum and a field inspection report. Verify project, site, agency, batch and inspection date before linking an outcome. Missing counts remain unknown.
- [Dwarka Form E, page 63](https://iiccl.dpiit.gov.in/annual-reports/report-rep/download/ECC_Dwarka_EC_Compliance_Report_Apr-Sep_2018.pdf#page=63) describes 1,739 listed trees and 17,390 compensatory plantings. The 90-day condition is specific to this order. Do not infer a start date from the report period, combine different orders or apply this ratio elsewhere.

Recheck at least every 90 days and after corrections. Verify the issuing authority and source host, preserve IDs, increment revision when content changes and retain earlier records in Git. Update the check date after verifying each record. Null dates remain unknown. Use the separate plantation survival registry for evidence of survival only after verifying the batch match.

## Private drafts and review

Once loaded the explorer works offline. Memory clears when changing project, account or page. Download a schema-1 JSON draft to resume on the same project. Changed sources reset the checklist and review stage. Drafts contain private notes in plain text. Summary files include the citizen observation and citations but exclude private notes. Delete downloaded copies separately. Personal-data screening is best effort.

POST /api/tree-record-reviews accepts only consent, project ID, revision, topic and reason. Identical flags share one transaction key per revision. They do not count distinct people. No observations, coordinates or notes enter the queue. The rate limit is per function instance. No agency submission occurs.

Configure FIREBASE_SERVICE_ACCOUNT and CLERK_SECRET_KEY in the server environment. Deny direct client access to treeRecordReviews. Require a live Clerk administrator session for GET and PATCH. Review source references under Administrator review, then choose needs-correction, dismissed or unresolved. Decisions record reviewer ID and time. Publish changes separately through reviewed catalogue edits. Use restricted retention and logging policies for staff records.

## Verification

Run npm test -- treeRecords tree-record-reviews TreePermissionGuide treePlantationSurvival and npm run build. Test district ambiguity, unavailable sources, changed drafts, failed reports and private-note exclusion. Use keyboard-only selection, switch language while offline and check 360, 768 and 1280 pixel widths. In staging, test live administrator access, rejection of unauthorised requests and concurrent duplicate submissions.
