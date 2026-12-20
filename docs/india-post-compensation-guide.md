# India Post service failure, insured-article and compensation claim preparation guide

Issue: #3164

## Purpose

This guide helps citizens prepare India Post service-failure complaints and
compensation claims for delayed, lost, damaged, or missing insured/registered
articles using official Department of Posts rules and Citizen Charter timelines.

## Citizen workflow

1. **Select article & issue category**:
   - Speed Post / Registered Post / Parcel
   - Insured article loss or damage
   - Delay beyond published Citizen Charter norms
   - Money order / remittance issue
   - Counter / delivery service failure
2. **Evidence & receipt checklist**: Prepare booking receipt, tracking number,
   declared value/insurance proof, and delivery attempt notes **locally** — do
   not upload sensitive personal documents or bank credentials.
3. **Timeline & claim-window check**: Display published filing deadlines and
   note whether the window is `active`, `near-expiry`, `expired`, or
   `unverified`.
4. **Escalation route**: Show official India Post complaint registration,
   Circle/Regional office escalation, and CPGRAMS route with verification dates.

## Source & jurisdiction metadata

Attach official India Post / Department of Posts URL, issuing authority,
applicable circle/region, publication date, effective date, verification date,
and freshness status (`missing`, `stale`, `conflicting`, `expired`, or
`unverified`).

## Privacy rules

Do not collect, log, or put in URLs: tracking numbers, recipient/sender
addresses, phone numbers, Aadhaar, bank account numbers, or scanned IDs.

## Accessibility and testing

Test article-type branching, expired claim windows, missing source metadata,
keyboard navigation, screen-reader announcements, zoom, mobile layout, and
offline fallback.

## Test fixtures & manual QA

Mark sample claim timelines and compensation schedules as clearly labeled test
fixtures.

1. Open the India Post compensation guide route.
2. Select each article type and verify tailored checklist items.
3. Test expired/unknown claim-window handling.
4. Confirm no personal tracking numbers or bank details are required or logged.
5. Check official escalation links and source verification dates.
6. Verify keyboard, screen-reader, and mobile layout.

## Source review procedure

Maintainers must record official source title, issuing authority, canonical
URL, publication date, verification date, next-review date, and freshness
status.
