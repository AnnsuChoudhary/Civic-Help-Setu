# Gig worker welfare navigator · #4332

## Pre-implementation inspection at c2830abe8

The #3780 registration journey already handles work arrangements, stages and consent-based milestones on three routes. Its privacy contract excludes file inputs. The #4742 directory asks for a user-entered source. The existing gig welfare service and benefits record workspace do not combine a source-linked central/state search, independent freshness and dispute checks, a server-authorized review queue and an account-isolated evidence summary. Keep both pages and their storage intact.

Workers and trusted helpers enter through Learn or the registration journey, select their work state, compare official references, make a private plan and leave for the relevant authority. The navigator does not book benefits, adjudicate wage disputes, calculate deductions or access an aggregator account. Admins review source accuracy only.

## Ownership and source review

The labour services content maintainer owns `src/features/gigNavigator/catalog.js`. The eight records document the Ministry's e-Shram and PIB guidance, the statutory aggregator contribution framework in India Code, the Bihar Gazette and the Tamil Nadu welfare board. Use the URLs in that file as the provenance register. Central registration does not confer a state benefit. The Bihar publication is a framework with commencement subject to notification. Tamil Nadu lists a subsidy but current intake and individual entitlement remain unverified. No other state has a reviewed local pathway in this release.

Each v1 record contains a permanent ID, jurisdiction code, topic, title, issuing authority, official HTTPS URL, publication and verification dates, refresh interval, explanatory source summary and separate tip. A null publication date means unknown. Do not substitute an access date. Optional next-step IDs must resolve in the same topic and jurisdiction. Exact reimports collapse by ID. Conflicting records, unknown hosts and broken references must fail tests before publication. Add new states to the authority map, host allowlist, place selector and tests. Use English source summaries and LanguageContext fallbacks for labels. Never describe unofficial translations as law.

Review grievance channels every 14 days, contribution provisions every 90 and other records every 30. Check the issuing page, commencement notices, applicability and conflicts. Do not move a check date forward on a failed verification. Mark unresolved material for revision and remove retired records from the next bundle. The checked date describes the source review only. The code does not determine a current deduction or whether a worker qualifies.

## Moderation and access

GET /api/gig-worker-welfare reads Firestore review states. The client uses bundled references while loading. On storage or network failure it labels unconfirmed references unverified. An offline copy may miss recent changes. A public correction POST accepts a stable resource ID, revision, report action and one fixed category. The public queue has no notes field. Reports are unverified. Concurrent writes and duplicate pending reports return 409. The existing edge client limiter allows 12 writes per minute per warm instance. Use an upstream gateway for global quotas.

Use the existing Clerk and Firebase Admin configuration. Firestore's default deny prevents direct client access. Only authenticated Clerk admins with matching jurisdiction (IN, BR, TN or *) can decide reviews through the API. No demo role, email or client header grants access. Choose the work state and enable the review queue. Reject unsupported reports, mark a conflict for revision, approve after checking or permanently retire a source. Provide a reason with no personal information. Changes to the actual reference text require a reviewed Git change with a reason and verification date. Never reuse retired IDs. Decisions do not refresh the source date.

The gigWelfareReviews collection keeps status by ID. A transaction also creates a numbered events document with timestamp, action, source snapshot, reason, revision and authenticated reviewer ID when available. The public response excludes internal reasons and reviewers. Events are retained until the deployment owner applies their retention policy. No case material belongs in this store.

## Privacy, migration and recovery

This navigator makes no changes to the #3780 local storage schema. Drafts reside in React memory and clear on close, account change or page reload. No evidence or draft endpoint exists. Do not enable session replay or form analytics. Users may review and export plain text or a v1 JSON draft. These files remain readable by anyone with device access until deleted. Restore under the same source with a JSON file up to 16 KB. The app rechecks the schema, source, note and selections, and regenerates citations from the current catalogue.

Only non-identifying PNG previews up to 2 MB and 3000 pixels per side are supported. The browser checks extension, type, PNG header and dimensions, decodes and redraws the image without original metadata. Visible faces or text can remain. The original stays on the device. Neither export contains an image. Automatic sensitive-text checks are incomplete, so users must review every export. Linked government portals have separate policies.

No migration is needed. Before a future schema change, back up the restricted collection, add a version reader and test draft fixtures. Migrate by stable ID with revision checks. Roll back by reverting the route, journey link, API registration and module together. Preserve review history and user files.

## Verification

- Open Learn → Gig worker welfare or choose Bihar on the registration journey and follow Compare welfare sources. Expect Bihar and central records. Select Tamil Nadu to see the board link instead. Filter by topic and search by ID, then reset to India.
- Search "who pays" to see the contribution provision. Check that it names the aggregator. Verify the grievance link goes to e-Shram. Check that published facts and tips are distinct.
- Navigate using Tab and Enter at 360, 768 and 1280 pixels. Check heading focus on plan entry, focus return, live announcements, screen reader labels, contrast and no overflow. Block external assets and simulate API errors. References must remain readable without claiming current approval.
- Reject a malformed PNG. Preview a small valid PNG, edit a plan and review the export. Confirm the source and status appear, image bytes are absent, editing clears consent, and the network panel contains no notes. Restore a JSON draft, then switch accounts to check isolation.
- On staging, submit a fixed-category correction, retry its revision, and check 409. Check unauthorized writes and other-state admins are denied. Have an authorized admin revise then approve and verify both audit entries. Retire a test record and check linked destinations disappear.
- Run Vitest on src/features/gigNavigator, the Learn route tests, gig journey page, gig worker service and storage tests, service search aliases and official source badge. Run Vite build and compare the lazy chunk size. The page requests one review snapshot on entry, with an eight-second timeout and no automatic evidence transfer. Automated API tests use simulated Clerk and Firestore dependencies.
