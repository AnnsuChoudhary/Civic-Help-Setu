# Public Community Hall Booking, Fee and Cancellation Dispute Assistant (`#4347`)

## 1. Existing Codebase Audit & Gap Confirmation
Before implementing `#4347`, the existing Civic Help Setu codebase was audited:
- `src/pages/CommunityFacilityDirectory.jsx`, `src/data/communityFacilities.js`, `src/data/communityFacilityContract.js`, `src/services/communityFacilityService.js`, `src/components/admin/CommunityFacilityCorrectionQueue.jsx`, and `api/_lib/handlers/community-facility-corrections.js` (`/community-facilities`, `/facility-directory`, `#716`) provide a static 6-venue facility directory and a basic metadata correction form. They do **not** provide fee/deposit/cancellation refund discrepancy calculations, booking-dispute routing across all 5 authority tiers, receipt/GST mismatch checks, local binary evidence metadata stripping, account-isolated private case drafts, editable review-gated dispute summaries, or a full source-review queue with `needs_correction`/`rejected`/`retired`/appeal states and hash-chained audit logs.
- `src/services/civicService3623Module.js` (`#3623`) is an unmounted template service module (`docs/issue-3623-civic-service.md`) with no UI workspace, no routes, no API handler, no persistent store, no cancellation/deposit math, and no evidence sanitization.
- `src/services/attachmentSafeUploadService.js` (`#2845`) and `src/services/attachmentCanvasEncoder.js` provide client-side magic-byte validation, EXIF/XMP/IPTC/PNG-text/PDF-`/Info` metadata stripping, and SHA-256 deduplication; `#4347` reuses them directly.

**Conclusion:** No existing Civic Help Setu feature solves the integrated Level-3 **Public Community Hall Booking, Fee and Cancellation Dispute Assistant** problem. Existing routes (`/community-facilities`, `/facility-directory`) and `#3623` remain completely untouched for zero regression.

---

## 2. Target Audiences, User Stories, Permissions, Journey States & Non-Goals
- **Target Audiences:**
  1. Residents and families booking Barat Ghars, Samudayik Bhavans, Kalyan Mandapams, or municipal halls for weddings, cultural, religious, bereavement, or civic events.
  2. RWAs, self-help groups, and non-profit organizers seeking concessional/non-commercial tariff verification and deposit refunds.
  3. Citizens facing tariff overcharges, unreceipted cash demands, delayed security deposits, withheld cancellation refunds, or priority/VIP booking displacements.
  4. Legal-aid volunteers and ward helpdesk workers assisting citizens without mandatory account registration.
  5. Verified municipal data reviewers and administrators maintaining official fee circulars, moderating source corrections/appeals, and auditing logs.
- **Permissions (`FEATURE_SPEC.permissions`):**
  - *Guest (unauthenticated):* Search/filter official circulars, evaluate fee/deposit/cancellation rules and discrepancies, review pre-upload storage/retention disclosures, sanitize evidence files locally, save consent-gated local browser drafts, export cited Markdown checklists & JSON evidence indexes without registration, and submit public source-staleness/correction flags (`awaiting_verification`).
  - *Signed-in Citizen:* All guest capabilities plus account-isolated backend private drafts (`GET/POST/DELETE /api/community-hall-dispute/drafts`) and moderation appeals on `rejected` or `needs_correction` records (`POST /api/community-hall-dispute/appeals`).
  - *Reviewer / Administrator:* Backend-verified via Clerk `publicMetadata` (`communityHallRole` / `role: 'admin'`); manages `GET /review-queue`, `POST /sources/ingest`, moderation transitions (`approved`, `needs_correction`, `rejected`, `retired`), and the hash-chained `GET /audit` log (`communityHallDispute.review` & `communityHallDispute.audit` in `src/services/accessControl.js`).
- **Journey States:**
  1. `1. Booking Rules, Fee & Cancellation Check`
  2. `2. Private Receipts & Metadata Strip`
  3. `3. 5-Tier Authorities & Official Circulars`
  4. `4. Editable Summary, Review & Cited Export`
  5. `5. Source Review Queue, Appeals & Audit Log`
- **Explicit Non-Goals:**
  - Does **not** display live hall slot availability or execute real-time hall reservations, cancellations, or payments.
  - Does **not** directly submit complaints to MCD, BBMP, BMC, PMC, GCC, State e-Municipal portals, CPGRAMS, or e-Daakhil (no confirmed API integration exists; all hand-offs are explicitly manual outside the platform).
  - Does **not** adjudicate binding refund amounts or damage inspection disputes.
  - Does **not** store raw receipt/ID file binaries or sensitive PII (Aadhaar, PAN, phone, email, bank/IFSC, UPI ID, OTP) on servers or in public views.

---

## 3. Provenance, Maintenance Ownership & 5-Tier Authorities
- **Maintenance Owner:** Civic Help Setu Municipal Services & Citizen Redressal Maintainers (`GoldRay19` / core maintainers).
- **Schema Versions:** Workspace/Draft Schema `community-hall-dispute/v1`; Source Registry Schema `community-hall-source-registry/v1`.
- **5-Tier Responsible Authorities:**
  - **Central:** MoHUA (`mohua.gov.in`), CPGRAMS (`pgportal.gov.in`), National Consumer Helpline 1915 / INGRAM (`consumerhelpline.gov.in`), e-Daakhil / NCDRC (`edaakhil.nic.in`).
  - **State:** State Urban Development & Municipal Administration Directorates, State e-Municipal Portals (`sevasindhu.karnataka.gov.in`, `e-nagarsewaup.gov.in`), State Municipal Ombudsmen / Consumer Helplines.
  - **District:** District Collector / ADM, Municipal Commissioner Appellate Desk, District Consumer Disputes Redressal Commission (`edaakhil.nic.in`).
  - **Municipal:** Urban Local Body (ULB) Estate / Revenue / Community Hall Booking Department, Zonal Deputy Commissioner, Chief Municipal Auditor (security deposit audits).
  - **Institutional:** Facility Manager / Caretaker Counter, Joint Pre/Post-Event Inspection Committee, RWA / Facility Monitoring Desk.
- **Review Intervals (Volatility-Based):**
  - `30 days` (`high` volatility): Seasonal tariff circulars, online booking portal rollout notices, temporary fee concessions.
  - `60–90 days` (`medium` volatility): Standard municipal hall bylaws, cancellation slab schedules, deposit inspection timelines.
  - `180 days` (`low` volatility): Central statutory consumer redressal / CPGRAMS escalation frameworks.

---

## 4. Privacy, Upload Security & Residual Risks
- **Pre-Upload Disclosure:** File upload input stays disabled until the user explicitly confirms the storage, local retention, and zero-third-party-sharing notice.
- **Validation & Sanitization:** Enforces magic-byte signature verification (JPEG, PNG, WebP, PDF only — rejects disguised executables/scripts, encrypted PDFs, active-content PDFs, oversized files, and SHA-256 duplicates). Strips EXIF/GPS/XMP/IPTC, PNG text chunks, trailing bytes, and PDF `/Info` metadata locally in browser memory.
- **Documented Residual Risks (`RESIDUAL_UPLOAD_RISKS`):**
  1. Visual text, QR codes, stamped booking IDs, bank details, or handwritten phone numbers visible inside rendered pixels or PDF page graphics are **not** masked automatically; users must crop or blur sensitive corners before adding files.
  2. Embedded XMP XML streams inside PDF objects or non-standard proprietary printer metadata cannot be fully removed without full PDF rasterization (kept local, never uploaded).
  3. Because raw binaries never leave the user's browser, no server-side antivirus engine inspects local files; users must still only attach genuine documents from their own device.
- **Account Isolation:** Local drafts use consent-gated `chs_community_hall_dispute_v1` partitioned by `guest_local` vs `acct_<actorId>`. Backend drafts require Clerk authentication and partition by pseudonymous `actorRef` (`chd-<sha256>`), returning `403` on cross-account access attempts.

---

## 5. Schema Migration & Rollback Plan
- **Client State Migration:** `migrateCommunityHallDisputeState(raw)` upgrades legacy `v0` payloads into `community-hall-dispute/v1`, preserves a `previousVersionSnapshot` (`v0` intake, checklist IDs, notes), and supports deterministic rollback via `rollbackCommunityHallDisputeState(state)`.
- **Server Collection Evolution:** `api/_lib/communityHallDisputeStore.js` isolates `communityHallDisputeSources`, `communityHallDisputeSubmissions`, `communityHallDisputeDrafts`, and `communityHallDisputeAudit`. Additive schema versions increment the `schemaVersion` tag while leaving existing documents readable via normalized defaults; rollback restores `previousVersionSnapshot` or pins handlers to the prior schema version without destructive drops.

---

## 6. Acceptance Metrics
- **Accuracy:** 100% deterministic calculation of cancellation notice days, slab refund %/₹, overcharge delta, and overdue deposit flags with explicit `Unavailable from cited source` guards whenever circular slabs are missing (`missingFields`). Zero fabricated live slot availability.
- **Security:** 0 sensitive PII leaks (Aadhaar/PAN/phone/email/bank/IFSC/UPI/OTP rejected with `400` locally and on API); 0 raw binary leaks on backend; 100% RBAC enforcement (`401`/`403` for guest/citizen on `review-queue`, `ingest`, `decide`, `audit`); rate-limited public endpoints + honeypot bot guard + duplicate fingerprint rejection (`409`).
- **Accessibility:** WAI-ARIA `tablist`/`tab`/`tabpanel` with `ArrowLeft`/`ArrowRight`/`Home`/`End` navigation, visible `3px` `:focus-visible` outlines, `aria-live="polite"` status announcements, error-summary focus management, semantic landmarks, and responsive mobile/tablet/desktop layouts without horizontal overflow.
- **Performance & Resilience:** Route-level lazy loading (`React.lazy`), low-bandwidth compact mode toggle (`?compact=1`), offline-capable bundled rule catalog, and full coverage of loading, empty, offline, partial, and failure states.

---

## 7. Maintainer Manual QA Steps & Expected Outcomes
1. **Unauthenticated Fee & Cancellation Check:** Visit `/community-hall-dispute-assistant` signed out. Select `Municipal Corporation of Delhi (MCD)`, `Cancellation Refund Dispute`, booking date `2026-10-01`, event date `2026-12-20`, cancellation date `2026-11-10` (40 days prior), quoted tariff `15000`, paid `20000`, deposit `10000`, refunded `0`. Submit and verify: `40 days before event`, expected `80%` tariff refund (`₹12,000` on `₹15,000` tariff), overcharge alert (`₹5,000`), and full `₹10,000` deposit refund note.
2. **Evidence Privacy Gate & Metadata Strip:** Open Tab 2. Confirm file input is disabled until checking the pre-upload privacy disclosure. Try uploading a `.png` file containing disguised executable bytes -> verify rejection with plain error message. Upload a valid PNG with text chunks -> verify metadata stripped (`text notes`), SHA-256 hash shown, and residual risks displayed.
3. **Search, Filters, Stale/Conflict Warnings & Reset:** Open Tab 3. Filter by `PMC` or `Stale / Needs Attention` -> verify stale warning banner for PMC circular and missing-fields warning. Filter by `GCC` -> verify conflict warning banner. Click `Reset All Filters` -> verify full list restores and ordering explanation displays.
4. **Summary Review Gate & No-Login Export:** Open Tab 4. Generate structured summary -> click `Copy Reviewed Summary` before checking the review box -> verify block error. Check the review confirmation box -> verify copy succeeds and exports (Markdown checklist & JSON evidence index) include source URLs, issue dates, verification dates, and hand-off notice without requiring login.
5. **Account Isolation & Admin Moderation:** Consent and save a draft under Account A; switch to Account B -> verify Account A's draft is never visible. Sign in as Reviewer/Admin -> open Tab 5 -> ingest or moderate a source (`needs_correction` / `approved` / `retired`) -> verify hash-chained audit trail increments; test appeal on a `needs_correction` item as Citizen.
