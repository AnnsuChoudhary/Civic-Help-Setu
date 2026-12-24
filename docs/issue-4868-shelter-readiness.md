# Accessible shelter readiness

Open **Accessible shelter readiness** from Services. This is an informational
directory, not an emergency dispatch, reservation or live capacity service.
Confirm opening, accessibility, transport and capacity with the emergency
authority before travelling. Follow local emergency instructions.

## Data and provenance

The initial catalogue contains five public facility entries from the
[Balasore 2025–26 district plan](https://www.osdma.org/wp-content/uploads/2019/05/BALASORE_DDMP_2025-26.pdf),
in the Bhogarai shelter table. Names and coordinates are transcribed from that
table. The plan is historical. It does not establish current opening,
accessibility attributes, transport or available capacity for these entries.
Those fields remain unknown. Other districts have no catalogue coverage yet.
The coordinate plot is schematic, has no navigation or live map tiles, and
nearby points may overlap. The list provides the same facility information.

The source catalogue records the authority, plan period, URL, section and
last check date. The project maintainer should review the district plan and
[OSDMA shelter portal](https://www.osdma.org/shelter-locations/) before adding
or changing entries, and record a new checked date only after checking the
original document. Seek district authority confirmation for current attributes
and capacity. Do not infer facility attributes from district-wide totals.

## Human checks and observations

Users can record a check with the emergency authority in page memory.
Only a recent, explicitly confirmed check with all requested features and
reported capacity available is marked for follow-up. Checks older than one
hour are treated as stale for display. This interval is a conservative UI
caution, not an official validity period. A user-entered check is never
promoted to an official fact. No personal names, medical information, user
locations or household locations are requested.

Reports contain a catalogue ID, category, reason and consent only. Reports
remain pending until an administrator reviews them. Approved reports appear
as community observations, not official findings. Escalation marks a report
for human follow-up; it does not contact an authority. The review endpoint
requires the project's Firebase Admin and Clerk configuration. The public
report view excludes reviewer identifiers. Duplicate reports are coalesced.

## Offline and maintenance

Once loaded, the list, filters and print view work without a network.
Reporting and moderation require connectivity. Local checks disappear when
the page is left or reloaded. A first visit while offline is not supported.
Print summaries include source dates and historical warnings.

To add coverage, verify public facility names and coordinates against an
official document, add a source and stable IDs in `model.js`, and extend
jurisdiction and freshness tests. Never publish vulnerable individuals'
locations. Review translations with native speakers before deployment.

## Checks

Run `npm test -- shelterReadiness shelter-readiness` and
`npx eslint src/features/shelterReadiness api/_lib/handlers/shelter-readiness.js api/_lib/handlers/shelter-readiness.test.js`.
Manually verify keyboard-only filtering, screen-reader labels, language
selection, mobile layout, printing, offline viewing after load, and the
review queue with configured services. Live authority verification and
moderator decisions remain human responsibilities.
