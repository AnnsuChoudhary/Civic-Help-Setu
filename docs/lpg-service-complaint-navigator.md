# LPG connection transfer, refill delivery and distributor-service complaint navigator

Issue: #3165

## Safety purpose

This guide is an oil-marketer-aware process navigator using official LPG
provider (OMC) and regulator information. It **highlights immediate safe
response for suspected gas leaks** using official emergency guidance and never
collects consumer numbers, OTPs, or payment credentials.

## Citizen workflow

1. **Suspected gas leak emergency notice**: Display immediate safety actions
   before any lookup fields — turn off regulator and burners, do not operate
   electrical switches or create sparks, ventilate the area, leave the premises,
   and call the verified emergency gas-leak helpline.
2. **Select service route**:
   - New connection
   - Connection transfer / distributor change (intra-city or inter-city)
   - Refill booking and delivery dispute
   - Mandatory safety inspection / unexplained charges
   - Distributor-service complaint and escalation
3. **Official lookup & complaint reference**: Show how to locate the verified
   distributor/helpline and track a complaint reference number locally.
4. **Receipt preservation checklist**: Explain how to keep booking and payment
   receipts without uploading account credentials.

## Source & provider metadata

Every process claim must show the oil marketing company / issuing authority,
official source URL, effective date, verification date, next-review date, and
freshness status (`missing`, `stale`, `conflicting`, `expired`, or `unverified`).
Highlight provider-specific differences explicitly.

## Privacy rules

Never collect, store, log, or place in URLs: LPG consumer numbers, registered
phone numbers, OTPs, bank/UPI/card credentials, or Aadhaar.

## Accessibility and testing

Test emergency guidance prominence, provider differences, payment dispute
branching, stale contact data, keyboard navigation, screen-reader labels,
zoom, mobile layout, and offline fallback.

## Test fixtures & manual QA

Mark sample OMC/distributor entries as clearly labeled test fixtures.

1. Open the LPG service complaint navigator route.
2. Verify suspected gas-leak emergency guidance appears prominently first.
3. Switch between new connection, transfer, refill, delivery dispute, and
   safety complaint routes.
4. Confirm provider differences and source effective dates are displayed.
5. Verify no field collects consumer numbers, OTPs, or payment credentials.
6. Test keyboard, screen-reader, mobile, and offline states.

## Source review procedure

Maintainers must record official source title, OMC/regulator authority,
canonical URL, effective/publication date, verification date, next-review date,
and freshness status.
