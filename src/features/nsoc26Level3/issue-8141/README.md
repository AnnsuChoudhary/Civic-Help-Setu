# Issue #8141 — Emergency service directory quality audit

## Scope
This workspace supports a maintainer's local review of public emergency-service directory metadata: service category, jurisdiction, owning authority, source URL, verification date, expiry and quality issue.

## User workflow
1. Review the safety and provenance checklist.
2. Enter a public service record and its official source.
3. The form validates required fields, strict dates and HTTPS source URLs.
4. A normalized duplicate key warns about repeated service/jurisdiction pairs.
5. The local queue supports search, status filters, freshness indicators and CSV export.
6. The reviewer can add local review labels and inspect the browser-local change history.

## Trust and security boundaries
- The demo role selector is not authentication or authorisation.
- Local history is editable browser data, not a tamper-proof audit ledger.
- No service is marked officially verified by this application.
- No staff personal data, private contact details or sensitive operational details should be entered.
- The queue is stored in local browser storage only; it is not shared with maintainers.
- Source links must use HTTPS and must not contain embedded credentials.
- CSV exports neutralise spreadsheet formula prefixes.

## Production integration still required
A production deployment needs a server-side source registry, authenticated role-based access control, immutable audit events, source ownership and review SLAs, moderation, backup/retention controls, API rate limiting, and an explicit publish gate. Integrate the production data feed only after those controls are implemented and reviewed.

## Validation
Focused tests cover URL/date validation, duplicate detection, source freshness, status transitions, CSV injection protection, privacy detection and the workspace's key interactions. Run the repository's prescribed checks: `npm ci`, `npm run lint`, `npm test`, and `npm run build`.
