# Public school admission lottery and appeal preparation · #4325

## Inspection before implementation

At c2830abe8 the #4822 guide in src/data/nsoc26-guides outlines draw and appeal steps. The RTE record workspace tracks general tasks. RteAdmissionWorkspace and rteAdmissionService cover quota screening, charges and Section 32 petition drafting. No existing workflow compares a specific draw round with a receipt, separates local decisions from lottery results, and exports a reviewed, source-linked clarification request. Keep those tools and their storage intact.

Families and trusted helpers enter from Learn or the RTE workspace. Identify the programme and year, check its source, compare private records, review a dated question and hand off to the school or appropriate authority. Editorial admins review source quality only. No individual lookup, odds calculation, admission decision, automatic filing or publication of children’s information.

## Sources and coverage

The education content maintainer owns `src/features/admissionLottery/catalog.js`. Each v1 record stores a permanent ID, programme, topic, cycle, title, original URL, issuing authority, publication date (null means unavailable), check date, refresh interval, published information summary and separate preparation tip. The ten entries link to the 26 February 2026 Delhi Directorate circular 104, Delhi admission and commission directories, the KVS 18 March 2026 guidelines and school directory, and Section 32 on India Code. Check dates describe this review, not commencement. English summaries and translations are unofficial. LanguageContext supplies UI labels with English fallback.

Delhi applies here only to entry classes in government Sarvodaya schools. School notice boards, help desks and the head of school are the clarification route. KVS Class I uses its own priority and lottery process. Confirm the list with the individual KV. Check amendments and school-specific schedules before relying on a dated notice. The March and April 2026 Delhi schedule is historical. No current appeal deadline or nationwide application portal is inferred. Other programmes surface general rights information only.

For a grievance under the RTE Act, distinguish a written complaint to the competent local authority from an appeal of that authority's decision to the state commission or prescribed authority. Confirm the relevant local rules, destination and deadline. A school notice or waitlist is not automatically such a decision. The Delhi commission link is for contact. No external filing is confirmed by this app.

## Maintenance and moderation

Review draw and result sources every seven days and other entries every 30. Check the original and any superseding order. Do not advance dates on a failed check. Stable IDs must be unique. Exact duplicates collapse, conflicting imports fail, and next-step references must resolve to clarification in the same programme and cycle. Add new programme codes, permitted domains, selector options, date and cycle metadata and test fixtures together. Use reviewed Git commits with a reason for text changes. Keep historical entries labelled by cycle. Never reuse a retired ID.

GET /api/school-lottery-review retrieves public status. Bundled references remain readable on failure but may lag withdrawals. Do not rely on unverified links as current instructions. The public correction POST accepts only ID, revision, report action and a fixed category. No child or family fields are accepted. A report is an unverified observation. A stale revision or duplicate pending report returns 409. The existing edge limiter accepts 12 writes per client key per minute per function instance. A deployment-wide quota requires gateway controls.

Use the existing Clerk and Firebase Admin configuration. Admins can filter the review queue, inspect the issuing page, then approve, reject a dispute, request revision or permanently retire a record. The server verifies Clerk public metadata role and jurisdiction (DL, KV, IN or *). Demo identities grant no moderation privileges. Give a non-personal decision reason. A revision requires an editorial Git change. Approval cannot refresh a source date. Remove retired destinations from the next release.

Firestore transactions store current status in schoolLotteryReviews and append numbered events under each document. Audit history includes the source, reviewer ID where authenticated, decision, revision, reason and timestamp. Existing default-deny rules protect direct access. Public responses exclude internal reasons and reviewer identities. Retain history under the deployment's audit policy.

## Privacy and rollback

Families compare records without entering names, addresses, dates of birth, category details, application codes or other children's results. Notes are screened for common identifiers but screening is incomplete. Keep analytics and session replay away from forms. A private plan clears on close, reload or account change. The reviewed TXT or JSON download is plain text. Anyone with device access can read it until deleted. Restore a JSON file up to 16 KB under the original source and cycle. Restoring validates chronology and allowed values, regenerates citations and clears consent.

Only a redacted PNG may be previewed locally. The browser checks extension, MIME, header, size up to 2 MB and dimensions up to 3000 pixels per side before decoding. Canvas redraw discards file metadata but cannot hide faces or visible text. The original remains on the device. Images are never attached to exports or API requests. External services have separate privacy policies.

No existing schema changes. Back up the restricted review collection before migrations, introduce versioned readers, test older draft fixtures and migrate by ID with revision checks. Roll back the feature by reverting the Learn registration, RTE link, dispatcher entry and module together. Preserve audit history and existing RTE storage.

## Verification

1. Enter from Learn and the RTE workspace. Choose Delhi and Draw. Check the historical dates against the circular. Switch to KVS and confirm Delhi instructions disappear. Search for a missing phrase, then reset.
2. Use Tab and Enter to prepare a request. Confirm heading focus and screen-reader status updates. Compare a waitlisted result and differing round. Expect a neutral clarification question. Test invalid dates and a missing receipt.
3. A school reply should not enable Section 32 appeal wording. Select a local authority decision and inspect the appeal template. Verify a reviewed export contains the issue, inventory, date and original references. Edit to invalidate consent. Restore the JSON under the correct record. Switch accounts to verify isolation.
4. Reject a malformed PNG, preview a safe PNG, and verify that notes and images never appear in network requests. Test blocked external assets, failed and partial review responses, printing, and 360, 768 and 1280 pixel layouts.
5. On staging, report an incorrect source. Check 409 for a duplicate, denial for citizens and out-of-scope admins, and an audit event after a valid admin decision. Retiring the linked destination should remove its action.
6. Run Vitest on admissionLottery, Learn routes, RTE page, service and storage tests, #4822, the RTE record workspace, source badge and service-search tests. Run Vite build and inspect lazy chunk size. The initial review GET has an eight-second timeout. Automated permission and transaction tests use simulated dependencies. Verify real credentials on staging.
