# Food safety notice and inspection authority tracker

## Purpose
Track official food-safety incident notices affecting public distribution points, relief kitchens and community facilities. Show issuing authority, affected area, notice date, correction history and the official complaint route without independently declaring food safe or unsafe.

## Safety and privacy
This tracker does not assess food, certify a meal or determine whether a product is safe. Follow current notices from the competent food-safety authority. Do not taste, handle or distribute a suspected contaminated item to test it; use the authority's published reporting process.

## Source and authority ownership
- Use only notices published by the competent department, regulator, municipal body or district authority.
- Record issuing authority, jurisdiction, publication / review date and source URL.
- HTTPS is a transport-format check; it does not prove that a page is official.
- Preserve corrected, withdrawn and superseded notices as history rather than silently treating them as current.
- Where authority ownership is unclear, label it unknown and ask the relevant department to confirm.

## Resident workflow
1. Read the safety notice before entering any details.
2. Use the relevant emergency channel directly if there is immediate danger or urgent medical need.
3. Record only the minimum non-identifying context needed to locate the issue or notice.
4. Check the source register and compare the date, issuing authority and affected jurisdiction.
5. Review the authority routing guide; confirm the competent office through its official directory.
6. Prepare a local note and use the authority's own published complaint route independently.
7. Keep any acknowledgement or case reference privately. The local reference generated here is not an official receipt.

## Data quality and status
The interface separates active, corrected, withdrawn, under-review and unknown notices. A missing or stale source is not proof that an incident is absent or that a service is safe. Conflicting notices should be escalated for clarification rather than resolved by guesswork.

## Testing and maintenance
The feature includes tests for required fields, safe source URL format, privacy-oriented validation, issue-specific routing and the unavailable-live-feed state. A production deployment needs a named data steward, source review cadence, correction history, authenticated publishing roles and monitoring for unavailable feeds.

## Limitations
This is a client-side preparation prototype. It does not perform inspections, determine safety, verify individual reports, dispatch emergency services, publish authority notices, contact employers or facilities, or store an official grievance. No live local authority contacts or availability claims are included. Production use requires official source agreements, secure backend storage, access control, privacy and retention review, and accessibility testing.
