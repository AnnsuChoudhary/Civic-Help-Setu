# Footpath Encroachment and Accessible Walking Route Resolution Planner (#4296)

## 1. Repository Inspection & Overlap Analysis

Before designing and expanding `#4296`, all existing pedestrian, footpath, and encroachment modules in Civic Help Setu were inspected and preserved intact:

| Existing Module / Route | Current Behaviour | Why It Does Not Already Cover #4296 |
|-------------------------|-------------------|---------------------------------------|
| `/pedestrian-barrier-map`, `/pedestrian-routes`, `/accessible-routes` (`src/pages/AccessibleRouteBarrierWorkspace.jsx`, `src/services/pedestrianRouteEngine.js`, `src/data/pedestrianBarrierSeed.js`, `api/_lib/handlers/pedestrian-barriers.js`, `#757`) | Graph-based Dijkstra routing and barrier moderation over seeded Bengaluru municipal wards (`NODE-101..203` / `SEG-*`). | Scoped to a fixed Bengaluru graph dataset; does not provide multi-state 5-tier custodian mapping (`central`, `state`, `district`, `municipal`, `institutional`), configurable volatility-based freshness gating, private detour checklists, local EXIF stripping, or editable complaint summaries. |
| `/learn/footpath-resolution` (`src/features/footpathResolution/*`, `api/_lib/handlers/footpath-resolution.js`, `#4316` baseline) | Compact 2-city (`TN`, `MH`) learning module with 4 records, PNG-only preview, ephemeral component-memory draft, and root-only review endpoint. | Lacked multi-state coverage, separated 5-tier jurisdiction mapping, volatility-tiered freshness thresholds, multi-format (`JPG`, `PNG`, `WEBP`, `PDF`) magic-byte + EXIF stripping, editable review-gated summaries, per-user isolated `localStorage` persistence, appeal receipts, field-diff audit log, multilingual locale bundles, and top-level `App.jsx` / `Navbar.jsx` / `Services.jsx` integration. |
| `/learn/footpath-encroachment-accessible-pedestrian-route-reporting` (`src/features/footpath-encroachment-accessible-pedestrian-route-reporting/*`) | Session-only 20-task study checklist where residents type their own reference links. | Lacks curated multi-state authoritative catalog, freshness enforcement, schematic route/detour evaluation, evidence sanitization, and server-side maintainer governance. |
| `/municipal-footpath-obstruction-complaint` (`src/pages/FootpathObstructionComplaintGuide.jsx`) | Static 6-step informational guide with 2 central links and unpersisted textarea. | Informational guide only; lacks detour continuity planner, 5-tier routing, evidence checks, JSON backup/restore, or correction/appeal governance. |
| `src/services/footpathContinuityAuditService.js`, `footpathAccessAuditService.js` (`#2722`), `footpathAccessibilityAuditService.js` (`#2742`), `encroachmentInspectionEvidenceService.js` (`#2786`) | Pure domain scoring/triage/inspection utilities (some using `node:crypto` for server-side audit IDs). | Utility engines only without browser UI, multi-state grievance catalog, or resident complaint-preparation workflow. |

## 2. User Journey & 5-Tier Jurisdiction Mapping

Open `/footpath-resolution` (aliases `/footpath-encroachment-planner`, `/services/footpath-resolution`, or `/learn/footpath-resolution`):

1. **Tab 1 — Sketch Blocked Footpath & Authority Map:**
   - Select State/UT, road/walkway custodian (`municipal`, `state_pwd`, `national_highway`, `district_panchayat`, `institutional`, `unknown`), footpath issue category, and accessibility focus (`wheelchair_or_wheeled`, `low_vision_tactile`, `stroller_or_senior`, `general_pedestrian`).
   - Sketch link conditions across primary path `A → B → C → D` and alternative bypass `A → E → D`, then record the four detour access checks (`Step-free with usable ramps`, `Clear width and firm surface`, `Crossings usable`, `Wayfinding and tactile cues checked`), dates (`observationDate`, `reportedDate`, `recheckedDate`), progress stage, and neutral facts.
   - Displays separated 5-tier authority cards:
     - **Municipal (`municipal`):** BMC (`portal.mcgm.gov.in`, helpline `1916`), GCC (`erp.chennaicorporation.gov.in`, helpline `1913`), BBMP (`bbmp.gov.in`, `partial`), MCD (`mcdonline.nic.in`, `partial`).
     - **District (`district`):** District Collectorate / PWD Division (`url: null`, `verificationStatus: 'missing'` — never fabricates unverified district phonebooks).
     - **State / UT (`state`):** Maharashtra Aaple Sarkar (`partial`), Tamil Nadu CM Cell (`partial`), Karnataka DULT (`partial`) & iPGRS (`verified`), Delhi PGMS (`verified`), UP Jansunwai (`verified`), West Bengal (`partial`). Unlisted States/UTs display an explicit unavailability alert.
     - **Central (`central`):** MoHUA (`mohua.gov.in`), DEPwD (`disabilityaffairs.gov.in`), MoRTH (`morth.nic.in`), CPGRAMS (`pgportal.gov.in` for central bodies/NHAI only), and Central RTI (`rtionline.gov.in`, explicitly marked `unsupported` for local footpath complaints).
     - **Institutional (`institutional`):** University campuses, cantonments, hospitals, and industrial estates managed by facilities/estate offices (`partial`, `url: null`).
2. **Tab 2 — Official Sources, Freshness & Appeals:**
   - Search by plain-language phrase/synonym (`wheelchair`, `ramp`, `tactile`, `encroachment`, `1913`, `1916`), State/UT, authority tier, category, verification status, freshness state, or record ID (`FPR-...`).
   - Deterministic sorting (`relevance`, `authority_tier`, `last_verified_desc`, `id_asc`) with explicit ranking explanation.
   - Every record separates `Official requirement`, `Explanatory planning tip (non-statutory)`, `Maintainer note`, and `Scope limitation`.
   - Zero-PII public correction & classification appeal form (`POST /api/footpath-resolution/corrections`) issuing receipt `FPR-COR-XXXX-XXXX`.
   - Server-authorized Maintainer Review Queue & Append-Only Audit Log (`FootpathSourceReviewQueue.jsx`).
3. **Tab 3 — Private Evidence & Checklist:**
   - Interactive 6-item preparation checklist.
   - Local browser-only file validation (`JPG`, `PNG`, `WEBP`, `PDF`, max 2 MB, max `3000×3000` px) using magic-byte verification, PNG IHDR dimension checks, and automatic raster EXIF/GPS/comment metadata stripping via canvas redraw and `stripJpegMetadataBytes` / `stripPngMetadataBytes`. Explicitly explains remaining visual/PDF exposure.
   - Per-user isolated `localStorage` draft storage (`chs_footpath_resolution_v1`, scoped per `user:<id>` vs `guest` and checked by `sensitiveStorageGuardService.js`) plus JSON backup export/restore (stripping imported `references` and re-attaching current catalog citations).
4. **Tab 4 — Editable Summary & Export:**
   - Auto-generated neutral observation summary containing issue category, schematic main/detour observations, dates, evidence metadata inventory, and current verified citations (excluding stale/retired entries).
   - Live PII guard blocks copying/exporting if personal identifiers are edited in.
   - Copy, `.txt` download, and print are gated behind a mandatory user review confirmation checkbox (`onCopy` protected).

## 3. Data Provenance, Freshness Policy & Moderation Ownership

- **Catalog Owner:** Civic Help Setu Accessibility & Municipal Infrastructure Maintainers (`src/data/footpathResolutionCatalog.js`, version `2026.12.1`, schema `1.0.0`).
- **Source Freshness Policy (`FRESHNESS_MAX_AGE_DAYS`):**
  - `grievance_helpline`: **30 days** (complaint forms and helplines)
  - `encroachment_sop`: **60 days** (municipal encroachment procedures)
  - `accessibility_standard_guideline`: **90 days** (urban pedestrian accessibility guidance)
  - `statutory_national_policy`: **180 days** (central ministry and RPwD portals)
  - Any record exceeding its interval or carrying a future verification date or non-`verified` status has `canPresentAsCurrentVerified: false`, displays a danger banner, and is excluded from verified summary citations.
- **Moderation & Audit Governance:**
  - Server-side Clerk JWT + `publicMetadata.role === 'admin'` + `publicMetadata.jurisdiction` checks (`authorizeMaintainer` + `isJurisdictionPermitted`). Email and display name are never used for privilege checks.
  - Review transitions (`approve`, `correct`, `needs_correction`, `retire`, `reopen`) require optimistic `expectedRevision` matching (`409` on conflict) and write field-level diffs (`computeRecordDiff`), `reviewer`, `reason`, and UTC ISO timestamp to append-only `footpathResolutionAudit`.
  - Public write endpoint `/api/footpath-resolution/corrections` enforces IP-keyed rate limiting (`12 req / 60s`), `16 KB` payload cap, PII screening, and single-flight deduplication.
  - Legacy root `GET`/`POST /api/footpath-resolution` remains backward-compatible with `#4316` contracts (`reviews.test.js`).

## 4. Privacy, Known Limitations & Security Controls

- **Zero-account, private-by-default:** Citizens need no account to sketch routes, check sources, prepare stripped local evidence, or export summaries.
- **No government submission:** Civic Help Setu never files complaints; external links explicitly indicate `(leaves Civic Help Setu)`.
- **Language boundary:** UI navigation and labels provide genuine translations in `en`, `hi`, `bn`, and `ta`, while official portal requirements and legal citations stay in authoritative English with `<UntranslatedBadge />` disclosure (no silent machine translation).
- **Known limitations:**
  - Schematic A–B–C–D / A–E–D model does not perform live GPS tracking or real-time street-closure ingestion.
  - Visual content in photos (faces, house numbers, shop signs, vehicle plates) and PDF metadata properties cannot be automatically redacted in-browser and require manual review.
  - District PWD directories and municipal fee/deadline charters remain explicitly marked `missing` or unverified until locally verified.
  - In-memory rate limiting in serverless instances runs per warm instance; edge/distributed WAF limits are recommended in production.

## 5. Migration & Rollback Strategy

- **Schema & Storage Compatibility:**
  - Browser drafts live under `localStorage` key `chs_footpath_resolution_v1` with `schemaVersion: 1` and per-user scopes (`guest`, `user:<id>`), leaving prior routes (`/pedestrian-barrier-map`, `/municipal-footpath-obstruction-complaint`) untouched.
  - Server collections `footpathResolutionReviews`, `footpathResolutionCorrections`, and `footpathResolutionAudit` are locked against direct client read/write in `firebase/firestore.rules`. Legacy `#4316` docs without `statusOverride` are handled cleanly by `extractReviewOverlays`.
- **Zero-Risk Rollback:**
  1. Revert the feature branch commit(s) to restore the `#4316` `/learn/footpath-resolution` baseline without touching `/pedestrian-barrier-map` or unrelated services.
  2. Retain `footpathResolutionAudit` and `footpathResolutionCorrections` in Firestore as read-only server audit history; no destructive migration or data wipe is required.
  3. Users' exported `.txt` summaries and `.json` checklists remain self-contained and human-readable offline.

## 6. Measurable Acceptance Checks

| Dimension | Measurable Criterion | Verification Method |
|-----------|----------------------|---------------------|
| Correctness | Strict schema/URL/ISO-date validation rejects invalid records and conflicting duplicate IDs; stale sources blocked from verified presentation; 5-tier jurisdictions separated | `src/services/footpathResolutionEngine.test.js` & `src/data/footpathResolutionFixtures.js` |
| Privacy & Security | Zero PII accepted in notes/corrections/exports; raster EXIF stripped; executables/HTML/SVG rejected; per-user isolated drafts; server-side Clerk RBAC + jurisdiction scoping + rate limits + `409` concurrency check | `src/services/footpathResolutionEvidenceService.test.js`, `tests/footpath-resolution-api.test.js`, `npm run lint:security` |
| Accessibility | Single `<h1>`, paired `<label htmlFor>`, keyboard `tablist` (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `aria-live="polite"`, `role="alert"`, responsive grids (`360px`/`768px`/`1280px`) with zero horizontal overflow | `src/features/footpathResolution/Navigator.test.jsx`, `src/pages/FootpathResolutionPage.test.jsx` |
| Resilience & Regression | Graceful handling of `loading`, `empty`, `partial_offline`, `network_error`, and `server_error` (`503`); existing pedestrian/footpath routes, `Navbar`, `Services`, `RouteMetadata`, `locales`, `diagnostics`, and `api/[...path].js` remain green | `tests/footpath-resolution-regression.test.jsx`, `src/features/footpathResolution/reviews.test.js`, `plan.test.js`, `npm test`, `npm run build` |
