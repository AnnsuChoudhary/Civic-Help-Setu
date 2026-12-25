# Public Toilet Availability, Accessibility and Maintenance Audit Network (#4317)

## 1. Repository Inspection & Existing Overlap

Before coding #4317, existing public toilet, accessibility, auth, privacy, and API modules were audited and reused rather than duplicated:

| Existing Module | Routes / Collections | Integration & Boundary Decision |
|-----------------|----------------------|--------------------------------|
| `src/pages/PublicToiletDirectory.jsx` (#758, #1107) | `/public-toilets`, `/toilet-directory`, `/toilets`, `/toilet-status-board`, `/public-toilet-status-board` | Kept intact for live status cards/table/map browsing. Added only an `Audit Network & Sources` cross-link button. |
| `src/pages/PublicToiletReporterWorkspace.jsx` (#3586) | `/public-toilet-reporter`, `/report-public-toilet` | Kept intact for quick anonymous defect reporting. Cross-linked from header. |
| `src/pages/ToiletInspectionWorkspace.jsx` (#2746) | `/toilet-inspections`, `/public-toilet-inspections`, `/api/toilet-inspections` | Kept intact for staff inspection tickets. Cross-linked from header. |
| `src/pages/PublicToiletAccessibilityAudit.jsx` (#4754) & `PublicToiletFeedbackGuidePage.jsx` (#4758) | `/public-toilet-accessibility-audit`, `/public-toilet-feedback` | Static preparation guides left untouched to avoid churn/conflicts. |
| `src/data/publicToiletContract.js` & `src/data/publicToilets.js` | `SCHEMA_VERSION = 1`, `SEED_PUBLIC_TOILETS` | Preserved untouched (`v1`). New `v2` (`2.0.0`) catalog records link via `linkedFacilityId` and ship `migrateV1ToV2Candidate()`. |
| `src/utils/imageMetadataStripper.js` | Client-side JPEG/PNG/Canvas EXIF stripper | Reused directly in `src/services/toiletAuditStorage.js`. |
| `src/services/roleService.js` & `api/_lib/handlers/agent-approval-inbox.js` | `resolveRole`, `defaultVerifyApprovalActor` | Reused directly. Roles come strictly from Clerk `publicMetadata.role` (`admin`/`citizen`). |
| `api/_lib/abuseGuard.js` & `src/utils/safeContent.js` | `createRateLimiter`, `createSingleFlight`, `clientKey`, `safeHttpUrl`, `sanitizePlainText` | Reused directly. |
| `StandardPageHeader.jsx`, `UntranslatedBadge.jsx`, `LanguageContext.jsx` | Theme, `isPlainLanguage`, i18n fallback | Reused directly. Only UI labels added to `src/locales/en.json`; official source records stay in English. |

## 2. End-to-End User Journey, Roles & Boundaries

- **Entry points:**
  - Routes: `/public-toilet-audit-network`, `/toilet-audit-network`
  - Navbar link: `Toilet Audit Network` (beside `Public Toilets`)
  - Cross-link from `/public-toilets`: `Audit Network & Sources`
  - Serverless API: `/api/public-toilet-audit-network`
- **Roles:**
  1. **Anonymous Guest:** Searches multi-state audit records, inspects provenance/freshness/conflicts, fills the 6-dimension checklist, validates/strips optional local evidence, saves/loads/clears drafts in browser `localStorage` without login, exports reviewed TXT/JSON/print summaries, and queues zero-PII record corrections.
  2. **Signed-in Citizen:** Same capabilities with browser drafts isolated strictly under their `user.id` scope key.
  3. **Verified Maintainer (`admin` in Clerk `publicMetadata`):** Uses server-enforced `GET /reviews`, `GET /audit`, and `POST /review` (strictly jurisdiction-scoped across all three endpoints!) to approve, flag `needs_verification`, flag `conflicting`, retire, or reopen records with mandatory reasons and optimistic concurrency (`409`).
- **Boundaries:** Never submits complaints or applications to any government authority; never guarantees live facility open status; never collects passwords, OTPs, payment details, Aadhaar/PAN, phone numbers, names, faces, or residential addresses.

## 3. Authority Mapping

| Step | Level | Responsible Authority | Official Portal |
|------|-------|-----------------------|-----------------|
| 1. Check posted hours, user fee notice & access status | Municipal / Institutional | ULB Sanitation Wing / Transit Operator | `https://sbmurban.org/` |
| 2. Record neutral 6-dimension observations | Institutional | On-site Facility Desk / Accessibility Volunteer | `https://sbmurban.org/` |
| 3. Submit water, lighting, lock, or cleanliness grievance | Municipal | Municipal Corporation Portal / Swachhata-MoHUA (1969) | `https://sbmurban.org/` |
| 4. Reference accessibility standards & escalate barriers | Central / State Statutory | DePwD / State Commissioner (PwD) | `https://divyangjan.depwd.gov.in/` |
| 5. Escalate unresolved public health or safety hazards | District / State | District Grievance Cell / State Urban Dev. Dept. | `https://pgportal.gov.in/` |
| 6. Request cleaning logs or O&M contracts | Central / State / Municipal | Designated Public Information Officer (PIO) | `https://rtionline.gov.in/` |

## 4. Provenance, Freshness & Moderation Policy

- Every catalog record stores: `source.title`, `source.issuingAuthority`, `source.jurisdiction`, `source.url`, `source.publicationDate` (`null` with `publicationDateNote` when PDF/gazette issue dates were not inspected), and `source.lastVerifiedDate`.
- Missing, unsupported, conflicting, and unverified fields are explicitly tagged via `fieldStatuses`.
- Official requirements, explanatory tips, user observations, and maintainer notes stay in separate UI blocks.
- **Configurable volatility-based freshness thresholds (`DEFAULT_FRESHNESS_INTERVALS_DAYS`):**
  - `live_status`: **7 days** (e.g., `PTA-MH-BMC-001` is intentionally flagged stale)
  - `maintenance_response`: **30 days**
  - `municipal_directory`: **90 days**
  - `accessibility_standard`: **180 days**
- Stale, future-dated, invalid-date, conflicting (`PTA-KA-BBMP-001`), unverified, and retired records always return `canPresentAsCurrentVerified: false` and are excluded when filtering by **Current verified sources only**.
- **Moderation & audit:** Every maintainer transition requires a valid state move, a zero-PII reason (min 5 chars), server-side Clerk `admin` role, matching jurisdiction scope, and matching `expectedRevision` (`409` on conflict), writing an append-only audit entry with pseudonymous `rev-<sha256-12>` attribution.

## 5. Privacy, Evidence Exposure & Known Limitations

- **Default private & local-only:** Selected files are validated and processed purely in browser memory. Raw bytes are never sent to Civic Help Setu servers or saved in `localStorage`.
- **Upload validation:** Enforces `.jpg`, `.jpeg`, `.png`, `.webp`, `.pdf`, matching MIME type, 5 MB cap, PDF `%PDF-` header check, `4096×4096` dimension cap, SVG/HTML rejection, and metadata stripping via `stripImageMetadata()`.
- **Remaining exposure & limitations:**
  - Visible content inside pixels (faces, painted numbers, timestamps, QR codes) is NOT removed by metadata stripping.
  - PDF metadata (author, creator, timestamps) cannot be safely stripped client-side; PDFs remain `metadataStripped: false` (`pdf_manual_check_required`).
  - `localStorage` drafts are isolated by `ownerScope`, but anyone with OS/DevTools access to an unlocked browser profile can inspect them.
  - `abuseGuard.js` rate limiting is per warm serverless instance (in-memory) and only counts requests with trusted Vercel edge headers (`x-vercel-forwarded-for`, `x-real-ip`); missing headers bypass the per-IP bucket per `docs/ABUSE_CONTROLS.md` so distinct clients are never merged into one shared bucket.
  - Catalog covers Central standards, Karnataka (BBMP/BMRCL), Delhi (NDMC/MCD), Maharashtra (BMC/PMC), and Telangana (GHMC). Unlisted municipalities explicitly display an unavailable-authority fallback.
  - Only UI labels live in `src/locales/en.json`; legal/official records remain in English (no machine-translated legal text).

## 6. Migration & Rollback Steps

Purely **additive** — existing v1 `publicToilets.js`, `publicToiletContract.js`, `toiletInspections`, and `MOCK_SERVICES` remain unchanged.

- **New server-only Firestore collections (`allow read, write: if false`):**
  - `toiletAuditReviews/{recordId}`
  - `toiletAuditCorrections/{receiptCode}`
  - `toiletAuditLog/{auditId}`
- **New browser `localStorage` namespace:** `civicbridge_toilet_audit_draft_v1:<userScope>`
- **Migration path:** Convert v1 facilities with `migrateV1ToV2Candidate()`, dry-run deduplication/validation via `deduplicateAndImportBatch()`; all imported candidates start as `needs_verification` until maintainer approval.
- **Rollback:** Revert the branch commit (removes route, navbar link, cross-link, API handler registration, and new feature files). Removing the three deny-by-default rules in `firebase/firestore.rules` is optional (leaving them keeps client access denied).

## 7. Evaluation Metrics

| Dimension | Target |
|-----------|--------|
| Correctness | 100% of catalog records pass `validateRecord()`; 0 duplicate IDs; stale (`PTA-MH-BMC-001`) and conflicting (`PTA-KA-BBMP-001`) excluded from `current_verified` |
| Privacy | Zero PII accepted in catalog/corrections/reviews; zero raw evidence bytes persisted; cross-user drafts rejected |
| Accessibility | Single `<h1>`, explicit `<label htmlFor>`, keyboard `tablist` (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `aria-live="polite"` / `role="alert"`, 44 px minimum touch targets |
| Performance & Resilience | Lazy-loaded route, zero external assets/tiles/fonts, bundled catalog readable offline or during 5xx/network failure |
| Maintainability | Pure shared engine reused across UI and API handler; surgical edits on 6 existing shared files |

## 8. Maintainer Manual Verification Steps

1. Open `/public-toilet-audit-network` from the navbar and via `Audit Network & Sources` on `/public-toilets` at `375px`, `768px`, and `1280px` in light and dark themes; confirm zero horizontal overflow and visible focus rings.
2. Focus the first tab and press `ArrowRight`, `End`, `ArrowLeft`, and `Home`.
3. Search `PTA-IN-MOHUA-001`, `wheelchair ramp`, `Dadar`, and `Shillong Nonexistent Toilet`; check match explanations, active filter chips, stale warning on `PTA-MH-BMC-001`, conflict warning on `PTA-KA-BBMP-001`, unavailable-authority state, and Reset.
4. Open Checklist & Private Evidence; type a phone number in notes and verify the inline PII alert fires; try `.txt` and fake `.pdf` files (safely rejected) and a valid image/`%PDF-` (honest metadata exposure notices).
5. Save, load, and clear a draft as guest (no login required).
6. In Summary, Export & Corrections, verify Copy/TXT/JSON/Print start **disabled**, unlock only after ticking the review box, and re-lock immediately when editing the summary.
7. Verify every external official link uses `target="_blank"`, `rel="noopener noreferrer"`, and displays `(leaves Civic Help Setu)`.
8. Queue a valid zero-PII correction and verify a `PTA-COR-*` receipt appears with the non-submission disclaimer.
9. Verify a citizen (even with an `admin@` email) is denied maintainer access (`401`/`403`); verify a jurisdiction-scoped admin (`IN-MH-BMC`) only sees `IN-MH-BMC` records, corrections, and audit entries (`GET /audit` and `GET /reviews`); verify stale `expectedRevision` returns `409`.
