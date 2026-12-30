# Issue #8138 — Public emergency water tanker schedule and supply failure escalation hub

## Workflow
Residents and maintainers can record a published tanker schedule, public supply-point notice, missed service or escalation reference. The form captures locality, provider, service date, published window, source-check date and official source URL. It validates the data, detects possible duplicate locality/date records, tracks freshness, supports search/status filters and exports a local CSV or preparation note.

## Accuracy boundaries
Schedules can change because of access, weather and operations. This tool does not show live tanker positions, guarantee delivery times or confirm water quality.
A published schedule is not live vehicle telemetry. A resident-reported missed delivery is not an authority-confirmed outage. No water-quality conclusion or guaranteed arrival time is generated.

## Source governance
No live tanker GPS, dispatch API or water-quality feed is connected. Schedules remain source-attributed snapshots; expired or unverified records must not be described as current.
The source owner, ward coverage and publication date must be confirmed before sharing. Expired notices should be treated as stale until a new official update is available.

## Privacy and production
Drafts stay in local browser storage. Do not enter household identifiers or private phone numbers. Production use requires an authenticated municipal feed, schedule versioning, ward-boundary reconciliation, operator source ownership and an official complaint-status API.

## Validation
Tests cover date and URL validation, duplicates, source freshness, privacy detection, CSV formula protection and the core workspace interactions. Run lint, tests and build per CONTRIBUTING.md.
