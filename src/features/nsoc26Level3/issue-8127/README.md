# Issue #8127 — Emergency public internet and telecom outage grievance and relief access navigator

## Workflow
The navigator captures the operator, affected service, approximate locality, observation date, official source-check date, operator/regulator complaint URL and a non-sensitive impact summary. Residents can review readiness, validate fields, detect possible duplicates, track source freshness, search/filter local drafts and export a CSV or preparation note.

## Security and offline access
Never enter phone passwords, OTPs, SIM PINs or full subscriber identity data. This tool does not show live network coverage or guarantee restoration times.
Do not collect passwords, OTPs, SIM PINs, full subscriber identifiers or private account details. Keep essential emergency instructions available offline; the workspace itself does not create network coverage.

## Source accuracy
No carrier network API or outage telemetry is connected. Outage status and restoration estimates must come only from the operator or competent public authority and must be timestamped.
Do not claim an outage is confirmed or provide a restoration ETA unless the operator or competent authority publishes it with a timestamp.

## Production integration
Production use requires verified operator/regulator grievance links, outage-notice feeds with source timestamps, regional jurisdiction mapping and offline distribution of approved emergency guidance. No carrier API or subscriber account integration is connected here.

## Tests
Automated tests cover privacy detection, date and HTTPS URL validation, duplicate matching, freshness, CSV formula protection and the primary workspace interactions.
