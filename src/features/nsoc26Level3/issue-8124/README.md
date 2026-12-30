# Issue #8124 — Public emergency ferry and river crossing suspension notice directory

## Notice workflow
Record the ferry route, authorised operator, notice category, publication date, effective period, accessibility information, official source URL and summary. The workspace supports strict validation, duplicate detection, source freshness, local search/status filters, checklist progress and CSV export.

## Passenger safety
Never infer that a crossing is operating from community posts or old timetables. Do not use unofficial crossings; follow the current instructions of the authorised operator and local emergency authority.
Do not recommend unofficial crossings or infer a reopening from weather conditions, community posts or old schedules. Reopening must be published by the authorised operator or competent authority.

## Source governance
No vessel tracking, live timetable or weather-to-service inference is connected. An expired or conflicting notice must be marked uncertain until the operator publishes an update.
Conflicting or expired notices remain uncertain until the operator publishes a correction. Do not invent a departure time, alternate route or passenger contact.

## Production integration
A production directory needs official operator notice feeds, route/operator identity mapping, effective-time parsing, notice revision/withdrawal history, accessibility metadata and offline contact distribution. This browser-local register is not live vessel tracking.

## Tests
Tests cover strict dates, source URL safety, duplicate matching, freshness, privacy checks, CSV formula injection and workspace interaction.
