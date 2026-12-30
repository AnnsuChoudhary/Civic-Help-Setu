# Issue #8128 — Emergency public school meal and child nutrition service continuity navigator

## Service continuity workflow
Record an official PM POSHAN or child nutrition service notice, service type, district/block, issuing authority, publication date, official source, published alternative arrangement and revision notes. The workspace supports checklist completion, validation, duplicate detection, freshness tracking, local search, status filtering and CSV export.

## Child privacy
Do not collect child-level records, health information, student names or photographs. A school closure does not automatically confirm a particular alternative meal distribution arrangement.
The tool does not collect student-level data, health records, names or photographs. School closure alone is not proof that a particular alternative meal distribution arrangement exists.

## Source and conflict handling
No school MIS, beneficiary register or live meal distribution data is connected. The navigator stores public notice metadata only and must never be used to track individual children.
Where school, district and state notices conflict, keep the conflict visible and seek clarification from the competent authority rather than selecting an unverified version.

## Production integration
A production system needs official education/ICDS notice feeds, district/block coverage mapping, source revision and withdrawal monitoring, and a grievance referral directory. It must not connect to individual student or beneficiary records.

## Tests
Tests cover validation, source provenance, privacy patterns, duplicates, freshness, CSV injection and workspace interactions.
