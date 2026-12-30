# Issue #8129 — Emergency waste accumulation and biomedical waste collection escalation directory

## Scope
The directory separates municipal household waste and regulated biomedical waste pathways. It captures the waste stream, issue category, district, responsible authority, observation date, source-check date, official source URL and non-technical public observation. Users can validate, detect duplicate records, track freshness, filter local drafts and export a CSV.

## Safety boundary
Do not touch, sort, move, open or transport biomedical or unknown waste. This is a reporting and authority-finding tool, not hazardous waste handling guidance.
Do not touch, sort, move, open, transport or attempt to dispose of unknown or biomedical waste. Do not include patient names, medical details or staff identities.

## Authorisation and source governance
No operator registry or live collection feed is connected. The directory does not certify operator authorisation; confirm current authorisation with the relevant state pollution control board or competent authority.
The workspace does not certify an operator or establish compliance. Confirm current authorisation with the state pollution control board or competent authority.

## Production integration
A production directory needs a verified operator registry, facility and district mapping, separate municipal and biomedical workflows, secure complaint routing, notice expiry and authenticated authority review. The local workspace is not a live collection service.

## Tests
Automated tests cover validation, privacy detection, duplicate checks, source freshness, CSV formula protection and the primary workspace interactions.
