# Diagnostic Test Price and Public Facility Availability Comparison Portal

## Purpose
An independent civic workspace for comparing official public-facility diagnostic listings and published prices, and preparing questions about referral, collection and report retrieval. It is not an official portal, medical service or live availability system.

## Existing repository behavior
The Learn route `district-health-referral-network` already shows sourced facility roles, referral routes, diagnostic service schedules and availability states. Its comparison rows do not include facility-published test prices. The existing public-health-centre guide was a local referral and source checklist, and issue #3337 describes programme entitlement rather than a facility price list. This portal adds price and source-date comparison while retaining those separate scope boundaries.

## Included
- A versioned, stable-ID comparison catalog with validation, duplicate-safe ingestion, deterministic sorting and combined search filters.
- Facility, district and state context; exact source-listed test wording; published price; publication and verification dates; source authority/title/URL; and explicit unknown eligibility and live-availability states.
- A 180-day source review interval. Listings beyond the interval are labelled stale, and only a published price is shown as evidence.
- A twenty-item checklist, official-source register, browser-local draft recovery, CSV source export, and editable/dated summary download and print after an explicit review checkbox.
- Correction links that carry a public record ID and remind residents not to submit personal or medical information.
- Tests for source validation, duplicate/conflict handling, stale states, filters, summary provenance and UI states.

## Scope, accuracy and privacy
The initial Assam catalog records two government hospital CBC price listings. Their official pages show publication/update dates of 5 February 2025 (Diphu Medical College & Hospital) and 11 March 2025 (Tezpur Medical College & Hospital). Since both dates exceed the 180-day review interval, the UI labels each price stale. The exact CBC panels may differ; the listed amounts are not a like-for-like quote. Availability today, eligibility, appointment access, collection hours and current prices are not confirmed. Confirm details directly with the facility or an authorised health worker. Interface labels use Civic Help Setu's English, Hindi, Bengali and Tamil dictionaries; source wording and facility names remain as published.

Official references:
- [Diphu Medical College & Hospital, CCL Pathology rates](https://diphumch.assam.gov.in/department-highlights-level-three/ccl-pathology/facilities-available-rates/hospital)
- [Tezpur Medical College & Hospital, pathology tests and rates](https://tezpur-mch.assam.gov.in/department-highlights-level-three/pathology-tests-0/facilities-available-rates/hospital)

Do not interpret results, recommend tests, infer clinical suitability or claim a service is available from a published listing. Do not upload referral slips, reports or patient identifiers. Drafts and private notes stay in browser local storage, scoped by signed-in user ID when available; no evidence upload or public observation endpoint is provided. A generated summary is not shared automatically. Review it and remove private information before downloading or printing.

## Data model and editorial updates
`comparison.js` defines schema version 1. Each record has a stable ID, version, facility and jurisdiction IDs/names, canonical comparison label, exact source wording, INR amount and basis, explicit listing/availability/eligibility states, and source metadata (title, authority, jurisdiction, URL, publication date, last checked date and review state). Validation rejects incomplete records, invalid calendar dates, unsupported currencies, and non-government HTTPS URLs. `ingestComparisonRecords` accepts exact duplicates idempotently and rejects conflicting data with the same ID. New versions should keep the stable record ID when updating the same listing, increment `version`, and record the changed source values and review date in the change description/PR.

Before publishing or updating a record, a maintainer should open the cited authority page, verify its exact wording and displayed amount, note its publication/update date and the date checked, compare the facility/jurisdiction, and record any conflict or ambiguity for human review. Do not resolve differing panels by merging them. Set `needs_review` for unresolved evidence and `retired` when the source is withdrawn or no longer supportable. Do not mark a record current merely because a URL still opens. A page outside 180 days is presented stale until a maintainer records a new review. Records with missing evidence must remain unavailable or unverified. This static catalog has no live fetcher or server-side review queue.

## Learn integration
Available through the existing Learn catalogue at `/learn/public-health-centre-referral-diagnostic-availability`.

## Verification
Run the focused Vitest files `engine.test.js`, `comparison.test.js` and `Workspace.test.jsx`, then run lint and the production build. No database migration is required because catalog data is static and drafts remain local to the browser.
