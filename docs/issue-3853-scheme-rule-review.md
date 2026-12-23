# Scheme rule review · #3853

Open Admin → Knowledge Provenance. Read the scheme → jurisdiction → benefit path, compare the displayed source versions and enable the conflicts filter. Select an active record and a reason to record a preference. Expand reviewer history to inspect prior versions. Reopen before choosing another record. Decisions never update public benefits or determine eligibility.

## Model and maintenance

Graph input is a curated array in src/components/admin/schemeRules/graph.js. Each observed numeric value has a unique id, source, kind, positive integer version, effective date, verification date and optional predecessor id. Dates are UTC calendar days or null for unknown. The benefit key includes unit and period. Official records require HTTPS. Compare only equivalent scopes and units. Synthetic records use a separate scope. Future versions wait until their effective date. Explicit replacement edges require the same scope and source, increasing version and later effective date. Active unequal values are computed discrepancies. Missing dates remain visible. Official verification missing, in the future or at least 90 days old blocks new decisions. Review dates are evaluated on API requests.

The initial official observation uses the [PM-KISAN revised FAQ](https://www.fw.pmkisan.gov.in/Documents/RevisedFAQ.pdf) and compares annual cash with the internal welfare dataset. The date of effect refers to scheme inception. Synthetic Demo A and B exercise disagreement and supersession. No live scraping. Maintainers should verify the original before each release and every 90 days. Append a new version and link its predecessor for each correction. Preserve prior rows. Add jurisdiction and boundary tests. Changing source data or activating a future row invalidates the current preference and retains past events.

## Private API

Both methods at /api/scheme-rule-review require a Clerk bearer session with current public metadata role admin. Configure CLERK_SECRET_KEY and FIREBASE_SERVICE_ACCOUNT on the server and a separate random SCHEME_REVIEW_SECRET of at least 32 characters for reviewer pseudonyms. Use the existing CSRF helper. Direct Firestore client access falls under default deny.

GET returns revision and groups containing key, scope, records, active rows, replaced ids, conflict, blocked, selected and history. POST accepts exactly key, revision, selected and reason. Use a current active id with evidence or correction. Send null and recheck to reopen. Each Firestore transaction compares the revision and source fingerprint then appends the server time, pseudonym, reason, selection and snapshot of active evidence. Responses contain the refreshed view. A 409 requires refresh or operator intervention at capacity. Invalid bodies return 422, authentication and authorization failures return 401 or 403, unavailable dependencies return 503.

Only structured decisions are accepted. No personal notes, browser storage, analytics or public audit endpoints. Records persist in schemeRuleReviews/ledger-v1. The shared ledger stops at 300 events including synthetic decisions. Operators should plan archival and migration before the cap. No automatic deletion. Offline or failed requests show a read-only synthetic preview. Refresh after reconnecting. An interrupted write may have committed.

## Change log

2026-12-23 · v1 · Added the graph, PM-KISAN comparison, synthetic fixtures, English and Hindi admin console, version-scoped review and reopen transactions. Validate with Vitest on the handler and component directories, node tests/scheme-rule-browser.mjs, and npm run build. The browser harness uses synthetic data. Before deployment test the shared dispatcher, real Clerk roles and Firestore transactions in staging.
