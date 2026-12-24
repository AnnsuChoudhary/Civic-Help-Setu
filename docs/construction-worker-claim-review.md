# Construction worker claim reconciliation · #4331

## Repository inspection before implementation

At c2830abe8, #3781 already compares registration, contribution and work dates, records milestones and prints a chronology. Its three routes and local storage contract remain intact. The registration guide, UP builder and record workspace cover parts of the journey. They lack a per-document comparison of worker receipts and board responses tied to reviewed source records, private recovery and an administrator correction queue.

Workers and trusted helpers enter from Learn or the existing reconciliation page. Choose the board where the application was made, check its resource and compare a receipt with the latest response. Review and save a private plan or leave for the board. Maintainers handle source corrections only. No employer contact, public allegations, live application lookup, filing or eligibility decisions.

## Authority and source ownership

The labour services maintainer owns `src/features/boardClaims/catalog.js`. The Delhi board procedure and renewal pages describe registration and renewal. Its functions page identifies benefit types. Its portal and district directory provide hand-offs. The Maharashtra board home page, help page and 13 August 2025 fee-waiver notice cover its worker services. The board's wording on the work-day threshold differs from its certificate title. Do not resolve the exact 90-day edge or assume a waiver covers contributions. Current scheme amounts, deadlines and individual decisions require confirmation. No other state is covered by this comparison.

The ten v1 records carry stable IDs, state, topic, title, original URL, board name from the existing profile, publication date (null when unavailable), checked date, review interval, source summary and separate tip. Only approved state domains and same-board follow-up references are accepted. Exact duplicate imports collapse. Conflicting revisions fail validation. Use a reviewed commit with a reason for material edits. Add board mappings, allowed domains, selector and routing tests together. Verify fee and follow-up pages every 14 days and other sources every 30 days. Never update the check date on a failed check. Existing BOCW translation labels and LanguageContext fallbacks are used. The original source governs.

## Review operations

GET /api/construction-worker-claims loads a public status snapshot. Public POST accepts only ID, revision, report action and fixed issue category. The existing per-instance edge limiter permits 12 writes per minute per client key. Add a gateway quota for global enforcement. Pending duplicates and stale revisions return 409. No personal case information is accepted. Unverified reports do not alter the original text.

Use the existing Clerk and Firebase Admin configuration. A Clerk admin selects the review queue, checks the source, and records a non-personal reason to approve, reject, revise or retire. The server checks the authenticated admin role and jurisdiction (DL, MH or *). No demo identity confers access. Revise requests a content change through Git. Approve after checking, reject an unsupported dispute, or retire a withdrawn destination. Decisions do not reset source freshness. Remove retired entries from the next bundled catalogue. Offline copies may lag decisions.

Firestore stores current state in boardClaimSourceReviews by record ID and appends numbered events in a transaction with time, reason, source snapshot, action and reviewer ID where authenticated. Existing default-deny rules protect these collections. Public reads exclude internal reasons and actor IDs. Retain history under the deployment's audit policy.

## Privacy and recovery

No changes to the existing BOCW storage schema. New comparisons live in page memory until closure, reload or account change. A worker can export a reviewed text summary or a v1 JSON draft and restore it under the same source. A draft includes the selected benefit, date, stage, evidence inventory, responses, notes and references. Restore validates the document list and regenerates citations from the current catalogue. Files are plain text and remain readable by anyone with access until deleted. Use a safe device. Do not log forms, use session replay or enter identifiers. Automated text screening cannot detect every personal detail.

JSON is limited to 16 KB. Optional local PNG previews are limited to 2 MB and 3000 pixels per side. Extension, MIME, PNG header, dimensions and decoding are checked. Canvas redraw discards original metadata but visible text and faces remain. No preview enters a download or API request. No evidence endpoint exists. External portals have separate privacy policies.

No existing-data migration is needed. For a future migration, back up the review collection, support old draft fixtures, migrate by stable ID and check revisions. Roll back the feature release by reverting its route, page link, API entry and module together. Preserve history, existing storage and independently validated fee corrections.

## Verification checklist

1. Open Learn → Construction worker registration and benefit claims, or select Maharashtra in the original BOCW journey and follow Compare documents. Verify the state is carried across. An unsupported board must show a gap. Search by board name, topic, phrase and ID, then reset.
2. Choose Delhi registration. Use Tab and Enter to open the plan. Expect focus on its heading. Select Sent with receipt and Marked missing for the same item. Expect a discrepancy and a request to check the receipt, without an approval prediction. Try a response before submission and verify export is blocked.
3. Reject an invalid image, then preview a small non-identifying PNG. Review and export. Confirm both source and destination citations, no image data and no private network traffic. Restore JSON, edit the plan, recheck consent and clear. Change accounts to verify isolation.
4. Simulate offline, partial and failed review responses. Bundled sources remain available with warnings. Test 360, 768 and 1280 pixels, keyboard focus, screen-reader status announcements and printing with a reviewed plan.
5. On staging, submit a category-only correction. Expect 409 on replay, denial for non-admin or other-state users, and an audit event after an authorized decision. Verify retired destinations disappear. Automated API tests use simulated identity and database dependencies.
6. Run Vitest on boardClaims, the BOCW journey, welfare guide, record workspace, Learn routes, service search and source badge tests. Build with Vite. Check lazy bundle size and one status request with an eight-second timeout. Confirm no remote asset is needed for the form.
