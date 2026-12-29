# Municipal construction debris tracker

## Scope and journeys

Residents select a state, district and municipality to find relevant public references. National guidance remains visible across states. Select a record and a permit, pickup or possible dumping pathway, check optional preparation prompts and record personal milestones. Review the summary before printing or downloading. A milestone records the user's action only. The tool does not book pickups, issue permits, determine violations or file complaints.

Residents may send a broad, consented observation for site review without a narrative or address. Reviewers with a scoped Clerk administrator account can review observations and source flags. A reviewed observation remains a community observation. Administrators can verify or withhold source guidance and inspect its audit history. Official decisions and complaints must be handled through the linked authority's own channels.

## Sources and ownership

The catalog in `catalog.js` records the issuing authority, geographic scope, title, source URL, publication/effective dates where known, and day-precision verification timestamp. It includes the [2025 national rules](https://cpcb.nic.in/uploads/hwmd/C%26D_rules_2025.pdf), [MCD feedback](https://mcdonline.nic.in/portal/feedback), a [2023 MCD circular](https://mcdonline.nic.in/portal/downloadFile/circular_reg._complaints_lodged_on_mcd_311_app_230824113534834.pdf), a [historical Mumbai circular](https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/EODB%20Circulars%20%26%20Notifications/6.%20SWM%20Department/C_D_3957.pdf) and [Haryana board district information](https://hspcb.gov.in/uploads/pages/cd21_66b5bccc7c320.pdf). Coverage is incomplete. Historical documents do not establish current permit rules or live service availability.

The feature maintainer checks links, document changes, jurisdiction, dates and wording at least every 90 days and after a new notice. Check the original document before changing guidance. Preserve previous source versions in the record's history, increment the version and retain stable IDs. Invalid or conflicting IDs are withheld by ingestion. A changed digest invalidates earlier review decisions until reviewed. Unknown dates stay null. A verified link does not confirm a current permit, operator or outcome.

## Data and operations

`engine.js` validates source hosts, dates, authority references, versions and private milestone transitions. It filters national and matching local records, sorts deterministically and paginates. Source states distinguish historical, stale, incomplete, conflicting, withheld and unverified material. The 90-day threshold is a site review reminder, not a legal expiry.

The API uses the shared municipal source-review store and separate Firestore observation documents and event subcollections. Writes use transactions and stable observation keys based on locality, category and day. Site review is restricted to active Clerk sessions with admin role and a matching public-metadata jurisdiction, or an explicitly assigned `*` scope. The server enforces scope independently of the UI. Configure the existing Firebase Admin and Clerk server credentials and restricted administrator metadata before enabling reviews. Requests fail closed when those services are unavailable. The existing in-process rate limiter is an additional guard and should be backed by deployment-level rate limiting.

Private plans remain in memory unless the user explicitly saves a browser-session draft. Clear removes that draft. Exports contain selected checklist items, dates and public references, and require confirmation. No evidence files, names, addresses or credentials are collected. Public observations contain only a catalog reference, category and date. Review audit events use a hashed reviewer identifier. Operators should apply the deployment's retention policy to observation and review collections and restrict database access to authorized service accounts.

To correct a source, submit a reason, inspect the original authority document, then verify or withhold it using a scoped administrator. Use the audit history to review decisions. To change catalog content, add the prior version to history and run the feature tests before deployment. Roll back the catalog and route together if necessary. Existing review digests will require rechecking. The feature has no automated government submission or legal determination.

## Manual QA

1. Open Services on a narrow screen and follow the tracker link. Use only Tab, Shift+Tab and Enter to filter by state and municipality. Confirm national and matching local records appear and reset returns to the initial view.
2. Select a record, choose a pathway, record dates and check the optional prompts. Save, clear and recover a session draft. Confirm invalid dates are rejected and export requires consent.
3. With a screen reader, check labels, status messages and the heading order. Zoom to 200 percent and test print preview after confirming the summary.
4. Disconnect and reconnect. Confirm the offline message, retry and available bundled guidance. Try a missing source and a conflicting review.
5. With scoped test administrators, verify another jurisdiction's queue and decisions are denied. Submit the same broad observation twice and check one pending record and an audit event after review.
