# Municipal vector control and repeat sites · #4324

## Inspection and boundaries before implementation

At 9106b3a3d the issue category guide (/issue-category-guide and /complaint-categories) includes standing water in its drain checklist. The department router (/grievance-department-routing) maps mosquito phrases to municipal sanitation. WaterbodyRestorationWorkspace handles restoration and WaterPointLocator covers water access. Neither the category guide nor the routing service stores a private site timeline linking a municipal response with a subsequent observation. Keep those contracts and existing storage unchanged.

Residents and trusted helpers open Learn or the category guide, choose the responsible city, consult official sources and record observations against an anonymous site label. They can follow an external reporting link, note an acknowledgement or municipal action, revisit a site, check for recurrence and export a reviewed follow-up. Editors review source accuracy only. No government filing, live case verification, public incident map, medical assessment or pest treatment instructions.

## Sources and ownership

The municipal content maintainers own the six version 1 entries in src/features/vectorControl/catalog.js. For Chennai, consult the [GCC complaint form](https://erp.chennaicorporation.gov.in/pgr/citizen/BeforeReg.do), [public health department](https://chennaicorporation.gov.in/gcc/department/health/) and [grievance status service](https://erp.chennaicorporation.gov.in/pgr/). For Mumbai, consult the [BMC Insecticide Branch FAQ, page 218](https://www.mcgm.gov.in/irj/go/km/docs/documents/HomePage%20Data/FAQ/SANKALAN%20FAQ%20-ENGLISH%20COPY-%20MCGM%20MUMBAI.pdf#page=218) for ward reporting and the [BMC portal](https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6) for follow-up. No verified publication dates, fees, eligibility tests or guaranteed resolution times are supplied. Coverage is limited to these two cities. State codes select one municipality each and must not be reused for another city in that state.

Review report and status destinations every 30 days and source reduction material every 60 days. Check the actual text and jurisdiction before updating checked (UTC date). Keep stable IDs, authority, topic, title, original HTTPS link, publication date or null, explanatory tip and same-area next reference. Extend the area, authority and host tables together. Run the catalogue tests before merging. Keep source edits and reasons in Git. English summaries are explanatory and the original municipal text governs.

## Corrections and operations

GET /api/municipal-vector-control reads review status. Bundled entries start approved at revision zero when the store is available. A public correction POST carries only id, revision, action report and a predefined reason. It puts the source in the pending queue. Public corrections are anonymous and unverified. The write limiter allows 12 requests per client per minute per running instance. Use edge throttling for distributed abuse.

A Clerk admin with matching jurisdiction or global scope reviews the original page, requests revision or rejects an unsupported challenge with a reason. Keep disputed entries under revision until a checked catalogue patch is deployed, then approve. Retire withdrawn records permanently. Refresh on revision conflict. Firestore Admin writes vectorControlReviews/{id} and an immutable-by-handler events/{revision} snapshot in one transaction. Restrict direct database access. Retain the audit trail for maintainers, including actor ID, timestamp and reason. Never enter resident details. No existing schema migration. Roll back by reverting the feature commit and keeping the collection private. Preserve the audit history.

## Privacy and verification

Entries stay in page memory. A downloaded version 1 JSON file holds one site, area, note and up to 100 events. Anyone with the file can read it. Keep it private and delete it after use. Restoration validates the file and rebuilds citations. PNG previews (2 MB and 3000 pixels per side maximum) are decoded and redrawn locally. Original files remain unchanged. Visible faces, signs and addresses survive redrawing. Redact before selection. No image is included in exports. The text guard cannot detect all identifying details.

1. From /issue-category-guide follow the tracker link. Tab through filters and reset. Check visible focus, announced counts, combined city and topic matches and empty results.
2. Select Chennai and Site A. Add two observation dates, a closure and another observation. Expect a reinspection suggestion. Change site or city and expect a separate timeline.
3. Try a damaged PNG and a small redacted PNG. Expect rejection then a local preview. Inspect network traffic for absence of evidence or site notes. Review and download, reload and restore. Verify the dates and citations. Editing must require fresh review.
4. Simulate a failed review request and a stale date. Expect warnings and continued local editing. In staging check pending corrections, forbidden out-of-area decisions, concurrent revision conflicts and private audit events.
5. Run Vitest on src/features/vectorControl plus Learn routes, issue guide, department routing, search aliases and official source badge suites. Track failures and time. Check 360, 768 and 1280 pixel widths for overflow and run axe on .vector-support. Verify Services still opens. Compare the lazy route bundle size on successful production builds. The core checklist requires no map or external media.

## Verification snapshot

On base b9facdaf5 the targeted 10 suites passed 72 tests. Chrome with a simulated review endpoint showed no tracker overflow at the three widths above and no scoped axe violations in the reviewed state. The original base and feature build both fail parsing SkipToContent.jsx and NearbyOffices.jsx. A diagnostic build with those two files worked around only in a temporary copy produced 8.58 kB gzip Navigator JS and 0.89 kB gzip CSS. This excludes shared dependencies. Repeat against the repaired base and a staging Clerk and Firestore deployment before release.

## Issue #4304 extension

The existing Learn route, category-guide link, six source records, local PNG preview and municipal review handler already covered reporting and repeat-site tracking. At commit f56b19148 the event list could not distinguish a fogging request, a checklist could not be saved ahead of a first observation, and resetting resource filters removed the selected site from view. This extension uses those existing entry points and data owners.

- A resident can record **Fogging requested** alongside inspection and source-reduction requests. It opens the city's follow-up reference. Only an observation contributes to the repeat-day count. A request carries no inference about treatment, municipal action or the condition of the site.
- The checklist can be reviewed and downloaded with the site's citations before the first event. A resident can dispute the suggested follow-up privately, correct events and edit the summary text. A separate public project-issue link allows a maintainer to review a classification using an invented example. Following the link sends no draft fields.
- The catalogue config defines each municipality's display name, authority and allowed hosts. TN and MH are compatibility keys for Chennai and Mumbai only. Give additional cities distinct keys. State, central and district intake routes have no verified listings in this directory. Institutional premises can also consult their facilities team.
- A stale, disputed or unavailable review leaves the reference and its status visible while withholding the catalogue's published claim. Maintainers continue to use the existing server-authorized review and Git source-correction process.
- The site file format is now version 2. It adds a list of checklist IDs and the resident's assessment. Version 1 files restore with no checked items and an unreviewed assessment. A restored draft uses the current catalogue for citations. Editable wording goes into the reviewed text download and printout. The JSON draft contains the structured fields for further editing. No database backfill is needed. An older client can still use version 1 files but cannot restore version 2. Keep a reviewed text copy before rolling the feature back.

### Additional manual checks

1. Open a city and check one preparation item before adding any events. Review the summary, save a draft, restore it in a fresh session and check the citations and checklist.
2. Record a fogging request followed by a reported action and a later observation. Expect the request to add zero observation days and the later observation to prompt reinspection.
3. Select a site, narrow the resource search, then reset the filters. Expect all resources to return and the same site to remain open. Check the city on the summary.
4. Dispute the suggested follow-up and change the summary wording. Check that copy, print and download require a fresh review and that the printed site summary contains the city-specific source references.
5. Simulate a failed or pending review. Expect the original-source link and review warning, with no checked-source claim.
