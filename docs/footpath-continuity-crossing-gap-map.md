# Public City Footpath Continuity and Accessible Crossing Gap Mapping Tool (#5232)

## 1. Scope & Relationship to Existing Modules

Issue `#5232` delivers an end-to-end **route-segment continuity & accessible crossing gap workspace** mounted at `/footpath-continuity-map` (aliases `/services/footpath-continuity-map`, `/learn/5232-public-city-footpath-continuity-crossing-gap-map`).

Existing Civic Help Setu pedestrian tools remain intact without overlap:
- `/pedestrian-barrier-map` (`#757`): Ward-level Dijkstra routing prototype.
- `/footpath-resolution` (`#4296`): Schematic 5-link (`A-B-C-D / A-E-D`) encroachment complaint planner.
- `/footpath-continuity-map` (`#5232`): Versioned segment-and-crossing provenance workspace with individual accessible feature tracking, strict separation of verified vs unverified community observations, duplicate report linking, geometry continuity edge-case checks, reporter location coarsening, municipal repair commitment tracking, and server-side Clerk RBAC moderation.

## 2. Safety & Non-Goals

- **No unverified safety claims:** Route gaps, crossings, and segments without current dated verified evidence are strictly classified as `Unassessed — Evidence Required (Not Classified Safe/Unsafe)`.
- **No fabricated official datasets:** All curated links use verified `.gov.in` / `.nic.in` portals; district PWD directories without verified machine-readable feeds retain `url: null`.
- **Not a government portal:** Civic Help Setu never files municipal complaints or certifies legal accessibility compliance. Outbound official links are labeled `(leaves Civic Help Setu)`.

## 3. Data Ownership & Source-Review Cadence

- **Data Ownership:** Civic Help Setu Urban Accessibility & Municipal Infrastructure Maintainers (`src/features/5232-public-city-footpath-continuity-crossing-gap-map/catalog.js`, `schemaVersion: 1`, `catalogVersion: 2026.12.5232`).
- **Source-Review Cadence (`FRESHNESS_WINDOWS_DAYS`):**
  - `obstruction_report`: **30 days**
  - `repair_commitment`: **45 days**
  - `crossing_gap`: **60 days**
  - `footpath_segment` & `amendment_notice`: **90 days**
  - Records missing `lastVerifiedDate`, carrying future verification dates, or exceeding their review window are automatically flagged stale and downgraded from current verified evidence.

## 4. Moderation Responsibilities & Audit Trail

- Server routes (`/api/footpath-continuity-map/queue`, `/audit`, `/records`, `/moderate`) enforce Clerk JWT verification (`defaultVerifyApprovalActor`) requiring `inspector` or `admin` role and matching jurisdiction (`isJurisdictionPermitted`). Cross-jurisdiction writes return `403`; stale concurrent writes (`expectedVersion` mismatch) return `409`.
- Public observation/correction/duplicate-proposal intake (`POST /api/footpath-continuity-map/observations`) enforces rate limiting (`12 req / 60s`), `24 KB` payload bounds, single-flight deduplication, strict PII rejection, and reporter location coarsening.
- Duplicate links and superseding notices preserve all historical versions in append-only `footpathContinuityAudit` and record `history[]`.

## 5. Privacy, Reporter Location Protection & Local Evidence

- Public map projections and API responses strip raw `reporterCoords`, `reporterLat`, `reporterLng`, `deviceLocation`, `exactHomeAddress`, `reporterEmail`, `reporterPhone`, and `privateNotes`, snapping public corridor anchor zones to a `~250m` (`0.0025°`) grid (`protectReporterLocationForMap`).
- Local device drafts, checklist ticks, user-entered reminders (distinct from official dates), and stripped evidence metadata are stored isolated per `user:<id>` / `guest` under `localStorage` key `chs_footpath_continuity_map_v1` (allowlisted in `sensitiveStorageGuardService.js`).
- Evidence uploads (`JPG`, `PNG`, `WEBP`, `PDF`, max `2 MB`, max `3000×3000 px`) validate magic bytes, block `.svg`/`.html`/executables, and strip raster EXIF/GPS/text chunks locally.

## 6. Geometry Edge Cases Tested

- Zero-length / same-endpoint segments (`ZERO_LENGTH_SEGMENT`)
- Out-of-bounds / `NaN` / `Infinity` coordinates (`INVALID_COORDINATES`)
- Disconnected segment chains & spatial jumps (`DISCONNECTED_NODE_GAP`, `SPATIAL_DISCONTINUITY_GAP`)
- Reversed orientation, overlapping spans, cyclic loops (`A -> B -> A`), and orphaned crossings
- Empty, single-point, and collinear bounding boxes in SVG viewport projection (`projectGeometryToSvg`)

## 7. Known Limitations

- Schematic SVG corridor rendering projects relative node coordinates rather than live tile basemaps or real-time municipal GIS feeds.
- PDF metadata properties and visual identifiers inside photos (faces, door numbers, shopfronts) cannot be automatically redacted in-browser.
- Serverless rate limiting is per warm instance; edge WAF limits are recommended in production.

## 8. Migration & Rollback Steps

- **Storage Isolation:** Device drafts use isolated key `chs_footpath_continuity_map_v1` (`schemaVersion: 1`) without touching `#757` or `#4296` storage keys.
- **Firestore Rules:** Server collections `footpathContinuityRecords`, `footpathContinuityObservations`, and `footpathContinuityAudit` deny all direct client reads/writes in `firebase/firestore.rules`.
- **Zero-Data-Loss Rollback:**
  1. Revert feature branch edits to restore `main` without impacting `/footpath-resolution` or `/pedestrian-barrier-map`.
  2. Retain `footpathContinuityAudit` and `footpathContinuityObservations` as read-only archive history in Firestore.
  3. Exported `.txt` summaries and `.json` checklist backups remain readable offline.
