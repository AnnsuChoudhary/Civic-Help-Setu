# Street Vendor Certificate, Vending Zone and Survey Record Dispute Planner (#4334)

## 1. Repository Inspection & Proof of Non-Overlap

Before designing `#4334`, all existing street-vendor and hawker assets in Civic Help Setu were inspected and preserved intact:

| Existing Module / Route | Current Behaviour | Why It Does Not Implement #4334 |
|---|---|---|
| `/street-vendor-workspace`, `/vendor-eviction-immunity`, `/goods-seizure-reconciler` (`src/pages/StreetVendorWorkspace.jsx`, `streetVendorService.js`, `#892`) | Scores Section 3(3) eviction immunity, Section 19 seized-goods holding fees, and generates Section 20 petitions in local vault. | Lacks multi-state 5-tier authority mapping, versioned state/local variations, idempotent import & cross-ref validation, maintainer review queue (`approve`/`reject`/`revise`/`retire`) with audit trail, freshness gating, multi-format EXIF-stripped evidence checks, server-enforced Clerk RBAC, rate-limited public correction/dispute workflow, and multilingual locale integration. |
| `/street-vendor-certificate-renewal-survey` (`StreetVendorRenewalGuide.jsx`), `/street-vendor-certificate` (`StreetVendorCertificateGuide.jsx`, `#4745`), `/municipal-hawker-stall-allocation-notice-guide` (`HawkerStallAllocationGuide.jsx` + `hawkerExplorer/*`) | Static checklists and an MCD/NDMC-only hawker explorer with 2–5 static links. | No multi-state catalog search/filters/deterministic ranking, no per-user isolated draft persistence, no upload validation/EXIF stripping, and no backend moderation or dispute workflows. |
| `/street-vendor-hygiene-directory` (`StreetFoodHygieneDirectoryPage.jsx`) & `/street-vendor-simulator` (`StreetVendorSimulatorPage.jsx`) | Covers FSSAI/FoSTaC food-safety hygiene training/licensing and an educational simulation game. | Distinct domains; neither plans TVC survey/CoV/zone disputes nor provides serverless moderation + EXIF-stripped local file preparation. |
| `/learn/street-vendor-survey-objection` (`#5480`), `/learn/street-vendor-case-workspace` (`#5500`), unmounted `nsoc26-3803-...`, local-only `StreetVendorRenewalAppeals.jsx` | Client-only or unmounted learn workspaces (`nsoc26-3803` is unmounted and fails ESLint parsing). | Zero backend API handler in `api/_lib/handlers/`, zero Firestore rules, zero server-side RBAC, zero rate limiting, zero local EXIF stripping, zero `sensitiveStorageGuardService` allowlisting, and zero `App.jsx`/`Navbar.jsx`/`Services.jsx`/`RouteMetadata.jsx`/`locales` integration. |

## 2. Personas, Roles, Entry Points, States, Outputs & Exclusions

- **Entry points:** `/street-vendor-dispute-planner`, `/vendor-survey-dispute`, `/services/street-vendor-dispute-planner` (linked in `Navbar.jsx`, `Services.jsx`, and `RouteMetadata.jsx`).
- **Personas & roles:**
  - `guest_vendor` (no account required): searches authoritative sources, builds 5-tier dispute plans, strips photo EXIF locally, saves/exports drafts locally, and files zero-PII source corrections/disputes.
  - `signed_in_vendor` (`citizen` role): identical workflows with local drafts strictly isolated under `user:<actorId>`.
  - `maintainer_reviewer` (`admin` role in Clerk `publicMetadata`, enforced server-side): moderates records (`approve`, `reject`, `revise`, `retire`, `reopen`), resolves public corrections/disputes (`resolved`, `dismissed`, `escalated`), and inspects append-only field-diff audit logs.
- **Journey states:** `preparing_records`, `checking_survey_roll`, `verifying_vending_zone`, `drafting_tvc_objection`, `filing_grc_appeal`, `awaiting_written_order`, `closed_for_record`.
- **Outputs:** 5-tier Jurisdiction & Step Authority Map, explainable multi-filter source search, EXIF-stripped local evidence inventory, JSON checklist backup/restore, and an editable dated `.txt`/Print/Copy summary gated behind mandatory user review.
- **Exclusions:** Never files applications, objections, or GRC appeals; never infers survey eligibility, CoV validity, or eviction legality; strictly separates PM SVANidhi micro-credit loans (`LoR`) from statutory CoV rights.

## 3. Jurisdiction & Authority Mapping (5 Tiers)

| Step | Competent Authority Tier | Scope & Boundary |
|---|---|---|
| Statutory framework & CoV vs SVANidhi | `central` | Street Vendors Act 2014 (`indiacode.nic.in`), MoHUA (`mohua.gov.in`, `nulm.gov.in`); PM SVANidhi (`pmsvanidhi.mohua.gov.in`) flagged `unsupported` for CoV; Central RTI (`rtionline.gov.in`) flagged `unsupported` for municipal ULB records. |
| State vending rules & escalations | `state` | Delhi Scheme 2019 & PGMS, Maharashtra Aaple Sarkar, Tamil Nadu CM Cell, Karnataka iPGRS, UP Jan Sunwai; unlisted States/UTs show explicit warning instead of substituting another state. |
| Statutory GRC & legal aid | `district` | Section 20 GRC & DLSA (`SVD-DIST-GRC-019` marked `missing`, `url: null` so unverified local hearing schedules are never fabricated). |
| Municipal survey rolls, CoV & fees | `municipal` | MCD (`155305`), BMC (`portal.mcgm.gov.in`), GCC (`erp.chennaicorporation.gov.in/pgr/`), BBMP (`bbmp.gov.in`, `uncertain`). |
| Ward TVCs & special land agencies | `tvc` | NDMC (`ndmc.gov.in/svs.aspx`, `conflicting` boundary split vs MCD; `2020-07-08` minutes flagged stale) and Section 1(4) Railway/Cantonment/Metro/Port exclusions (`SVD-TVC-INST-020`, `conflicting`). |

## 4. Data Provenance, Freshness Policy & Moderation Governance

- **Catalog owner:** Civic Help Setu Urban Livelihoods & Legal Access Maintainers (`src/data/streetVendorDisputeCatalog.js`, version `2026.12.1`, schema `1.0.0`).
- **Configurable freshness intervals (`FRESHNESS_MAX_AGE_DAYS`):**
  - `tvc_notice_and_survey_roll`: `30` days
  - `municipal_portal_and_helpline`: `30` days
  - `grc_and_appeal_channel`: `60` days
  - `state_vending_scheme`: `90` days
  - `central_statutory_framework`: `180` days
  - Any record exceeding its threshold, missing a date, holding a future date, or carrying status `conflicting`/`uncertain`/`unverified`/`missing`/`unsupported`/`retired` has `canPresentAsCurrentVerified: false`, shows explicit warnings, and is excluded from verified summary citations.
- **Moderation & auditability:** Public `POST /api/street-vendor-dispute-planner/corrections` is IP-rate-limited (`12 req / 60s`), capped at `16 KB`, single-flight deduplicated, and PII-blocked. Maintainer endpoints require verified Clerk JWT + `publicMetadata.role === 'admin'` + jurisdiction check, enforce `expectedRevision` (`409` on conflict), and append field-level diffs to `vendorDisputeReviewAudit`.

## 5. Privacy, Operational Limits, Migration & Rollback

- **Privacy boundaries:** Zero raw uploaded files leave browser memory (`imageMetadataStripper.js` + canvas redraw strips JPEG/PNG/WEBP EXIF/GPS/comments locally); visible image pixels and PDF properties are explicitly disclosed; drafts are scoped per `user:<id>` vs `guest` under `chs_street_vendor_dispute_planner_v1` in `sensitiveStorageGuardService.js`.
- **Language boundary:** Genuine UI labels live in `src/locales/{en,hi,bn,ta}.json`; statutory wording stays in English with `UntranslatedBadge` disclosure.
- **Migration & rollback:** Purely additive client storage (`schemaVersion: 1` with `migrateVendorDraft`) and three server-only Firestore collections (`vendorDisputeSourceReviews`, `vendorDisputeCorrections`, `vendorDisputeReviewAudit`). Reverting the branch cleanly restores prior behavior with zero impact on existing vendor workspaces.

## 6. Measurable Metrics & Manual Test Scenarios

| Dimension | Target / Verification |
|---|---|
| Reliability & Validation | 100% catalog records pass `validateVendorCatalogRecord`; idempotent import rejects conflicts; stale/future/broken records blocked (`streetVendorDisputeEngine.test.js`). |
| Privacy & Security | 0 PII accepted in drafts/corrections/exports; SVG/HTML/executables rejected; raster EXIF stripped locally; server-side Clerk RBAC + rate limits + `409` concurrency (`streetVendorDisputeEvidenceService.test.js`, `street-vendor-dispute-planner-api.test.js`). |
| Accessibility & Performance | Single `<h1>`, paired `<label htmlFor>`, keyboard `tablist`, `aria-live`, `role="alert"`, responsive `360px`/`768px`/`1280px` grids, lazy route chunk, low-bandwidth mode (`DisputePlanner.test.jsx`). |
| Maintainability & Regression | Pure symmetric ESM engine shared across client and serverless API; existing vendor routes, `Navbar`, `Services`, `RouteMetadata`, `diagnostics`, `locales`, and `api/[...path].js` verified (`street-vendor-dispute-planner-regression.test.jsx`). |

### Manual Test Scenarios

1. **Delhi Boundary Split & Timeline Conflict:** Select `Delhi`, `Special Land-Owning / Institutional`, `Relocation Notice`, set `Notice Date < Survey Date`, and enter `026-10-01` -> verify neutral date-conflict alert and MCD/NDMC/Cantonment split warning appear without declaring eviction unlawful.
2. **Stale & Missing Source Separation:** Open Tab 2 (`Official Sources & Disputes`) -> confirm `SVD-DL-NDMC-010` shows `Stale` warning, `SVD-DIST-GRC-019` shows `Local directory unavailable`, and `SVD-IN-SVN-004` warns PM SVANidhi is out of CoV scope.
3. **Upload Validation & EXIF Stripping:** Open Tab 3 -> upload an `.svg` (rejected with alert), then a `.jpg` (stripped locally with visible-pixel disclosure), then save & clear local draft across two accounts to verify per-user isolation.
4. **Review-Gated Summary & Maintainer Queue:** Open Tab 4 -> confirm Download/Copy/Print stay disabled until checkbox is checked; test `503` recovery banner + retry button; test `/reviews` & `/review` rejection (`401`/`403`) for non-admin vs `approve`/`reject`/`revise`/`retire` + audit log for admin.
