# Public electrical hazard reporting guide

Issue: #3135

## Safety purpose

This guide prepares a privacy-minimized report description from a safe
distance. It does not dispatch responders and must not imply that Civic Help
Setu has inspected or verified an asset.

## Citizen flow

1. The urgent safety warning appears before report fields.
2. The citizen selects a hazard category.
3. Keep-away and do-not-touch instructions are attached to every category.
4. The citizen enters an approximate location and optional safe-distance
   description. No photograph is required.
5. The app produces a summary and directs the citizen to verified
   emergency/utility channels.

The app must never ask users to approach, touch or inspect the asset for a
better report. It must not request dangerous close-up evidence.

## Jurisdiction metadata

Every published regional route requires issuing authority, jurisdiction,
official utility/local-authority source URL, source publication date,
verification date, effective and expiry/review dates, and an emergency
guidance review date. Also publish freshness/status (missing, stale,
conflicting, expired or unverified).

Utility ownership and emergency channels vary. If authority ownership or
contacts cannot be verified, show a jurisdiction fallback and emergency
services instead of guessing.

## Accessibility and testing

Test urgent-state prominence, radio keyboard operation, focus order,
screen-reader announcements, 200%/400% zoom, mobile layout, offline or
partial source availability, unknown jurisdiction and interrupted journeys.

## Privacy

Do not collect photos or precise tracking values as a requirement. Avoid full
addresses, resident names, phone numbers and other identifying details. Do not
place incident text or precise locations in URLs, logs or analytics.

## Test fixtures

The hazard categories are interaction fixtures, not claims about a particular
operator or region. No public utility contact is published unless officially
verified and dated.

## Manual QA

1. Open `/electrical-hazard-guide`.
2. Verify that the urgent do-not-approach warning is prominent.
3. Select each hazard and verify category-specific keep-away instructions.
4. Submit without a location and verify a useful error.
5. Prepare a summary and confirm it says responders are not dispatched.
6. Verify no photograph or close-evidence prompt exists.
7. Test keyboard and screen-reader operation.
8. Test narrow viewport, 200% zoom and offline/reduced-source fallback.

## Source review procedure

Maintainers should record which official source was used, who issued it,
the jurisdiction and region it covers, and how recently it was checked.
Emergency guidance should be reviewed on a shorter cadence and treated as
expired or stale when review dates are not available.

When utility ownership is uncertain, publish no definitive responsible
authority. Show the jurisdiction fallback and require a manual check. Search
and directory features should mark missing, stale, conflicting, expired and
unverified records separately.

## Integration expectations

The reporting preparation flow is separate from dispatch and case management.
A future API integration should use server-side validation and sanitization,
role-scoped moderation, duplicate-safe writes and retry-safe operations.
The privacy-safe audit trail should record status/source changes without
incident location text or citizen identifiers.

## Offline and recoverable error states

Show a clear offline state when official contact verification cannot run.
Keep safety instructions and emergency guidance available locally. Retry
official source or jurisdiction lookup without discarding entered text.
Partial jurisdiction matches should prompt for a region/authority check rather
than selecting a fallback automatically.

## Official contact verification record

Before enabling a regional contact, maintainers should retain the official
page title, issuing organization, canonical URL, page/publication date,
verification date, next-review date and a record of how ownership was checked.
Do not publish scraped phone numbers or emergency numbers unless the official
source explicitly and recently verifies them.

## Boundary and fallback states

- **Missing:** no verified regional record is available.
- **Stale:** verification or review date exceeds the maintainer policy.
- **Conflicting:** official sources disagree on authority or routing.
- **Expired:** process guidance or contact record has passed its effective period.
- **Unverified:** source exists but ownership/accuracy has not been checked.

Fallback copy should remain actionable: keep away, contact emergency services
for immediate danger, and use official utility/local authority directories
without claiming that the result is current.

## Interrupted journey

Preserve entered approximate location and description in memory for retry
within the current visit. If offline or source lookup fails, do not silently
submit as current or route to an unverified authority. Offer retry and manual
regional verification. For urgent danger, safety instructions remain visible.

## Moderation and audit

Publishing or changing a regional authority record should require the
appropriate reviewer role. Corrections should retain who proposed the change,
when it was proposed, source evidence, review rationale and publication
status. Avoid storing precise incident locations or personal identifiers in
the audit record.

Retry-safe writes need an idempotency key, and repeated submissions should
not create duplicate authority records. Duplicate and conflicting records
should enter a review queue rather than overwrite source history.

## Source-change tests

Test changed official pages, unavailable dependencies and malformed regional
records. A source page change should not silently alter published guidance.
Fixture contacts must be visibly labelled and cannot be mistaken for an
operator's live support route. Search results should support filtering by
region and jurisdiction and sorting by verification/review date.

## Release evidence

The pull request should list targeted test commands and their results.
Maintainers should include build output, lint output and the manual QA
matrix. Screenshots should exclude precise incident locations and resident
identifiers. Any future live-status claim requires a verified feed and an
explicit freshness timestamp.

Documentation-only maintenance records need no build when there is no code
change. Content changes require the same source-freshness and privacy review.
Source changes should be reviewed as civic data updates.
