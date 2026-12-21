# Municipal Water Tanker Allocation and Delivery Transparency Tracker (#724, #4311)

## 1. Objective & Scope Boundaries
Help communities inspect published tanker schedules, official request channels, statutory rates, delivery readiness checklists, missed-delivery observation reporting, and ward-level resolution transparency.

**Integrated entry points:**
- Citizen UI: `/water-tanker` and `/water-tankers` (`src/pages/WaterTankerTracker.jsx`), linked in `src/components/Navbar.jsx`.
- Maintainer moderation UI: `src/components/admin/WaterTankerReviewQueue.jsx` (inside `src/pages/Admin.jsx`).
- API endpoint: `/api/water-tanker-reports` (`api/_lib/handlers/water-tanker-reports.js`).
- Pure equitable allocation engine (#2775): `src/services/waterTankerAllocationService.js` (wired read-only as illustrative ward-level transparency).

**Explicit non-claims & boundaries:**
- Does **not** dispatch tankers or integrate with live vehicle GPS telemetry.
- Does **not** submit any booking request or complaint to a government portal.
- Does **not** treat search matches as eligibility determinations.
- Does **not** present citizen-reported observations as verified findings.
- Does **not** treat machine translations of legal or procedural text as authoritative (official English circulars govern).

## 2. User Journey, Roles & Authority Mapping

| Step | Stage | Responsible Level | Authority | Boundary |
| --- | --- | --- | --- | --- |
| 1 | Inspect authority & published schedule | Municipal | Water Supply Board (DJB, BWSSB, CMWSSB, BMC, HMWSSB) | Missing/stale schedules shown explicitly. |
| 2 | Check eligibility, quota & tariff | State | Urban Development Dept / Tariff Notifications | Match never implies eligibility. |
| 3 | Submit tanker booking | Municipal | Official portal, app, helpline, or ward depot | External site — leaves Civic Help Setu. |
| 4 | Prepare sump & verify delivery | Institutional | Household, RWA, school, or PHC | Local checklist export requires no account. |
| 5 | Document missed delivery / irregularity | District | Ward Officer / AE / EE / District Control Room | Queued as reported observation for review. |
| 6 | Formal escalation & standards oversight | Central / State | PGMS, Janaspandana, Aaple Sarkar, BIS IS 10500 | User reviews editable summary & files externally. |

**Roles:**
- **Public / Citizen:** Browse, search, filter, save/export local checklists and request logs (no account required), prepare editable escalation summaries, submit zero-PII observations.
- **Maintainer (`admin`):** Access full moderation queue (`GET /api/water-tanker-reports?view=queue`) and perform review transitions (`PATCH`) with required reason and immutable audit trail. Permissions enforced server-side from Clerk `publicMetadata.role` only — never inferred from email or display name.

## 3. Data Model (Schema v2), Provenance & Freshness
Defined in `src/data/waterTankerContract.js` and `src/constants/waterTanker.js`.

- **Provenance fields (`auditMetadata`):** `sourceTitle`, `issuingAuthority`, `sourceUrl` (HTTPS only), `publicationDate`, `effectiveDate`, `lastVerified`, `verifiedBy`, `volatility`.
- **Explicit data states:** `supported`, `missing`, `conflicting`, `unverified`, `unavailable`.
- **Published schedule status:** `published`, `missing`, `conflicting`, `unverified`, `unavailable` — never fabricated.
- **Content separation:** Official requirements, published schedule status, explanatory citizen tips (`editorialGuidance`), user observations (aggregate only publicly), and maintainer notes (`maintainerNotes`) are visually and structurally separated.
- **Configurable freshness intervals (`SOURCE_FRESHNESS_INTERVALS_DAYS`):**
  - `schedule`: 30 days
  - `helpline`: 60 days
  - `tariff`: 90 days
  - `escalation`: 120 days
  - `charter`: 180 days
- Stale, unverified, or invalid-date records display an explicit warning and are **never** presented as current verified facts.

## 4. Import, Deduplication, Migration & Rollback
- **Import & deduplication:** `importWaterAuthorityRecords()` validates every incoming record, blocks duplicate stable `id` values, and flags conflicting rates/URLs/authorities instead of overwriting silently.
- **Migration (v1 → v2):** `migrateAuthorityV1ToV2(record)` adds `schemaVersion: 2`, `authorityLevel`, `categories`, `dataStatus`, `reviewStatus`, `publishedSchedule` (default `'missing'`), `changelog`, and v2 `auditMetadata` defaults while preserving all v1 fields.
- **Rollback (v2 → v1):** `rollbackAuthorityV2ToV1(record)` strips v2-only keys and returns the v1 record shape cleanly. No destructive database migration is performed by this change.

## 5. Privacy, Evidence Handling & Security Controls
- **Minimal data & Zero-PII:** Server and client reject Aadhaar, PAN, email, phone numbers, credentials (password, OTP, CVV, UPI PIN), and exact flat/door/house numbers.
- **Evidence uploads (optional, private by default):** Reuses `src/utils/imageMetadataStripper.js` to enforce JPEG/PNG/WebP allow-list, 5 MB limit, reject SVG/HTML/executables, and strip EXIF/GPS/XMP/PNG text chunks before preview.
  - **Remaining exposure:** Visible faces, vehicle plates, written text, house numbers, or landmarks inside image pixels cannot be removed automatically — users are instructed to crop or blur before attaching.
- **Public view redaction:** `GET /api/water-tanker-reports` without admin auth returns ward-level aggregates only and suppresses counts below 5. Raw observations and allegations are never exposed publicly.
- **Abuse controls:** Public `POST` applies per-caller fixed-window rate limiting (`10 req/min`) and single-flight deduplication via `api/_lib/abuseGuard.js`.
- **External links:** Filtered through `safeHttpUrl` / `safeTelHref` and labelled `"leaves Civic Help Setu"` / `"external site"`.

## 6. Moderation Policy & Audit Trail
- States: `pending_review` → `approved` | `needs_correction` | `rejected` | `retired`.
- Every transition requires a review reason (min. 5 characters) and verified reviewer attribution from the server auth token.
- Each change appends `{ timestamp, previousStatus, nextStatus, reason, reviewerId }` to `auditTrail` / `changelog`.

## 7. Known Limitations & Quality Metrics
- **In-memory API queue:** `/api/water-tanker-reports` uses bounded in-memory storage (200 entries) pending persistent backend store rollout.
- **Illustrative ward dashboard:** The Ward-Level Transparency tab displays seeded illustrative records from `waterTankerAllocationService.js` (`isIllustrative: true`) until live municipal feed adapters are approved.
- **Update ownership:** Civic Help Setu Municipal Water Audit Desk owns scheduled re-verification against cited official URLs.
- **Metrics tracked:**
  - *Correctness:* Contract validation pass rate, duplicate/conflict detection, stale-record flagging accuracy.
  - *Privacy:* Zero PII leaks in public aggregate GET, masked addresses in exports/letters, metadata-stripped evidence.
  - *Accessibility:* Keyboard tabs (`role="tablist"`), `aria-live` status updates, explicit labels, color-independent text status badges, responsive grid with zero horizontal overflow.
  - *Performance:* Zero extra runtime dependencies, lazy-loaded route, lightweight static content usable on low-bandwidth connections.
  - *Maintainability:* Reuses existing repo utilities (`imageMetadataStripper`, `dataMinimization`, `safeContent`, `abuseGuard`, `roleService`, `waterTankerAllocationService`).

## 8. Manual Verification Steps for Maintainers
1. Open `/water-tanker` on desktop (1280px), tablet (768px), and mobile (375px); confirm zero horizontal overflow and readable contrast.
2. Search by record ID (`delhi-djb-central`), ward (`Bellandur`), and combine State + Category + Freshness filters; verify active filter chips, match explanation, eligibility disclaimer, and **Reset All Filters**.
3. Confirm records past their 90-day interval show **Stale / Not Verified as Current** warning rather than a "Verified Fresh" badge.
4. Open **Prep Checklist** without signing in; toggle an item, click **Download Checklist (.txt)**, and verify source title, issuing authority, URL, publication date, last-verified date, and freshness warning are preserved.
5. Open **Non-Delivery Escalation**; verify print/copy buttons remain disabled until the review checkbox is ticked, and that editing the text resets the review checkbox.
6. Open **Report Observation**; attach an unsupported file (e.g. `.svg`) and confirm rejection; verify neutral non-submission copy and external official grievance link.
7. Switch to **Ward-Level Transparency** tab; verify illustrative disclaimer, complaint count `< 5` suppression, and absence of vehicle plates.
8. Switch to **Workflow & Authority Map** tab; confirm all 6 steps map to central/state/district/municipal/institutional authorities.
9. As unauthenticated/non-admin user, request `GET /api/water-tanker-reports?view=queue` and `PATCH /api/water-tanker-reports` and verify `401`/`403` responses.
