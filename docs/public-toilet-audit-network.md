# Public Toilet Availability, Accessibility and Maintenance Audit Network (#4297 / #4317)

## 1. Repository Inspection & Existing Overlap Analysis

Before implementing `#4297`, all existing public toilet, sanitation, accessibility, auth, storage, and API modules across Civic Help Setu were inspected and preserved intact:

| Existing Module / Route | Current Behaviour | Why It Does Not Already Cover #4297 |
|-------------------------|-------------------|---------------------------------------|
| `/public-toilets` (`src/pages/PublicToiletDirectory.jsx`, `#758`, `#1107`) | Live facility cards/table/schematic map over `v1` `SEED_PUBLIC_TOILETS` (`publicToiletContract.js`) with local operator logs and `/api/public-toilets`. | Lacks authoritative multi-state statutory/municipal rule provenance (`source.title`, `publicationDate`, `lastVerifiedDate`), configurable volatility freshness gates, 5-tier authority mapping, local EXIF-stripped evidence checklists with review-gated exports, and Clerk-RBAC maintainer diff logs. |
| `/public-toilet-reporter` (`src/pages/PublicToiletReporterWorkspace.jsx`, `#3586`) | Quick anonymous single-defect reporting with image EXIF stripping and `PTR-*` reference numbers. | Designed for fast defect capture; does not provide a searchable multi-state standards/authority catalog, configurable freshness blocking, separated 4-block provenance, or server-backed maintainer review & appeal resolution. |
| `/toilet-inspections` (`src/pages/ToiletInspectionWorkspace.jsx`, `#2746`) | Staff-only inspection checklist, rule-based scoring, and maintenance ticket workflow (`/api/toilet-inspections`). | Intended for authenticated municipal staff ticketing rather than public commuter/resident discovery, accessibility standards comparison, or zero-account checklist preparation. |
| `/learn/ward-toilet-water-maintenance-audit` (`#6090`), `/learn/municipal-toilet-cleaning-roster` (`#6336`), `/learn/municipal-public-toilet-accessibility` (`#5453`), `/public-toilet-accessibility-audit` (`#4754`), `/public-toilet-feedback` (`#4758`) | Static Learn guides or single-focus local workbenches. | No server-enforced Clerk RBAC + Firestore audit trail, no rate-limited zero-PII correction/appeal queue, no multi-format magic-byte evidence validation, and no unified top-level discovery/metadata wiring. |
| `/public-toilet-audit-network` (earlier `#4317` merge state on `main`) | Had two duplicated implementations merged concurrently (`toiletAudit` and `toiletAuditNetwork`), causing dual `<h1>` rendering on `PublicToiletAuditNetworkPage.jsx`, duplicate `"public-toilet-audit-network"` key in `api/[...path].js`, broken syntax in `toiletAuditFixtures.js` / API / regression test files, missing `Services.jsx`/`RouteMetadata.jsx`/`diagnostics.js`/`STORAGE_INVENTORY_ALLOWLIST`/`bn.json`/`ta.json` wiring, and missing maintainer correction resolution + field-level diff audit. | Consolidated cleanly into one unified implementation and upgraded with all `#4297` capabilities. |

### Reused Utilities & Platform Primitives
- **EXIF / Metadata Stripping:** `stripImageMetadata`, `isJpegBytes`, `isPngBytes`, `METADATA_REMOVAL_STATUS` (`src/utils/imageMetadataStripper.js`).
- **URL & Text Sanitization:** `safeHttpUrl`, `sanitizePlainText` (`src/utils/safeContent.js`).
- **Browser Storage LeakGuard:** `safeStorageWrite`, `STORAGE_INVENTORY_ALLOWLIST` (`src/services/sensitiveStorageGuardService.js`).
- **Server Auth & Abuse Controls:** `defaultVerifyApprovalActor` (`api/_lib/handlers/agent-approval-inbox.js`), `createRateLimiter`, `createSingleFlight`, `clientKey` (`api/_lib/abuseGuard.js`).
- **UI & i18n Chrome:** `StandardPageHeader`, `UntranslatedBadge`, `LanguageContext` (`en`, `hi`, `bn`, `ta` UI labels while keeping statutory/official records in published English).

## 2. User Journey & 5-Tier Jurisdiction Authority Mapping

- **Primary Routes:** `/public-toilet-audit-network`, `/toilet-audit-network`, `/services/public-toilet-audit-network`
- **Discovery Entry Points:** Navbar (`Toilet Audit Network`), `/services` (`UTILITY_LINKS`), and cross-links from `/public-toilets` and `/learn/ward-toilet-water-maintenance-audit`.
- **Serverless API:** `/api/public-toilet-audit-network`

### 4-Stage User Journey
1. **Stage 1 — Discover & Verify Provenance:** Search standards, multi-state facility records, and grievance channels across 6 dimensions (`opening_status`, `accessibility`, `water`, `cleanliness`, `safety`, `maintenance_response`); verify freshness policy intervals, conflict flags, and unavailable-authority guidance.
2. **Stage 2 — Prepare Neutral Checklist & Private Evidence:** Complete the 6-dimension checklist without an account (`guest` scope or per-user isolated `user:<id>` scope in `chs_toilet_audit_network_v1`), validate/strip local JPEG/PNG/WebP/PDF evidence in browser memory only, and block Aadhaar/PAN/phones/emails/passwords/OTPs.
3. **Stage 3 — Review, Export & Leave for Official Portal:** Edit the generated preparation summary, tick the mandatory human-review gate before Copy / Download TXT / Download JSON / Print, and follow external official links marked `(leaves Civic Help Setu)` with `rel="noopener noreferrer"`.
4. **Stage 4 — Follow Up, Correct or Appeal:** Keep portal acknowledgements private outside public views, and queue zero-PII record corrections or automated-classification appeals (`PTA-COR-*` receipts) for maintainer review.

### 5-Tier Responsibility Mapping

| Step | Jurisdiction Tier | Responsible Authority | Official Portal |
|------|-------------------|-----------------------|-----------------|
| 1. Check posted hours, user fee notice & access status | Municipal / Institutional | ULB Sanitation Wing or Transit Operator (e.g., BMRCL) | `https://sbmurban.org/` |
| 2. Record neutral 6-dimension facility observations | Institutional | On-site Facility Desk / Accessibility Review | `https://niua.org/harmonised-guide/chapter-1` |
| 3. Submit water, lighting, lock, or hygiene complaint | Municipal | BBMP (`1533`), NDMC (`1533`), MCD (`155305`), BMC (`1916`), GHMC (`040-21111111`), PMC, Swachhata (`1969`) | `https://sbmurban.org/` |
| 4. Escalate persistent accessibility barriers (RPwD) | State | State Commissioner for Persons with Disabilities / DEPwD | `https://divyangjan.depwd.gov.in/` |
| 5. Escalate persistent ward outages | District | District Collector / District Grievance Cell | `https://services.india.gov.in/` |
| 6. Central escalation or certified O&M records | Central | CPGRAMS (`https://pgportal.gov.in/`) / RTI Online (`https://rtionline.gov.in/`) | `https://pgportal.gov.in/` |

## 3. Data Provenance, Freshness Policy & Moderation Ownership

- **Versioned Multi-State Model (`schemaVersion: '2.0.0'`):** Supports Central, State, District, Municipal, and Institutional records across any Indian jurisdiction (`IN-<STATE>(-<BODY>)?` pattern + dynamic catalog state list — zero hard-coded state lock-in).
- **No-Guess & Separation Policy:** Every record stores `source.title`, `source.issuingAuthority`, `source.jurisdiction`, `source.url`, `source.publicationDate` (`null` + `publicationDateNote` when uninspected), and `source.lastVerifiedDate`. Unsupported/missing/conflicting values use `FIELD_DATA_STATUS` explicitly. Official requirements, explanatory tips, user observations, and maintainer notes render in separated blocks.
- **Configurable Freshness Policy (`DEFAULT_FRESHNESS_INTERVALS_DAYS`):**
  - `live_status`: **7 days** (e.g., `PTA-MH-BMC-001` is flagged stale and masked from current verified assertions)
  - `maintenance_response`: **30 days**
  - `municipal_directory`: **90 days**
  - `accessibility_standard`: **180 days**
  - Stale, missing-date, future-dated, conflicting (`PTA-KA-BBMP-001`), unverified, and retired records always return `canPresentAsCurrentVerified: false`.
- **Duplicate Prevention & Import Validation:** `importAuditRecordBatch()` validates schema, URLs, strict calendar dates, enumerations, jurisdiction codes, and zero-PII; rejects duplicate `id`, duplicate `linkedFacilityId`, and near-duplicate `(state, ward, normalizedName)`; and defaults new imports to `needs_verification`.
- **Maintainer Moderation & Diff Audit:**
  - Server-side Clerk JWT + `publicMetadata.role === 'admin'` + `publicMetadata.jurisdiction` scoping across `GET /reviews`, `GET /audit`, `POST /review`, and `POST /correction-decision`.
  - Actions: `approve`, `correct` (updating `correctedUrl`, `correctedProcedure`, `correctedFees`, `correctedDeadlines`, `lastVerifiedDate`, optional `linkedReceiptCode`), `mark_needs_correction`, `mark_conflicting`, `retire`, and `reopen`, plus `correction-decision` (`resolved`, `dismissed`, `escalated`).
  - Optimistic concurrency (`expectedRevision` -> HTTP `409`).
  - Append-only audit log records **who** (`rev-<sha256-12>`), **what changed** (`changes: [{ field, from, to }]`), **when** (`timestamp`), and **why** (`reason`).
- **Update Ownership:** Municipal-services maintainers review `live_status` weekly where active, `maintenance_response` monthly, `municipal_directory` quarterly, and `accessibility_standard` every 180 days.

## 4. Privacy, Evidence Exposure & Known Limitations

- **Private Local-Only Evidence:** Files stay strictly in browser memory and never upload to Civic Help Setu servers or enter `localStorage`. Validates extension, MIME type, 5 MB limit, executable signatures (`MZ`, `ELF`, `#!`), magic bytes (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP`, PDF `%PDF-`), and `4096×4096` dimensions.
- **Remaining Exposure & Limitations:**
  - Visible details inside image pixels (faces, painted numbers, timestamps, QR codes) are NOT altered by EXIF stripping.
  - PDF internal metadata (author, creator, timestamps) cannot be stripped client-side (`metadataStripped: false`, `pdf_manual_check_required`).
  - Browser `localStorage` drafts (`chs_toilet_audit_network_v1`) are isolated per `user:<id>` / `guest` scope and guarded by `safeStorageWrite`, but anyone with local OS/DevTools access to an unlocked browser profile can view them.
  - `abuseGuard.js` rate limiting uses per-instance memory and trusted Vercel edge headers (`x-vercel-forwarded-for`, `x-real-ip`); requests lacking trusted edge headers skip the per-IP bucket so independent callers never collide.
  - Bundled catalog covers Central standards plus Karnataka, Delhi, Maharashtra, and Telangana; unlisted municipalities display an explicit unavailable-authority state rather than guessed contacts.
  - Official legal/procedural records stay in published English with `UntranslatedBadge` (`en`, `hi`, `bn`, `ta` translate UI chrome only).

## 5. Migration & Rollback Strategy

- **Purely Additive Schema (`v1` Preserved):** Existing `src/data/publicToilets.js`, `publicToiletContract.js`, `toiletInspections`, and `MOCK_SERVICES['public-toilet-directory']` remain unchanged.
- **v1 -> v2 Migration Helper:** `migrateV1FacilityToV2AuditRecord()` converts legacy v1 records into `schemaVersion: '2.0.0'` candidates flagged `needs_verification` / `unverified` (never guessing missing dates or URLs).
- **Server-Only Firestore Collections (`allow read, write: if false`):** `publicToiletAuditReviews`, `publicToiletAuditCorrections`, `publicToiletAuditLog` (plus legacy `toiletAudit*` rules retained deny-all).
- **Browser Storage Key:** Allowlisted `'chs_toilet_audit_network_v1'` (`consentRequired: true`).
- **Rollback:** Revert the branch commit (`feat/4297-public-toilet-audit-network`) to restore prior routing/handler state; existing `/public-toilets`, `/public-toilet-reporter`, and `/toilet-inspections` continue operating independently.

## 6. Measurable Acceptance Checks

| Dimension | Acceptance Target & Verification |
|-----------|----------------------------------|
| Correctness | 100% of catalog records pass `validateAuditRecord()`; 0 duplicate IDs; stale (`PTA-MH-BMC-001`) and conflicting (`PTA-KA-BBMP-001`) records excluded from `current_verified`; `computeRecordDiff` records field changes on every review transition. |
| Privacy | Zero PII accepted in notes, drafts, corrections, appeals, or review reasons; zero raw evidence bytes stored; cross-user drafts rejected; `chs_toilet_audit_network_v1` registered in `STORAGE_INVENTORY_ALLOWLIST`. |
| Accessibility | Single `<h1>`; unique DOM IDs; explicit `<label htmlFor>`; keyboard `tablist` (`ArrowRight`/`ArrowLeft`/`Home`/`End`) verified in jsdom; `aria-live="polite"` / `role="alert"`; 44 px minimum touch targets; reduced-motion support. |
| Performance & Resilience | Lazy-loaded page; zero external fonts/tiles/images; bundled catalog works offline and during 5xx/network/partial overlay failures with Retry recovery; single unified bundle (removed duplicate workspace). |
| Maintainability | Pure shared engine reused across UI and Node ESM API handler; consolidated single API handler without duplicate dispatcher keys; comprehensive unit, integration, accessibility, API, and regression suites passing alongside `eslint` and `vite build`. |
