# Ward boundary and municipal department lookup

Issue: #2847

## Purpose

The ward boundary lookup workspace provides an accessible citizen workflow for
locality/coordinate entry, ambiguity handling and correction submission. The
current implementation is a **marked synthetic fixture** and must not be
presented as a verified municipal determination.

## Data requirements

Real records require:

- official source URL;
- issuing authority;
- jurisdiction;
- source verification date;
- effective and publication dates;
- expiry or review date;
- boundary version/change history;
- responsible department;
- record status (missing, stale, conflicting, expired or unverified).

Unknown, stale or conflicting records must remain distinguishable from a
confirmed match.

## Moderation

Boundary publishing and rollback require boundary-administrator permission.
Citizen corrections are proposals and require a separate officer review. An
officer must not review their own correction.

## Privacy

The citizen workflow minimizes location precision, does not request identity
documents or credentials, and should not place precise coordinates in logs,
URLs or analytics. A correction should avoid unnecessary personal narrative.

## Fixture warning

The bundled polygons, wards and departments are invented test fixtures. They
cannot be mistaken for public records or used to route an official complaint.

## Manual QA

1. Open `/ward-boundary-lookup` on desktop and mobile widths.
2. Verify that the fixture notice is prominent.
3. Submit missing and malformed coordinates; verify useful errors.
4. Choose North Test Locality and verify the illustrative result.
5. Exercise ambiguous/edge coordinates and verify human-confirmation language.
6. Submit a correction and verify it does not mutate the boundary.
7. Navigate entirely with keyboard and test screen-reader result announcements.

## Maintenance checks

- Confirm that official links resolve and that their page ownership is correct.
- Record the page/document publication date and the date the maintainer verified it.
- Compare a new municipal boundary release against prior published versions.
- Retire effective periods before publishing replacement boundaries.
- Review stale, conflicting or expired records through a documented maintainer queue.
- Never paste exact citizen coordinates into issue reports or support logs.

## Expected source metadata

Every real boundary record should expose an issuing authority, jurisdiction,
source title, canonical official URL, source publication date, verification
date, effective date, expiry/review date and change-history reference. Where
the information is missing or contradictory, the UI should say which status
applies and offer a manual confirmation route.
