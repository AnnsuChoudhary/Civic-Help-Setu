# Minor Forest Produce Collection, Procurement-Centre and Transit-Pass Rule Navigator

Issue: #3186

## Problem

Forest-dependent communities may be uncertain about which minor forest produce they can collect, where procurement support is available and whether transit documentation is required for a particular produce and State. Existing forest-rights claim guidance does not cover routine produce collection and movement.

## Scope

Create a State/produce-specific navigator using forest department, tribal welfare and procurement authority sources.

## Acceptance criteria

- Distinguish collection rights, minimum support price procurement and transit requirements.
- Display produce-specific seasonal rules and authorized procurement locations where verified.
- Explain required passes/receipts and competent office contacts.
- Mark community/State rule differences clearly and avoid generalizing across forest areas.
- Do not collect sensitive household or land-claim records.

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

Test produce taxonomy, State rule versions, seasonal dates, missing official data and multilingual terminology.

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
