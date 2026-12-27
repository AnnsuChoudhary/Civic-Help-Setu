# Road Excavation Permit and Post-Work Restoration Compliance Tracker (#4295)

## 1. Repository Inspection & Overlap Analysis

Before expanding `#4295`, existing roadwork and road-excavation modules across Civic Help Setu were inspected and preserved intact:

| Existing Module / Route | Current Behaviour | Why It Does Not Already Cover #4295 |
|-------------------------|-------------------|---------------------------------------|
| `/roadworks` (`src/pages/RoadworkNoticeboard.jsx`, `src/services/roadworkNoticeService.js`, `#2841`) | Synthetic demonstration noticeboard listing ward roadworks, affected segments, and diversions. | Uses demonstration schedule data; does not verify permit-vs-site dates, utility ownership, safety barriers, or restoration completion certificates, nor prepare private resident checklists. |
| `/learn/road-excavation-tracker` (`src/features/roadExcavation/*`, `api/_lib/handlers/road-excavation-tracker.js`, `#4315` baseline) | Minimal 2-city (`TN`, `MH`) learning view with 6 records, PNG-only preview, non-persistent page draft, and root-only review endpoint. | Lacked multi-state coverage, separated 5-tier authority mapping (`central`, `state`, `district`, `municipal`, `institutional`), configurable volatility-based freshness thresholds, multi-format magic-byte evidence checks, editable reviewed summary gating, per-user isolated `localStorage` persistence, appeal receipts, field-diff audit trail, multilingual locale bundles, and top-level `App.jsx`/`Navbar.jsx`/`Services.jsx` integration. |
| `/learn/road-excavation-utility-restoration-explorer` (`src/features/roadExcavationUtilityExplorer/*`, `#6109`) | Exploration workbench combining policy references with illustrative synthetic demo permits and client-side role preview. | Client-side only (no server-side Clerk RBAC or Firestore moderation/appeal receipts), lacks site barrier & restoration comparison workflow, and lacks browser evidence sanitization. |
| `/learn/road-cutting-utility-restoration` (`src/features/5557-road-cutting-utility-restoration/`), `src/features/3142-road-cut-permission-tracker/` (unrouted), and `issue-5221-road-excavation-reinstatement-monitor.js` | Static enquiry guides or unrouted session checklists. | No authoritative multi-state catalog, configurable freshness blocking, EXIF stripping, or server-backed maintainer review workflow. |
| `src/services/upRoadCutService.js` & `src/services/excavationPermitConflictService.js` (`#2773`) | Pure service utilities (trench hazard scoring `assessRoadCutSafetyRisk` and spatial/temporal permit conflict detection). | Utility engines only; `assessRoadCutSafetyRisk` is reused as a non-binding safety cue inside `roadExcavationEngine.js`. |

## 2. User Journey & 5-Tier Jurisdiction Mapping

Open `/road-excavation-tracker` (aliases `/road-excavation-compliance`, `/services/road-excavation-tracker`, or `/learn/road-excavation-tracker`):

1. **Discover road custodian & authority tier:** Confirm whether the excavated road belongs to a Municipal Corporation, State PWD, District/Panchayat office, National Highway (MoRTH/NHAI), or Institutional estate:
   - **Municipal (`municipal`):** Brihanmumbai Municipal Corporation (`mcgm.gov.in` Trench Policy p. 59 dated `2023-05-18`, complaint procedure `1916`, MyBMC status), Greater Chennai Corporation (`chennaicorporation.gov.in` Roadcut SOP, PGR registration/status `1913`), Municipal Corporation of Delhi (`mcdonline.nic.in`, marked `partial`), and BBMP Bengaluru (`bbmp.gov.in`, marked `partial`).
   - **District (`district`):** District Collectorate / PWD Executive Engineer coordination (`missing` — Civic Help Setu does not invent or bundle district engineer phonebooks; residents confirm on their State portal).
   - **State / UT (`state`):** Maharashtra Aaple Sarkar (`aaplesarkar.mahaonline.gov.in`), Tamil Nadu CM Cell (`cmcell.tn.gov.in`), Delhi PGMS (`pgms.delhi.gov.in`), Karnataka iPGRS (`ipgrs.karnataka.gov.in`), UP Jansunwai (`jansunwai.up.nic.in`), and West Bengal (`wb.gov.in`, marked `partial`). Unlisted states show explicit unavailability without guessing URLs.
   - **Central (`central`):** MoRTH (`morth.nic.in`), MoHUA (`mohua.gov.in`), CPWD (`cpwd.gov.in`, marked `partial`), CPGRAMS (`pgportal.gov.in` for central bodies/NHAI), and Central RTI Online (`rtionline.gov.in`, explicitly marked `unsupported` for municipal street permits).
   - **Institutional (`institutional`):** Campus, industrial estate, cantonment, or private enclave roads governed by institutional facilities management (`partial`, municipal channels do not apply unless publicly handed over).
2. **Compare permit, utility, barriers & restoration:** Requires BOTH a confirmed permit record (`published_permit` or `amended_permit`) and matching stretch (`same_stretch`) before comparing permit window dates. Excavation end date is kept strictly separate from restoration deadline and documented completion sign-off.
3. **Inspect sources & freshness:** Configurable review windows flag stale records visibly and set `canPresentAsCurrentVerified: false`. Official requirements, resident tips, maintainer provenance notes, and scope limits remain separate.
4. **Prepare private evidence & editable summary:** Validate `.jpg`, `.jpeg`, `.png`, `.webp`, `.pdf` locally via magic bytes & PNG IHDR checks, strip raster EXIF metadata via `<canvas>` redraw, explain remaining visual/PDF exposure, edit the neutral summary, and confirm review before copying, downloading, or printing.
5. **Submit externally & appeal discrepancies:** Civic Help Setu never files applications or complaints automatically; external links state `(leaves Civic Help Setu)`. Residents can file zero-PII `source_correction` or `classification_appeal` requests (`REX-COR-XXXX-XXXX`).

## 3. Data Provenance, Freshness Policy & Moderation Ownership

- **Maintainer Ownership:** Municipal & Public Infrastructure Content Maintainers own `src/data/roadExcavationCatalog.js` (`ROAD_EXCAVATION_CATALOG_VERSION = '2026.12.2'`).
- **Required Provenance Fields:** `source.title`, `source.issuingAuthority`, `source.jurisdiction`, HTTPS `source.url` (or `null` when unavailable), `source.publicationDate` (`null` when unconfirmed), `source.lastVerifiedDate`.
- **Configurable Freshness Intervals (`FRESHNESS_MAX_AGE_DAYS`):**
  - `grievance_helpline`: 30 days
  - `permit_procedure_sop`: 60 days
  - `restoration_inspection_norm`: 90 days
  - `statutory_national_policy`: 180 days
- **Ingestion & Deduplication:** `importRoadExcavationSourceBatch()` enforces stable IDs (`^REX-[A-Z0-9]{2,6}-[A-Z0-9]{2,12}-\d{3}$`), strict ISO calendar dates (`publicationDate <= lastVerifiedDate`), HTTPS-only URLs without credentials, and collapses identical duplicates while rejecting conflicting duplicate IDs.
- **Maintainer Workflow & Audit Trail:** `/api/road-excavation-tracker/review` and `/correction-decision` enforce Clerk JWT authentication + `publicMetadata.role === 'admin'` + server-side jurisdiction checks, optimistic concurrency (`expectedRevision`, HTTP `409`), terminal retirement unless explicitly `reopen`ed, and append-only audit entries in `roadExcavationAudit/{auditId}` recording actor ID, timestamp, reason, and `from -> to` field diffs.

## 4. Privacy Boundaries & Known Limitations

- **No Government Submission / No Compliance Certification:** All entries are resident observations; Civic Help Setu does not establish statutory violations, deadlines, fees, or penalties.
- **Zero-PII Minimization:** No Aadhaar, passwords, OTPs, payment details, personal names, phones, or emails are collected or accepted (`scanForSensitiveInput()` blocks UI saves and API submissions).
- **Evidence Exposure Limits:** Raster canvas redraw strips EXIF/GPS/camera tags where supported, while visible faces, vehicle plates, house numbers, and street signs remain unless manually redacted; PDF internal metadata is not stripped in-browser (explicit warning shown). Raw file bytes never enter `localStorage` or network requests.
- **Per-User Storage Isolation & Rate Limiting:** Browser drafts in `chs_road_excavation_tracker_v1` are allowlisted in `sensitiveStorageGuardService.js` (`consentRequired: true`) and isolated per `userId` / `guest`. Public write endpoints use rate limiting (`12` requests/min/instance) and single-flight deduplication in `api/_lib/abuseGuard.js`.
- **Unofficial Translations:** `en`, `hi`, `bn`, `ta` UI labels and plain-language summaries are convenience aids only and never replace authoritative government wording.

## 5. Versioning, Migration & Rollback Strategy

- **Backward Compatibility:** Preserves `/learn/road-excavation-tracker`, `#4315` legacy root `GET`/`POST /api/road-excavation-tracker` routes, `src/features/roadExcavation/catalog.js`, and `src/features/roadExcavation/plan.js` exports, plus `#2841` `/roadworks` and `#6109` explorer routes intact.
- **Firestore Security (`firebase/firestore.rules`):** `roadExcavationReviews/{recordId}`, `roadExcavationCorrections/{receiptCode}`, and `roadExcavationAudit/{auditId}` deny all client SDK reads/writes (`allow read, write: if false;`).
- **Schema Evolution & Rollback:** Increment `ROAD_EXCAVATION_SCHEMA_VERSION` / `ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION` with reader-side upgraders; retire obsolete source IDs instead of deleting them. Roll back by reverting the `#4295` branch commit without altering unrelated services or Firestore audit history.

## 6. Measurable Acceptance Checks

| Dimension | Measurable Acceptance Check |
|-----------|-----------------------------|
| Correctness | 100% of `ROAD_EXCAVATION_SOURCE_CATALOG` passes `importRoadExcavationSourceBatch()` with 0 errors/conflicts; stale, future, missing, or conflicting sources force `canPresentAsCurrentVerified: false`; deterministic search ranking includes `rankingExplanation`; comparison blocks date checks unless permit is published/amended on the same stretch. |
| Privacy & Security | 0 PII tokens accepted on `/corrections` or `/review`; 0 raw upload bytes stored in `localStorage` or transmitted; per-user draft isolation verified; Clerk `admin` + jurisdiction scoping enforced server-side (`401`/`403`/`409`/`429`). |
| Accessibility | Single `<h1>`, paired `<label htmlFor>`/`id`, arrow/Home/End keyboard `tablist`, `aria-live="polite"` announcements, `:focus-visible` outlines, responsive layouts at mobile/tablet/desktop with zero horizontal overflow. |
| Resilience & Performance | Lazy-loaded page and learn routes; graceful recovery across `loading`, `empty`, `partial_offline`, `network_error`, and `server_error` (`503`) states; low-bandwidth toggle supported. |
| Maintainability | Pure shared engine (`roadExcavationEngine.js`) reused by React UI and Node ESM API handler; legacy `/learn/road-excavation-tracker` and root API routes preserved; unit, integration, API, accessibility, and regression suites pass cleanly. |
