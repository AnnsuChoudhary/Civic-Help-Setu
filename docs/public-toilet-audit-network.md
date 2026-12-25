# Public Toilet Availability, Accessibility and Maintenance Audit Network (#4317)

## 1. Repository Inspection & Existing Overlap

Before coding #4317, the existing public toilet, accessibility, auth, privacy, and API modules were audited and intentionally reused rather than replaced or duplicated:

| Existing Asset | Routes / Collections | Reuse & Boundary Decision |
|----------------|----------------------|---------------------------|
| `src/pages/PublicToiletDirectory.jsx` (#758, #1107) | `/public-toilets`, `/toilet-directory`, `/toilets`, `/toilet-status-board`, `/public-toilet-status-board` | Kept intact for live cards/table/schematic-map browsing and local operator logs. Added only a small cross-link button to `/public-toilet-audit-network`. |
| `src/pages/PublicToiletReporterWorkspace.jsx` (#3586) | `/public-toilet-reporter`, `/report-public-toilet` | Kept intact for fast anonymous issue reporting. Cross-linked from the audit network header. |
| `src/pages/ToiletInspectionWorkspace.jsx` (#2746) | `/toilet-inspections`, `/public-toilet-inspections`, `/api/toilet-inspections` | Kept intact for authenticated staff checklists and hash-chained inspection tickets. Cross-linked from the audit network header. |
| `src/pages/PublicToiletAccessibilityAudit.jsx` (#4754) & `PublicToiletFeedbackGuidePage.jsx` (#4758) | `/public-toilet-accessibility-audit`, `/public-toilet-feedback` | Static preparation guides; left untouched to avoid churn/conflicts. *(Note: pre-existing typo `<option>{x.flow}</option>` observed in `PublicToiletFeedbackGuidePage.jsx:56`, intentionally out of scope.)* |
| `src/data/publicToiletContract.js` & `src/data/publicToilets.js` | `SCHEMA_VERSION = 1`, `SEED_PUBLIC_TOILETS` | Left intact (`v1`). The new `v2` (`2.0.0`) audit catalog links via `linkedFacilityId` and ships `migrateV1FacilityToV2AuditRecord()`. |
| `src/utils/imageMetadataStripper.js` | Client-side JPEG/PNG/Canvas EXIF stripper | Reused directly by `src/services/toiletAuditEvidenceService.js` for local evidence validation & metadata stripping. |
| `src/services/roleService.js` & `api/_lib/handlers/agent-approval-inbox.js` | `resolveRole`, `defaultVerifyApprovalActor` | Reused directly. Roles come strictly from Clerk `publicMetadata.role` (`admin`/`citizen`), never email or display name. |
| `api/_lib/abuseGuard.js` & `src/utils/safeContent.js` | `createRateLimiter`, `createSingleFlight`, `safeHttpUrl`, `sanitizePlainText` | Reused directly for rate limiting, deduplication, URL validation, and plain-text sanitization. |
| `src/components/common/StandardPageHeader.jsx`, `UntranslatedBadge.jsx`, `src/utils/translationCoverage.js` | Theme/i18n system | Reused directly. Interface labels added to `src/locales/en.json` only; legal/official source records stay in English. |

## 2. End-to-End User Journey, Roles & Boundaries

- **Entry points:**
  - Routes: `/public-toilet-audit-network`, `/toilet-audit-network`
  - Navigation drawer: `Toilet Audit Network` (beside `Public Toilets`)
  - Cross-link from `/public-toilets`: `Audit Network & Sources`
  - API base: `/api/public-toilet-audit-network`
- **Roles:**
  1. **Anonymous Guest:** Searches multi-state audit records & official pathways, inspects source provenance/freshness/conflicts, completes the 6-dimension checklist, validates/strips private local evidence, saves/loads/clears drafts in browser `localStorage` (no account required), exports reviewed TXT/JSON/print summaries, and queues zero-PII record correction requests.
  2. **Signed-in Citizen:** Same capabilities, with saved browser drafts isolated strictly under the user's `user.id` scope key.
  3. **Verified Maintainer (`admin` in Clerk `publicMetadata`):** Accesses server-enforced `/reviews`, `/audit`, and `POST /review` (optional `publicMetadata.jurisdiction` scoping) to approve, flag `needs_verification`, retire, or reopen source records with mandatory reasons and optimistic concurrency checks (`409` on revision mismatch).
- **Outputs:** Separated provenance/requirements/tips/observations/notes cards, match explanations with non-eligibility disclaimers, editable neutral preparation summary, TXT/JSON/print exports preserving source context, and maintainer audit trail.
- **Boundaries:** Never submits complaints or applications to any government authority; never guarantees live facility availability; never collects passwords, OTPs, payment details, Aadhaar, PAN, phone numbers, names, faces, or residential addresses.

## 3. Authority Mapping

| Step | Level | Responsible Authority / Portal |
|------|-------|--------------------------------|
| 1. Check posted hours, fee notice & access status | Municipal / Institutional | ULB Sanitation Wing or Transit Operator (`https://sbmurban.org/`) |
| 2. Record neutral 6-dimension observations | Institutional | On-site Facility Operator Desk / Accessibility Reference (`https://niua.org/harmonised-guide/chapter-1`) |
| 3. Submit local hygiene/maintenance complaint | Municipal | BBMP (`1533`), NDMC (`1533`), MCD (`155305`), BMC (`1916`), GHMC (`040-21111111`), PMC (`pmc.gov.in`), Swachhata-MoHUA (`1969`) |
| 4. Escalate unresolved accessibility barriers | State | State Commissioner for Persons with Disabilities / DEPwD (`https://divyangjan.depwd.gov.in/`) |
| 5. Escalate persistent outages/ward failures | District | District Collector / District Public Grievance Cell (`https://services.india.gov.in/`) |
| 6. Central escalation or certified O&M records | Central | CPGRAMS (`https://pgportal.gov.in/`, `1800-11-4000`) & RTI Online (`https://rtionline.gov.in/`, central bodies only) |

## 4. Provenance, Freshness Policy & Moderation

- **Versioned data model:** `schemaVersion: '2.0.0'`, immutable stable IDs matching `/^PTA-[A-Z0-9]+-[A-Z0-9]+-\d{3}$/`, `recordVersion`, `authorityLevel`, `jurisdictionCode`, `source` (`title`, `issuingAuthority`, `jurisdiction`, `url`, `publicationDate`, `lastVerifiedDate`).
- **No-guess policy:** Unverified publication dates remain `null` with `publicationDateNote`; missing safety alarms, deadlines, or helplines are marked `missing`/`unsupported` explicitly; conflicting portal transitions (e.g., `PTA-KA-BBMP-001`) are flagged `conflicting`.
- **Configurable freshness tiers (`DEFAULT_FRESHNESS_INTERVALS_DAYS`):**
  - `live_status`: **7 days**
  - `maintenance_response`: **30 days** (flags `PTA-MH-BMC-001` as stale so it cannot appear as current verified fact)
  - `municipal_directory`: **90 days**
  - `accessibility_standard`: **180 days**
- **Duplicate prevention:** `importAuditRecordBatch()` validates every candidate and rejects duplicate IDs, near-duplicate facilities (same state/ward + normalized name), and invalid records without overwriting existing entries.
- **Moderation policy:** Public correction requests queue as `pending_review` in `publicToiletAuditCorrections`. Only verified Clerk `admin` reviewers within jurisdiction may transition records, requiring a 5–400 character zero-PII reason, `expectedRevision` check, and append-only audit entry with pseudonymous `reviewerRef` (`rev-<sha256-prefix>`).
- **Update ownership:** Civic Help Setu municipal-services maintainers review `live_status` weekly where active, `maintenance_response` monthly, `municipal_directory` quarterly, and `accessibility_standard` every 6 months.

## 5. Privacy, Evidence Handling & Known Limitations

- **Zero server upload for evidence:** Files stay solely in browser memory for the active session; only sanitized metadata enters optional local drafts.
- **Validation & stripping:** Allow-listed extensions (`.jpg`, `.jpeg`, `.png`, `.webp`, `.pdf`), MIME matching, 5 MB cap, PDF `%PDF-` magic header check, `4096×4096` dimension cap, SVG/HTML rejection, and metadata removal via `stripImageMetadata()`.
- **Remaining exposure:**
  - Visible pixels inside photos (faces, painted numbers, timestamps, QR codes) are NOT altered by metadata stripping.
  - PDF metadata (author, creator, timestamps) cannot be safely stripped client-side; PDFs are explicitly marked `metadataStripped: false` (`pdf_manual_check_required`).
  - Browser `localStorage` drafts are scoped per user ID / `guest`, but OS/DevTools access on an unlocked shared profile can inspect them.
  - Rate limiting (`abuseGuard.js`) is per warm serverless instance (in-memory), not globally distributed.
  - Catalog covers Central/National standards, Karnataka (BBMP/BMRCL), Delhi (NDMC/MCD), Maharashtra (BMC/PMC), and Telangana (GHMC); unlisted municipalities explicitly render an unavailable-authority state.
  - Interface labels are in `src/locales/en.json`; non-English users see `UntranslatedBadge` and English official source records (no machine-translated legal text).

## 6. Migration & Rollback Steps

This change is **purely additive** — existing v1 `publicToilets.js` records, `publicToiletSubmissions`, `toiletInspections`, and `MOCK_SERVICES` are untouched.

- **New server-only Firestore collections (`allow read, write: if false`):**
  - `publicToiletAuditReviews/{recordId}`
  - `publicToiletAuditCorrections/{receiptCode}`
  - `publicToiletAuditLog/{auditId}`
- **New `localStorage` key namespace:** `civicbridge_toilet_audit_draft_v1:<userScope>`
- **Migration path:** Use `migrateV1FacilityToV2AuditRecord()` to convert v1 directory entries into v2 candidates; run `importAuditRecordBatch()` dry-run validation; imported items start as `needs_verification` / `unverified` until maintainer review.
- **Rollback steps:**
  1. Revert the branch/merge commit (removes route, nav link, cross-link, API route, and feature files).
  2. Optionally remove the three new deny-by-default rules from `firebase/firestore.rules` (keeping them safely blocks client access).
  3. Existing `/public-toilets`, `/public-toilet-reporter`, `/toilet-inspections`, and `/services/public-toilet-directory` remain unaffected.

## 7. Evaluation Metrics

| Dimension | Metric / Verification Target |
|-----------|------------------------------|
| Correctness | 100% of catalog records pass `validateAuditRecord()`; 0 duplicate IDs; stale (`PTA-MH-BMC-001`) and conflicting (`PTA-KA-BBMP-001`) records blocked from `current_verified` filter |
| Privacy | Zero PII accepted in corrections/reviews; zero raw evidence bytes persisted to server or `localStorage`; cross-user draft reads rejected |
| Accessibility | Single `<h1>`, labeled controls, keyboard `tablist` (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `aria-live="polite"` + `role="alert"`, 44 px minimum touch targets, icon+text status badges |
| Performance & Resilience | Lazy-loaded route, zero external fonts/tiles/images, bundled catalog readable offline or during overlay 5xx/network failure |
| Maintainability | Pure shared engine reused across UI & Node ESM handler; small surgical diffs on shared files |

## 8. Maintainer Manual Verification Steps

1. Open `/public-toilet-audit-network` from the navbar and via `Audit Network & Sources` on `/public-toilets` at `375px`, `768px`, and `1280px` in light/dark themes; confirm no horizontal overflow and visible focus rings.
2. Tab through the 4 section tabs with `ArrowRight`, `ArrowLeft`, `Home`, and `End`.
3. Search `PTA-IN-MOHUA-001`, `wheelchair ramp`, `Dadar`, and `Shillong Nonexistent Toilet`; verify match explanations, active-filter chips, stale warning on `PTA-MH-BMC-001`, conflict warning on `PTA-KA-BBMP-001`, unavailable-authority state, and Reset.
4. Select a facility into Checklist & Private Evidence; enter a phone number in notes and verify the inline PII alert fires; try uploading a `.txt` or fake `.pdf` and verify safe rejection; upload a valid JPEG/PNG or `%PDF-` file and verify honest metadata notices.
5. Save, reload, and clear a draft as guest; confirm no login prompt is shown.
6. In Summary, Export & Corrections, confirm Copy/TXT/JSON/Print stay **disabled** until the review checkbox is checked and reset upon editing the summary.
7. Click an external link and verify `target="_blank"`, `rel="noopener noreferrer"`, and `(leaves Civic Help Setu)`.
8. Queue a valid zero-PII correction and confirm a `PTA-COR-*` receipt is shown with non-submission notice.
9. As a citizen (even with an `admin@` email), verify Maintainer Review Queue is denied in UI and returns HTTP `401`/`403` from `/api/public-toilet-audit-network/reviews` and `/review`. As a Clerk `admin`, verify approve/correct/retire/reopen enforce reasons, return `409` on stale `expectedRevision`, and record pseudonymous audit entries.
