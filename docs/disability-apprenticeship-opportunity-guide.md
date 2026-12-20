# Apprenticeship and Paid Work-Experience Opportunity Guide for Candidates with Disabilities

Issue: #3732

## Problem

Citizens need verified, accessible guidance for Apprenticeship and Paid Work-Experience Opportunity Guide for Candidates with Disabilities.

## Scope

Provide a source-backed, privacy-minimized guide for Apprenticeship and Paid Work-Experience Opportunity Guide for Candidates with Disabilities.

## Acceptance criteria

- Main journey works on mobile and desktop with keyboard and assistive technology.
- Every displayed scheme/facility claim is traceable to a current official source.
- Missing or unverified information is transparently labelled.
- Tests and maintainer documentation are included.

## Source & jurisdiction metadata

Every published record must include:

- Issuing authority / department
- Jurisdiction / state / district coverage
- Canonical official source URL
- Publication / effective date
- Verification date and next-review date
- Freshness status (`missing`, `stale`, `conflicting`, `expired`, or `unverified`)

No unverified public claim is presented as confirmed. Regional and state-level
variations are represented explicitly.

## Privacy rules

Minimize personal data. Do not collect, store, log, or place sensitive
identifiers (such as Aadhaar, disability certificate numbers, bank details,
phone numbers, passwords, or exact home addresses) in URLs, logs, or analytics.

## Accessibility and testing

Test keyboard navigation, screen-reader announcements, zoom, mobile layout, missing/stale source states, and offline fallback.

Ensure full keyboard operation, screen-reader announcements, sufficient color
contrast, 200%/400% zoom support, responsive mobile layout, and clear offline,
loading, empty, partial, timeout, and recoverable-error states.

## Test fixtures & manual QA

Clearly label all sample entries as test fixtures so they cannot be mistaken
for verified public records.

1. Open the guide route and verify headings, focus order, and source dates.
2. Check search/filtering and empty/no-result recovery messages.
3. Verify missing, stale, expired, and unverified statuses are visually distinct.
4. Confirm no sensitive personal data is requested or exposed in URLs/logs.
5. Test narrow mobile viewport, 200% zoom, keyboard-only, and offline states.

## Source review procedure

Maintainers must record the official source title, issuing authority, canonical
URL, publication/effective date, verification date, next-review date, and
freshness status. Future API integrations should enforce server-side
validation, role-scoped moderation, duplicate-safe/retry-safe writes, and a
privacy-safe audit trail.
