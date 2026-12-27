# Streetlight Failure Mapping and Repair Service-Level Monitor (#4294 / #4314)

## 1. Repository Reconnaissance & Overlap Justification

Before building #4294, every existing streetlight route, component, service, and data module in Civic Help Setu was inspected and preserved untouched:

| Existing Module / Route | Current Behaviour | Why It Does Not Already Cover #4294 |
|-------------------------|-------------------|---------------------------------------|
| `src/pages/StreetlightOutageWorkspace.jsx` (`/streetlights`, `/streetlight-outages`, `/services/streetlight-outages`), `src/services/streetlightService.js`, `src/data/streetlightSeedData.js` | Demo municipal cluster & work-order dashboard using synthetic `WARD-042` poles and a local role switcher. | Does not provide multi-state authoritative public sources, configurable freshness intervals, 5-tier jurisdiction mapping, local EXIF-stripped evidence handling, editable user-reviewed summaries, or server-enforced maintainer diff audits. Kept untouched. |
| `src/pages/StreetlightOutageReportingWorkspace.jsx` (`/streetlight-outage-reports`, `/report-streetlight`), `src/services/streetlightOutageWorkflow.js`, `src/data/streetlightOutageJurisdictions.js` (#2744) | Synthetic `Demo City` coordinate-based outage reporting & municipal review with zero attachments. Links to `/learn/streetlight-repair-monitor`. | Lacks authoritative multi-state source citations, staleness blocking, 5-tier jurisdiction routing, accessibility impact checklists, editable export summaries, and appeal workflows. Kept untouched. |
| `src/features/public-streetlight-fault-reporting/` (`/learn/public-streetlight-fault-reporting`) | Static 20-item checklist where users manually enter local source URLs in `localStorage`. | No curated authoritative source catalog, no ward failure cell mapping, no SLA clock analysis, no evidence stripping, and no maintainer API. Kept untouched. |
| `src/features/streetlightOutageClusterMap/` (`/learn/streetlight-outage-cluster-map`, #5463) | Illustrative cluster & commitment viewer referencing national portals (`mohua.gov.in`, `powermin.gov.in`, `pgportal.gov.in`, `rtionline.gov.in`). | No multi-state local municipal portals, no per-user isolated ward cell chronology or repeat-outage/IST clock engine, no EXIF-stripped file upload check, no editable summary, and no server review API. Kept untouched. |
| `src/features/streetlightEnergyAudit/` (`/learn/streetlight-energy-audit-explorer`, #6230) | Demo LED/energy audit disclosure explorer. | Focuses on energy/contract metrics rather than citizen outage mapping, accessibility barriers, or service-level follow-up. Kept untouched. |
| `src/features/streetlightMonitor/` baseline (#4314) at `/learn/streetlight-repair-monitor` | Initial prototype covering 2 cities (`TN`, `MH`) with 6 flat tuple rows, in-memory-only drafts, PNG-only canvas preview, non-editable `<pre>`, and minimal `GET`/`POST` review endpoints. | Lacked top-level Civic Help Setu integration (`App`, `Navbar`, `RouteMetadata`, `Services`, `en/hi/bn/ta` locales, `sensitiveStorageGuardService`, `diagnostics`, `firestore.rules`), 5-tier jurisdiction separation, multi-state versioned schema & migration/rollback, configurable volatility freshness blocking stale facts, deterministic ranking explanation, JPEG/WebP/PDF validation & EXIF stripping, editable reviewed summaries, automated classification appeals, and field-level `who/what/when/reason` audit logs. Upgraded in place while preserving `/learn/streetlight-repair-monitor` and #4314 API/module exports. |

## 2. User Journey & 5-Tier Jurisdiction Mapping

- **Integrated Routes:** `/streetlight-repair-monitor`, `/streetlight-failure-monitor`, `/services/streetlight-repair-monitor`, and backward-compatible `/learn/streetlight-repair-monitor`
- **API Base:** `/api/streetlight-repair-monitor`

### Four-Step Citizen & Helper Journey
1. **Discover & Map Jurisdiction:** Select state/municipality, issue type (`broken_streetlight`, `dark_stretch`, `repeat_outage`, `accessibility_concern`, `flickering_or_dim`, `pole_or_wiring_hazard`, `repair_verification`, `escalation_or_rti`), and road/site ownership (`municipal_street`, `highway_arterial`, `campus_or_estate`, `unknown_ownership`).
   - **Municipal:** Greater Chennai Corporation (`tn-*`), Brihanmumbai Municipal Corporation (`mh-*`), Municipal Corporation of Delhi (`dl-mcd-portal`, marked `conflicting` due to multi-agency Delhi road ownership), BBMP (`ka-bbmp-portal`, `partial`), KMC (`wb-kmc-portal`, `partial`). Unlisted states show explicit unavailable notices without substituting another city's portal.
   - **Institutional:** Campus, railway, metro, port, industrial estate, and private layout lights (`in-inst-facilities`, marked `unsupported` for municipal ward portals).
   - **District:** District Collectorate / Road Safety coordination (`in-district-coordination`, explicitly marked `missing` for individual district portal URLs).
   - **State / UT:** State integrated grievance portals (`up-jansunwai-state`, `partial`).
   - **Central:** MoHUA (`in-mohua-urban`), Ministry of Power (`in-powermin-lighting`), NHAI/MoRTH (`in-nhai-highway`), CPGRAMS (`in-cpgrams-escalation`), and Central RTI Online (`in-rti-records`).
2. **Verify Authoritative Sources & Freshness:** Every card separates official source requirements, unofficial plain-language tips, community observation boundaries, and maintainer notes. Stale, disputed, retired, incomplete, or review-unavailable records display a prominent warning and withhold stale values from being shown as current verified facts.
3. **Map Ward Cells & Prepare Private Evidence:** Use a public ward code and 9-cell compass grid (`NW`..`SE`) to record dated observations, accessibility concerns, complaint receipts, and official repair records in IST. Evidence uploads validate extension, MIME type, size (`<= 2 MB`), magic bytes, and PNG IHDR dimensions (`<= 3000 px`), safely reject executables/SVG/HTML, strip image metadata locally via `imageMetadataStripper.js`, and disclose residual pixel/PDF exposure before selection.
4. **Edit, Review & Submit Externally:** Generate a structured summary containing issue category, IST dates, accessibility concerns, evidence inventory, and preserved official source citations. Users can edit the summary freely and must tick the review confirmation before copying, downloading, or printing. External links explicitly state when the user leaves Civic Help Setu.

## 3. Data Provenance, Freshness Policy, Ownership & Moderation

- **Catalog Owner:** Civic Help Setu Municipal Content Maintainers (`src/data/streetlightMonitorCatalog.js`, schema `2.0.0`, catalog `2026.12.27`).
- **Configurable Volatility Freshness Tiers (`FRESHNESS_TIERS`):**
  - `live_outage_notice`: 7 days
  - `portal_helpline`: 30 days
  - `repair_sla_circular`: 30 days
  - `municipal_directory`: 45 days
  - `statutory_framework`: 90 days
- **Ingestion & Deduplication:** `ingestCatalogRecords` validates schema version, stable kebab-case IDs, enumerations, HTTPS approved government hosts, real calendar dates (`published <= lastVerifiedDate <= referenceDate`), collapses identical duplicates, and throws on conflicting duplicate definitions.
- **Moderation & Audit Trail:**
  - Public `POST /api/streetlight-repair-monitor/corrections` allows zero-PII source flags and automated-classification appeals (`repeat_outage_flag`, `sla_clock_evaluation`, `jurisdiction_routing`, `conflict_detection`), protected by IP rate limiting (`12/min`), single-flight deduplication, and `409` optimistic revision checks.
  - Maintainer endpoints (`GET /reviews`, `GET /audit`, `POST /review`, `POST /correction-decision`) enforce Clerk JWT verification, `admin` role via `publicMetadata`, and jurisdiction scope server-side (`401`/`403`), writing `who` (`actorId`), `whatChanged` (before/after field diff), `when` (ISO timestamp), and `reason` to Firestore Admin collections (`streetlightMonitorReviews`, `streetlightMonitorCorrections`, `streetlightMonitorAudit`), all locked down (`allow read, write: if false;`) in `firebase/firestore.rules`.

## 4. Schema Migration, Rollback & Known Limitations

- **Migration (`v1 -> v2`):** `migrateDraftV1ToV2` upgrades `#4314` cell drafts (`area`, legacy labels) to v2 schema (`state`, typed issue/event/impact/proof enums, checklist IDs, evidence inventory) without losing chronology or notes.
- **Rollback (`v2 -> v1`):** `rollbackDraftV2ToV1` converts `Tamil Nadu` (`TN`) and `Maharashtra` (`MH`) v2 drafts back to v1 shape; unsupported states fail explicitly with a clear error instead of corrupting legacy data. Removing the top-level routes in `src/App.jsx` / `Navbar.jsx` cleanly reverts top-level exposure while retaining restricted server audit records.
- **Known Limitations:**
  - No live Municipal Corporation / DISCOM work-order APIs or pole asset registries exist; timelines rely on user-entered observations and official portal references checked manually by the user.
  - Publication dates remain `null` (`Publication date unavailable`) on transactional portals that do not publish circular dates.
  - PDF metadata cannot be stripped client-side and is explicitly flagged `metadataStripped: false`.
  - Interface translations (`en`, `hi`, `bn`, `ta`) cover labels and navigation only; official source texts remain in English with `UntranslatedBadge` notice.

## 5. Measurable Acceptance Checks

- **Correctness:** 100% of unit, fixture, migration/rollback, and API contract tests pass (`npm test`), verifying rejection of missing fields, duplicate conflicts, bad URLs, invalid/future dates, and stale fact masking.
- **Privacy & Security:** Zero unapproved `localStorage` keys (`sensitiveStorageGuardService.js`), zero raw uploads sent to `/api`, zero PII allowed in notes/corrections/audit logs, server-side Clerk RBAC + rate limiting verified via tests, and `npm run lint:security` passes with 0 warnings.
- **Accessibility:** Keyboard tab navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), semantic heading hierarchy (`<h1>` -> `<h2>` -> `<h3>`), `role="status"`/`role="alert"` live announcements, associated form labels on 100% of inputs, and responsive 360px/768px/1280px layout without horizontal overflow.
- **Maintainability & Regression:** `npm run lint`, `npm run contracts:check`, `npm run build`, and existing `/streetlights`, `/streetlight-outage-reports`, `/services`, and `/learn` tests all pass with zero regressions.
