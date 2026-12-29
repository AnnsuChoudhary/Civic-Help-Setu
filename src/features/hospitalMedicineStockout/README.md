# Hospital medicine stock and procurement (#5803)

The Services entry opens a public register, a private planning worksheet and a
source reference list. This is an information and preparation tool. It has no
connection to a hospital inventory system and cannot confirm stock, recommend
medication, certify a batch or submit a procurement request. Confirm current
availability with the hospital pharmacy.

## Scope and ownership

The initial configurable authority is Rajasthan Medical Services Corporation
Limited (RMSCL). National NLEM references identify the listed formulations only.
They do not establish availability in Rajasthan or at a particular facility.
Other states and formulations are not covered until maintainers verify and add
their authority, jurisdiction, source hosts and reference entries.

Citizens search public records, inspect linked documents and versions, flag a
source issue and optionally prepare an estimate. A flag is not a government
complaint. Administrators with a verified Clerk role and matching jurisdiction
review flags and publish source transcriptions. The API checks the role and
scope independently of the interface. A wildcard administrator may review all
configured jurisdictions. Administrators must check the original document,
scope, dates, quantities, units and links before attesting. They can mark a
record withdrawn, conflicting or incomplete without deleting earlier versions.
No action here changes a government record.

## Data contract

The canonical schema and validation are in `model.js`, with the authority,
medicine and source registry in `catalog.js`. Each series has a stable SHA-256
ID derived from authority, state, district, municipality, public facility code,
medicine, record kind and public document reference. A series identity cannot
be changed by editing a version. Use a new series for a different identity.
Records carry the source title and URL, publication, effective and optional
expiry dates, review date and timestamp, status, optional public batch,
quantity and linked record ID. Stock records also carry the observation date.
Quality dispositions are transcribed only when the source states them.

An order can be linked from a receipt, a receipt from a quality record, and
either a receipt or quality record from a stock snapshot. Notices may link to
those records. Links must match the full jurisdiction, facility and medicine;
batch references must agree when both are present. Missing links remain unknown.
Versions are immutable under `hospitalMedicineHeads/{id}/versions/{version}`.
The head is updated in a Firestore transaction. Audit metadata holds a hashed
reviewer ID and timestamp in the version document and is not returned publicly.
Source flags and their review events live in `hospitalMedicineFlags`. Duplicate
flags and repeated identical writes are safe. Only the server uses the Admin
SDK. Existing deny-by-default Firestore rules protect these collections from
direct client access.

## Source maintenance

The reference list links to the [CDSCO NLEM](https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2018/UploadConsumer/nlem2022.pdf),
[RMSCL supply information](https://rmsc.health.rajasthan.gov.in/content/raj/medical/rajasthan-medical-services-corporation-ltd-/en/services/Supply.html)
and [RMSCL quality control](https://rmsc.health.rajasthan.gov.in/content/raj/medical/rajasthan-medical-services-corporation-ltd-/en/services/QC.html).
These general pages cannot substantiate a specific hospital stock quantity.
Editors must use the primary public document for each published record.
Publication dates that are not known must remain unavailable. A published
record requires publication and effective dates. Source URLs are restricted
to configured official hosts and limited query parameters.

Review sources at least every 90 days and when a flag is received. Stock
observations older than 30 days are marked stale even after a recent source
check. These are editorial thresholds, not official rules. Reviewers should
inspect changed or unavailable pages manually, record a new version and mark
conflicts or withdrawals explicitly. The app does not automatically fetch or
authenticate government documents. There are no seeded hospital stock claims
or live feeds. Until an authorized editor records a sourced notice, the
register is empty. Source flags do not automatically change public records.

## Privacy and planning

The worksheet accepts a medicine, whole stock units, a daily usage estimate
and an observation date. It assumes constant use and no deliveries. It does
not infer patient demand or recommend treatment. Dates more than 30 days old,
future dates and nonpositive daily use cannot produce an estimate. The
seven-day warning is a planning prompt, not an official threshold.

Drafts stay in memory by default. Opting in stores only worksheet figures and
optional public source metadata in browser session storage. Clear draft or
disable the option to remove it. No patient names, credentials, identity
numbers or medical files are requested. Download and print are explicit
actions; review exported content before sharing. Search terms are sent in a
request body, not a URL. Public flags contain only a record ID and reason.
Rate limits are per server instance, following the shared API limiter.

## Operations and QA

Configure the existing Clerk server key and Firebase Admin service account
for editorial writes and persistent reads. No new client credentials are
needed. The register shows an unavailable state if the store is not configured.
No migration is required for the new collections. Before rollback, disable
the route and retain the version and review collections under the deployment's
retention policy. Do not delete audit history as a routine correction.

For release QA, check the Services link at phone and desktop widths, keyboard
focus and screen-reader labels, English and Hindi explanations, empty and
offline states, retry, source links and version comparison. Check that a
citizen cannot publish or review, an out-of-scope administrator is rejected,
and a repeated save does not create a duplicate. Check that a stale snapshot
cannot be treated as live stock, and inspect print and text exports without
entering personal information. Test with an isolated Firebase environment
before enabling editorial access in production.
