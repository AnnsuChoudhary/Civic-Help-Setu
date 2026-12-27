# Urban Flooding & Stormwater Drainage Incident Accountability Network (#4286 / #4306)

## 1. Repository Audit & Overlapping Functionality

Before implementation (and re-verified for #4286), existing flood, drainage, and accountability assets in Civic Help Setu were audited:

| Existing asset | Route / Path | Scope | Overlap with #4286 / #4306 |
| --- | --- | --- | --- |
| UP Flood Response Board | `/flood-board`, `/up-floods`, `/waterlogging` (`src/pages/UpFloodResponseBoard.jsx`, `api/_lib/handlers/flood-incident-reports.js`) | UP-only community incident board with decay timer, offline queue, and zero-PII guard | Cross-linked companion tool; does not cover multi-state official source provenance, work order accountability, or maintainer review |
| Flood Depth Reporting Workspace | `/flood-depth-reports`, `/services/flood-depth-reports` (`src/pages/FloodDepthReportingWorkspace.jsx`) | Depth observation estimation & duty officer review | Cross-linked; focused on flood depth estimation rather than drainage accountability or citizen evidence checklists |
| Stormwater Drain Blockage Guide | `/municipal-stormwater-reporting` (`src/pages/MunicipalStormwaterGuidePage.jsx`) | Static safety checklist & plain-text draft template | Cross-linked; lacks live/versioned source provenance, freshness enforcement, evidence validation, or review workflow |
| Municipal Drain Desilting Schedule | `/municipal-desilting-schedule` (`src/pages/MunicipalDesiltingSchedulePage.jsx`) | Pre-monsoon schedule checklist | Cross-linked; checklist guide only |
| Drainage Catchment Explorer & Ward Drain Register | `/learn/drainage-catchment-desilting-explorer`, `/learn/ward-drain-register` (`src/features/drainageCatchmentDesilting/`) | Practice / educational sandbox tools with invented scenarios and Mumbai ward register learning module | Learning/simulation tools; not a multi-state official-source + live maintainer review + appeal workflow |
| Ward Drain Desilting Service & Static Register | `src/services/issue1083WardDrainDesiltingTrackerService.js`, `src/data/international-support/issue-5211-drainage-flood-incident-register.js` | PII redaction helpers and static register | Reference patterns; left unmodified |

## 2. End-to-End User Journey, Roles & Boundaries

- **Roles:**
  - **Resident / Visitor (no account required):** Searches official multi-state sources by phrase, local authority, location, category, or record ID; inspects freshness/completeness/conflict/unavailable states; maps workflow steps across all five official tiers (`central`, `state`, `district`, `municipal`, `institutional`) separately from resident preparation; prepares a private local incident draft (waterlogging, blocked drain, rainfall context, ward/agency, work order reference); validates and attaches private evidence locally; reviews/edits a neutral summary with PII export guard; copies/downloads/prints source-preserving checklists; and submits zero-PII source corrections or automated classification appeals.
  - **Maintainer (`publicMetadata.role === 'admin'` via verified Clerk JWT):** Reviews pending correction requests and classification appeals within their jurisdiction scope, approves/flags-for-correction/retires/reopens source records with optional HTTPS URL corrections, resolves pending corrections/appeals, and inspects the jurisdiction-scoped append-only audit trail including structured field diffs (`changes`).
- **Entry Points:**
  - Primary route: `/stormwater-accountability` (alias: `/urban-flood-accountability`)
  - Navbar link: **Stormwater Accountability**
  - API mount: `/api/stormwater-accountability`
- **Outputs:**
  - Searchable/filterable catalog with deterministic ordering, explicit ranking explanation, and per-card match explanations
  - Editable neutral summary labeled **"DRAFT — NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY"**
  - Source-preserving downloadable `.txt` and print-friendly (`.sw-print-only`) checklists
  - Rate-limited correction / appeal receipt code (`SW-COR-XXXX-XXXX`)
- **Explicit Boundaries:**
  - Does **not** submit complaints to government portals.
  - Does **not** stream live IMD alerts or municipal work-order APIs.
  - Does **not** auto-assign ward officers, helplines, SLAs, or fees.
  - Does **not** silently machine-translate legal/procedural text; UI labels use `en`, `hi`, `bn`, and `ta` dictionaries while official requirements remain in published English with explicit coverage disclosure via `getServiceFallbackStatus`.

## 3. Authority Mapping & Source Freshness Policy

| Tier | Typical Authority | Freshness Limit | Volatility Rationale |
| --- | --- | --- | --- |
| `live_rainfall_alert` | IMD (`mausam.imd.gov.in`) | **1 day** | Weather warnings change hourly |
| `work_order_status` | Road / Rail / Utility / Municipal Wing | **7 days** | Operational clearance status changes quickly |
| `desilting_schedule` | Municipal SWD Wing | **30 days** | Seasonal pre-monsoon schedules revise periodically |
| `municipal_grievance` | BMC, MCD, GCC, BBMP, DDMA, CPGRAMS | **90 days** | Portal links and charters evolve quarterly |
| `statutory_guideline` | NDMA, MoHUA (CPHEEO), MHA, RTI Online | **180 days** | National policy frameworks change less frequently |

Records exceeding their tier's limit are automatically marked `isStale: true`, downgraded to `effectiveVerificationStatus: 'unverified'`, blocked from displaying as current verified facts (`canDisplayAsCurrentVerified: false`), and labeled clearly in both UI cards and exported summaries.

## 4. Privacy, Security & Metadata Limitations

- **Zero-PII screening:** Blocks/flags Aadhaar-like 12-digit numbers, PAN, Indian phone numbers, emails, password/OTP/PIN literals, bank IFSC codes, UPI handles, payment card / long numeric credentials, exact house/flat/door numbers, and vehicle plates across drafts, summary exports, and server-side correction/appeal submissions.
- **Private-by-default evidence:** Files are validated by extension, MIME type, size limit (5 MB, max 8 files), magic-byte signatures, and image dimensions (max 6000×6000 px). Nothing is uploaded to Civic Help Setu servers; object URLs are revoked cleanly on removal/clear/unmount.
- **Metadata stripping & remaining exposure:** Raster images (JPEG/PNG/WebP) are redrawn onto a clean canvas to strip EXIF/GPS/camera metadata where the browser supports `createImageBitmap` and canvas re-encoding. **PDF metadata, faces, vehicle plates, house numbers, and text printed in documents are NOT automatically removed.** Users are explicitly warned before upload and export.
- **Cross-user isolation:** Local drafts use `localStorage` scoped by authenticated user ID (or `:guest`), with React key remounting on user switch. Firestore rules deny all direct client access to `stormwaterSourceReviews`, `stormwaterCorrectionReports`, and `stormwaterReviewAudit`.
- **Server-side authorization:** Maintainer endpoints verify Clerk JWT + `publicMetadata.role === 'admin'` via `defaultVerifyApprovalActor`, enforce jurisdiction scoping on queue reads, review writes, correction resolutions, and audit log reads, and enforce optimistic concurrency (`revision`). Roles are never inferred from email or display name.
- **Abuse controls:** Correction/appeal endpoint applies per-IP fixed-window rate limiting (`10 req / min`) and single-flight deduplication.

## 5. Update Ownership, Moderation, Known Limitations & Rollback

- **Provenance & update ownership:** Catalog updates occur via versioned PRs to `src/data/stormwaterSourceCatalog.js` (validated via `ingestSourceRecords`) or server-side maintainer reviews persisted in `stormwaterSourceReviews` with append-only diff entries (`changes`) in `stormwaterReviewAudit`.
- **Moderation & appeal policy:** Correction requests and classification appeals remain `pending_review` until an authorized maintainer accepts/updates or dismisses them via `/api/stormwater-accountability/correction-decision` with a documented reason. Conflicting jurisdictions remain labeled `conflicting` rather than silently resolved.
- **Known limitations:** Live rainfall bulletins and municipal work-order statuses are not fetched automatically; ward-specific official contacts vary across ULBs and must be verified on the destination portal; PDF document metadata cannot be stripped in-browser.
- **Migration & rollback:**
  - No existing Firestore schemas or collections are modified; overlay fields (`url`, `contactDestination`, `fees`, `deadlines`) and correction `submissionKind` / `appealTarget` are additive and backward-compatible.
  - Rollback consists of reverting the feature PR/branch; existing `stormwater*` deny-all blocks in `firebase/firestore.rules`, route entries in `src/App.jsx`, link in `src/components/Navbar.jsx`, and handler registration in `api/[...path].js` remain safe or can be reverted independently.

## 6. Measurable Acceptance Checks

- **Correctness:** 100% of unit, integration, and regression tests pass after final edit (`stormwaterAccountabilityEngine.test.js`, `stormwaterEvidenceService.test.js`, `StormwaterAccountabilityWorkspace.test.jsx`, `stormwater-accountability-api.test.js`, `stormwater-service-discovery-regression.test.js`, `translationCoverage.test.js`), covering ingestion validation, duplicate rejection, freshness blocking, jurisdiction mapping, PII detection, revision conflicts, and classification appeals.
- **Privacy:** Scoped storage keys isolate users (`:guest` vs `:user-*`), PII export gate blocks Aadhaar/phone/UPI/card/secret copy/download/print, magic-byte spoofing fails, and `eslint -c eslint.security.config.js --max-warnings 0` passes with 0 findings.
- **Accessibility:** Keyboard `ArrowRight`/`ArrowLeft`/`Home`/`End` tab navigation, focus movement, single `<h1>`, `aria-live="polite"` announcements, WCAG AA contrast across light and dark themes, and responsive layout with zero horizontal overflow verified in jsdom tests and CSS review.
- **Performance:** Lazy-loaded route, zero external runtime dependencies added, low-bandwidth mode hides secondary helper panels, and `vite build` succeeds cleanly.
- **Maintainability:** Reuses `safeContent.js`, `abuseGuard.js`, `agent-approval-inbox.js`, and `translationCoverage.js`; ESLint reports **0 errors and 0 warnings** across all `stormwaterAccountability` source, test, and API files.

## 7. Manual Verification Steps for Maintainers

1. Visit `/stormwater-accountability` and verify loading → ready/partial/network-error banner renders cleanly with retry controls and zero console errors.
2. Search `SW-DL-MCD-008`, combine state/authority filters, verify match explanation & ranking details, and click **Reset filters** while confirming any typed draft/checklist stays intact.
3. Navigate tabs with keyboard (`Tab`, `ArrowRight`, `ArrowLeft`, `Home`, `End`) and confirm focus moves across tabs and active panel updates.
4. On **Incident & Evidence**, enter a phone number or UPI ID and confirm the PII alert appears (with an appeal shortcut); attach a renamed `.txt` → `.png` file and confirm magic-byte rejection.
5. On **Summary & Checklist**, verify **Copy**, **Download**, and **Print** are blocked until the review checkbox is checked and no prohibited PII remains; verify exported text includes `NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY` and attached source URLs.
6. On **Correction & Appeals**, switch between **Source record correction** and **Automated classification appeal** and verify zero-PII enforcement and receipt issuance (`SW-COR-...`).
7. On **Maintainer Review**, confirm unauthenticated/citizen accounts see the server-enforced access notice and API returns HTTP 401/403, while authorized maintainers can review records, resolve corrections/appeals, and inspect field diffs in the audit trail.
8. Confirm existing `/flood-board`, `/flood-depth-reports`, `/municipal-stormwater-reporting`, `/municipal-desilting-schedule`, and `/learn/drainage-catchment-desilting-explorer` remain intact.
