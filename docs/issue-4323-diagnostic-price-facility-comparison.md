# Diagnostic test price and public facility comparison

## Scope and repository review

The existing public health centre referral and diagnostic availability workspace
(`src/features/public-health-centre-referral-diagnostic-availability`) covers
referral slips, collection and report retrieval. The diagnostic entitlement
service (`src/services/issue3337DiagnosticTestEntitlementReferralService.js`)
covers preparation and entitlements. Neither provides a facility-specific
published price catalog, comparison, or editorial review queue. The new
`/learn/diagnostic-price-facility-comparison` route complements those guides.

Residents can search dated listings, compare selected tests, check preparation
items, and generate a dated, editable summary with source citations and a
self-reported evidence inventory. They can download or print after reviewing it.
Signed-in users can save structured drafts and flag records. Maintainers review
flags and proposals. Official submissions take place on the linked institution
site. The workspace does not establish clinical need, eligibility, live
availability, a booking, a current fee or a complaint outcome.

## Authority and provenance

The institution owns its published rate list and determines current charges,
patient categories and service availability. Delhi and Puducherry are the
jurisdictions for the two bundled institutions. National guidance from the
Ministry of Health and Family Welfare describes the Free Diagnostics Service
Initiative. State implementation varies and the guidance does not establish
institutional prices or entitlement.

| Source | Authority and jurisdiction | Date limitations |
| --- | --- | --- |
| [Laboratory investigation charges](https://www.aiims.edu/images/pdf/rate/labrates-19-4-16.PDF) | AIIMS New Delhi, Delhi | Letter dated 18 April 2016. Publication and effective periods unknown. Historical reference only. |
| [Hospital investigation rates, Annexure I](https://jipmer.edu.in/sites/default/files/Annexure%20I%20%26%20II.pdf) | JIPMER, Puducherry | Publication and effective periods unknown. Undated reference only. |
| [Free Essential Diagnostics](https://nhm.gov.in/images/pdf/NHM/NHM-Guidelines/Free_Essential_Diagnostics.pdf) | MoHFW, national | Explanatory national guidance, not a facility rate list. |

The bundled records were checked on 9 August 2026. Verification here means
checking the published document, not confirming current prices. Patient
categories are unspecified. The source registry links to the official
[AIIMS grievance information](https://www.aiims.edu/index.php/en/component/content/article?id=233)
and [JIPMER citizen charter](https://jipmer.edu.in/rti-act/citizens%E2%80%99-charter).
Confirm current charges, eligibility and availability directly with the
institution. No live inventory or automatic source crawler is connected.

## Data and editorial operations

`catalog.js` contains the facility, jurisdiction, source and listing registry.
Schema version 1 records carry stable IDs and a monotonically increasing
version. Listings reference sources. Source records include authority, URL,
publication, document, verification and optional effective dates, status and
refresh interval. The model rejects mismatched jurisdictions, unapproved hosts,
invalid dates, references and prices. Source URLs are limited to the registered
institution domains. Extend the authority registry and validation together
when adding a jurisdiction. IDs and source/test/category/scope identities
prevent duplicate imports. Different prices for the same facility, test,
scope and document date are flagged for review.

Listings separately track charge, publication status and source-reported
service availability. A missing charge is stored as null. Availability remains
unknown unless a reviewed, dated source explicitly lists or excludes the
service for its effective period. Even a dated reference does not establish
live availability.

The default refresh interval is 90 days. A source past its interval is stale.
A verified dated reference requires a publication date and effective period.
Historical, undated, conflicting, retired and unavailable records must never
be interpreted as current prices. The interface shows source status and dates.
A missing listing does not establish that a test is unavailable.

An administrator checks the actual official document, jurisdiction, effective
period, patient category and source date before approving a proposal or
correction. Existing records require the next version and cannot change scope.
Reject unsupported requests, mark requests for revision when evidence is
insufficient, or retire superseded records. A revised request can be submitted
again. Decisions record the reason category, timestamp, hashed reviewer ID and
previous and next versions. Review is enforced by server-verified Clerk role
checks and a transactional catalog revision guard. The catalog limits each
stored collection read to 300 records and fails closed above that limit.
Maintenance beyond that size needs pagination and an operational review.

## Privacy and deployment

Public browsing requires no account. Optional local storage contains only
structured filters, checklist and evidence types. Search text is not saved.
Account drafts, corrections and images use server-side identity isolation.
Drafts can be deleted by their owner. Corrections contain a record ID and
reason category, are unverified and are visible to maintainers without the
owner identifier. Audit and correction records persist until an administrator
applies a retention policy.

Optional images must be redacted administrative notices, never medical reports.
Only RGB/RGBA, non-interlaced PNGs up to 128 KiB and 1024 pixels per side are
accepted. Server validation checks PNG structure, checksum, bounded
decompression and re-encodes only essential chunks. Pixels can still contain
personal information, so users must redact them first. Images remain private
to their owner and are not shared with reviewers. Access expires after 30 days
and owners may delete earlier. Configure Firestore TTL on
`diagnosticPriceImages.deleteAfter` for physical deletion. TTL is asynchronous.
Do not enable uploads in production until the retention policy is configured.

Private features require Clerk server verification and Firebase Admin
Firestore configuration. Firestore client rules deny unmatched collections.
The endpoint bypasses shared response caches. Account write limits are
transactional. The IP limit is per server instance, so use infrastructure-wide
abuse controls for distributed attacks. Do not expose private collections via
client rules. Production retention, backup handling and monitoring remain
operator responsibilities.

No existing schema is migrated. Deploy the new code and configure private
storage and TTL before enabling account features. To roll back, revert the
feature changes and remove its route. Preserve or securely delete the new
`diagnosticPrice*` collections according to the retention policy. Do not
remove unrelated data.

## Verification

Run `npm test -- src/features/diagnosticPriceComparison src/learn/LearnRoutes.test.jsx`
and `npm run build`. Tests cover validation, freshness, conflicts, filtering,
source links, keyboard navigation, review gating, offline fallback, private
ownership, permissions, image sanitation and review persistence using an
in-memory store. The bundled six-record search averaged approximately
0.009 ms per search over 10,000 iterations on the development machine.
This is a local microbenchmark, not a production latency guarantee.

Manual checks:

1. Open Learn and select the comparison. Filter by Vitamin B12 and Delhi.
   Expect one listing, its official source and historical status.
2. Reset filters and choose both B12 listings. Expect separate dated references
   and a warning that patient categories are unspecified.
3. Generate a summary with an evidence inventory. Download and print should
   remain disabled until review. Editing should reset review.
4. Disconnect the network. Expect bundled historical listings and a retry
   action. Check keyboard focus, labels and announcements at mobile, tablet
   and desktop widths.
5. Sign in with two test accounts. Save a draft and redacted PNG with one.
   The other must not see them. Delete the image and draft as the owner.
6. Flag a record as a resident and review it as an administrator. A resident
   must receive an access error for review. Approve a valid next version and
   inspect the audit history. Repeat with invalid URLs, stale dates and
   conflicting prices to check rejection and status labels.

Real Clerk, Firestore TTL, browser assistive technology and production network
behavior require environment-specific verification.
