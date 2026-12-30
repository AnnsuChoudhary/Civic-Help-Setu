# Issue #8139 — Emergency public roadwork and excavation hazard authority reporting tool

## User workflow
- Review the hazard-specific safety checklist before collecting details.
- Record the observed hazard, approximate public location, likely road owner and observation date.
- Validate required fields, strict dates and HTTPS source links.
- Check possible duplicate reports, search the local queue and export records for personal review.
- Prepare a non-identifying report note and submit it separately through the verified authority channel.

## Safety and privacy
Do not approach, enter, touch or attempt to repair an excavation. Keep a safe distance and follow local emergency instructions. This tool cannot determine hazard severity or confirm that a site is safe.
Do not include faces, vehicle plates, home addresses or reporter identity. A citizen observation is not an engineering assessment or a confirmed permit violation.

## Routing and source governance
No live GIS, permit database or agency-routing service is connected. Agency selection is a preparation aid only; confirm the road owner through official work notices or the relevant public authority.
The source date and responsible road-owning authority must be confirmed for the relevant district. Do not invent a contact, repair deadline or live worksite status.

## Production requirements
A production integration needs an official road-ownership map, permit/work-order source, authenticated complaint endpoint, duplicate matching across reports, attachment redaction and a privacy-reviewed status API. This browser-local workspace does not simulate those live services.

## Validation
Focused tests cover dates, source URLs, privacy patterns, duplicate detection, freshness, CSV injection protection and workspace interactions. Run the repository's documented lint, test and build commands before merging.
