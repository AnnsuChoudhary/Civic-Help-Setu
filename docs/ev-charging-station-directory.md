# Public Electric-Vehicle Charging Station Tariff, Uptime and Accessibility Directory

Issue: #3192

## Problem

EV users may find a charging point on a map but cannot easily verify connector type, published tariff, operating hours, accessibility, uptime or the responsible operator. Existing electricity and transport tools do not cover public charging infrastructure transparency.

## Scope

Create a source-backed directory of public charging stations using operator and government datasets, with clear timestamps and no unsupported live-availability claims.

## Acceptance criteria

- Display connector standards, rated power, tariff components and operator where officially published.
- Show last verified/updated time and distinguish live status from static listing.
- Include accessibility and payment-method details only when confirmed.
- Provide a route to report a broken charger or tariff mismatch to the operator/authority.
- Never imply a charger is available now without a live verified feed.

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

Test connector taxonomy, tariff units, stale status, duplicate station records, map accessibility and low-bandwidth fallback.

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
