# Issue #8136 — Public emergency sanitation worker safety complaint and support navigator

## Purpose and workflow
The navigator helps workers and support organisations classify a public service concern, identify the likely labour or municipal authority, check the current official process and prepare a non-identifying enquiry. It includes a readiness checklist, strict date and HTTPS source validation, duplicate warnings, source freshness, browser-local drafts, search, status filters and CSV export.

## Safety and privacy
Do not enter hazardous areas or handle unknown waste. This guide is not workplace safety training or emergency medical support. Worker identity and employer-sensitive details must stay private.
Never add worker names, phone numbers, identity numbers, precise home addresses, patient details or confidential employer records. Do not provide instructions for handling unknown waste or entering unsafe worksites.

## Authority and evidence
No worker case-management backend or confidential referral channel is connected. Drafts are local to the browser and should not contain identifying worker or employer details.
A local record is not a filed complaint, an official inspection result or an employer finding. The competent labour, municipal or occupational safety authority determines jurisdiction and response.

## Production integration
Production use requires verified jurisdiction mapping, an authenticated referral directory, secure confidential submission, worker-consent controls, restricted case access and server-side audit logging. The local browser queue is not a substitute.

## Tests
Focused tests cover privacy patterns, source URL and date validation, duplicate matching, freshness, CSV formula protection and the core workspace flow. Run lint, tests and build before merge.
