# City master-plan zoning change notice and land-use objection explorer (#3196)

Route: `/learn/workspaces/master-plan-zoning-objection-explorer`. Definition: `src/data/recordWorkspaces/master-plan-zoning-objection-explorer.js`. Tests: `src/data/recordWorkspaceTests/master-plan-zoning-objection-explorer.test.jsx`.

## Purpose and scope
Residents and property stakeholders often struggle to read draft master-plan zoning modifications, reservations, map sheet references, and statutory objection deadlines. This explorer organises official master-plan versions, change notices, corrigenda, public hearing dates, submission channels, parcel-level prior vs. proposed zoning comparisons, and factual objection drafts, while explicitly separating master-plan land-use consultation from cadastral boundary demarcation and land-acquisition processes (such as RFCTLARR Act, 2013 proceedings).

## Records
- **Plan or change notice version** (`planVersion`): `planKey`, plan/notice title, version or amendment label, legal stage (`prior_approved`, `proposed_draft`, `amended_draft`, `final_notified`, `superseded`), issuing authority, affected zone/sector/ward, gazette reference, notification date, public hearing date and venue, objection deadline, submission channel and exact notice instructions, primary map sheet reference, coordinate projection/CRS, total pages, official URL, and online check date. Supports side-by-side comparison.
- **Zoning change comparison** (`zoningChange`): linked `planKey`, version label, affected zone, parcel/survey/khasra/plot identifier (preserving sub-divisions such as `142/1`), source map sheet reference, grid cell/legend item, coordinate projection/CRS (`wgs84_lonlat`, `epsg_3857`, `utm_wgs84`, `local_grid`), UTM zone, coordinates, prior approved/current zoning (`IN FORCE`), proposed draft zoning (`PROPOSED`), legal status (`proposed_only`, `amended_in_draft`, `approved_final`, `retained_prior`), notice date, and exact source citation. Supports side-by-side comparison.
- **Notice or map-legend citation** (`noticeExtract`): document title/key/version label, extracted item category, page or map-sheet serial number, verbatim words, stated date, extraction confidence (`exact`, `typed`, `summary`), and second-person review status.
- **Factual objection draft** (`objectionDraft`): linked `planKey`, parcel identifier, map sheet reference, factual ground category, factual objection statement referencing map sheet/parcel/prior-vs-proposed zoning, specific requested change, supporting official citation, chosen submission channel from the notice, submission date, acknowledgement reference, and a private reminder excluded from printed/copied packets.

## What it works out
- **Approved vs. proposed zoning distinction**: keeps `prior_approved` and `final_notified` plans separate from `proposed_draft` and `amended_draft` notices, states explicitly when prior approved zoning remains in force, and flags any `zoningChange` marked `approved_final` while linked only to draft notices.
- **Map projection and coordinate checks**: validates WGS-84 bounds (`6..38 N`, `68..98 E`) and swapped lat/lon, converts Web Mercator (`EPSG:3857`) coordinates to WGS-84 via `convertWebMercatorToWgs84()`, checks India UTM zones (`42N–47N`) and metric bounds, warns against plotting `local_grid` coordinates directly on WGS-84 maps, flags missing CRS or partial/`(0, 0)` coordinates, and flags mixed projections within the same `planKey`.
- **Amended plan versions and corrigenda**: orders draft and amended notices by `notificationDate`, tracks amended objection deadlines and hearing dates with full history, and refuses to pick a latest draft when versions lack notification dates or conflict on the same day.
- **Parcel lookup ambiguity**: normalizes common prefixes (`Survey No.`, `Sy. No.`, `Khasra`, `Plot`, `CTS`) while preserving sub-division suffixes (`/`), flags missing map sheet references, cross-sheet/cross-zone parcel collisions, parent vs. sub-division ambiguity (`142` vs. `142/1`), conflicting entries on the same parcel and sheet, and unresolved or ambiguous parcel lookups from objection drafts.
- **Objection deadline boundaries**: evaluates `evaluateDeadline()` for open windows, closing soon (`<= 3` days), due today (`0` days remaining), passed deadlines (`< 0` days), inverted notification/deadline dates, missing submission channels, and objection submission timing relative to the settled deadline (before, exact last day, or after).
- **Document citations and privacy guard**: matches extracts to plan versions, flags missing documents, missing/out-of-range page numbers, unreviewed scans, and own summaries, enforces supporting citations on objection drafts, blocks personal identifiers (Aadhaar, PAN, phone, email, IFSC) at input, and omits `privateNote` from exported packets.

## Sources (checked 2026-12-19)
- Ministry of Housing and Urban Affairs (`https://mohua.gov.in/`): URDPFI Guidelines and AMRUT GIS-based Master Plan formulation guidance.
- Town and Country Planning Organisation (`https://tcpo.gov.in/`): GIS master-plan standards and land-use classification guidance.
- India Code (`https://indiacode.gov.in/`): Central and State Town & Country Planning / Urban Development Acts and the separate RFCTLARR Act, 2013.
- Local Government Directory (`https://lgdirectory.gov.in/`): Official urban local body and ward directory.
- CPGRAMS (`https://pgportal.gov.in/`): Central public grievance portal for central planning authorities.
- National Legal Services Authority (`https://nalsa.gov.in/`): Free legal aid through State and District Legal Services Authorities (helpline 15100).

## Limits
This explorer organises published plans, change notices, map citations, and factual objection drafts entered by the user. It does not read PDFs or GIS shapefiles automatically, does not verify land title or cadastral boundaries, and does not submit objections to any authority portal.
