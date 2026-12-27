# Anganwadi Service Delivery and Nutrition Supply Monitoring Navigator (#4288 / #4308)

## 1. Repository Reconnaissance & Existing Overlap Analysis

Before implementing the full #4288 workflow, existing Anganwadi, nutrition, and childcare routes, services, and data modules in Civic Help Setu were audited and preserved untouched:

| Existing Module / Route | Current Behaviour | Why It Does Not Already Cover #4288 |
|-------------------------|-------------------|---------------------------------------|
| `src/pages/AnganwadiCalendarWorkspace.jsx` (`/anganwadi-calendar`, `/anganwadi-services`), `src/services/anganwadiCalendarService.js`, `src/services/anganwadiCalendarStorage.js`, `api/_lib/handlers/anganwadi-calendar.js` (#1438) | Displays centre opening timings, VHSND Nutrition-Day schedules, 7-day community status channel expiry, and strict zero-child-health-data checks. Links to `/learn/anganwadi-supply-monitor`. | Does not provide a multi-state versioned source catalog with configurable volatility freshness tiers, 5-tier jurisdiction mapping, local magic-byte/EXIF-stripped file validation, editable reviewed summaries, or server-enforced maintainer diff/appeal resolution. Kept untouched. |
| `src/pages/AnganwadiCoverageVerificationGuide.jsx` (`/anganwadi-coverage-worker-contact-verification`) | Single-page static checklist guiding citizens on verifying which Anganwadi centre covers their locality and worker designation. | Lacks searchable multi-state authoritative sources, freshness gating, private draft persistence, evidence upload validation, editable exports, and correction/appeal workflows. Kept untouched. |
| `src/services/upAnganwadiService.js`, `src/services/anganwadiNutritionService.js` (#3274) | Headless helper modules for UP ICDS core services, facility scoring, and basic PII redaction / checklist progress. | Not an integrated UI + API workflow with multi-state sources, freshness policy, EXIF stripping, or RBAC review queue. Kept untouched. |
| `src/features/anganwadiSupply/` baseline (#4308) at `/learn/anganwadi-supply-monitor` | Initial prototype under `/learn` covering 2 states (HP, UP) with 6 tuple rows, PNG-only preview, non-editable `<pre>` summary, and basic review state. | Lacked top-level Civic Help Setu service integration (`App`, `Navbar`, `RouteMetadata`, `Services`, `en/hi/bn/ta` locales, `firestore.rules`, `sensitiveStorageGuardService`), 5-tier jurisdiction mapping (Central/State/District/Municipal/Institutional), volatility-tiered freshness blocking, deterministic multi-factor search + explanation, editable summary with review gate, automated classification appeals, field-level audit diffs, and comprehensive edge-case fixtures. Upgraded in place while preserving `/learn/anganwadi-supply-monitor` compatibility. |

## 2. User Journey, 5-Tier Jurisdiction Mapping & Grounding Policy

- **Primary Routes:** `/anganwadi-supply-navigator`, `/anganwadi-supply-monitor`, and `/learn/anganwadi-supply-monitor`
- **API Base:** `/api/anganwadi-supply-monitor`
- **4-Step User Journey:**
  1. **Discover & Record Observation:** Select concern category (THR, Hot Cooked Meal, centre closure, growth-monitoring scale fault, VHSND immunisation/referral, ECCE, WASH water/toilet, informal fee/refusal, RTI records, or follow-up), state/UT, beneficiary scope, schedule verification source, and observation status without entering child names, mother names, Aadhaar, phone numbers, or clinical metrics.
  2. **Map Responsible Jurisdictions (5 Distinct Tiers):**
     - **Institutional (`AWC-IN-INST-008`):** Anganwadi Centre (AWW/AWH) notice board, menu, and stock register check; public health sub-centre ANM/ASHA (`AWC-IN-NHM-004`) for clinical/VHSND sessions.
     - **Municipal / Local (`AWC-IN-MUN-009`):** Gram Panchayat / Urban Ward VHSNC or Mahila Arogya Samiti (explicitly marked `missing` for local committee rosters).
     - **District / Block (`AWC-IN-DIST-010`):** Sector Supervisor (Mukhya Sevika), Block CDPO, and District Programme Officer (explicitly marked `missing` for block-wise office contacts — confirm on State WCD portal).
     - **State / UT (`AWC-DL-WCD-001`, `AWC-HP-HELPLINE-001`, `AWC-MH-WCD-001`, `AWC-TN-ICDS-001`, `AWC-UP-BALVIKAS-001`, `AWC-UP-JANSUNWAI-002`, `AWC-WB-GOV-001`):** Verified State WCD / grievance portals, with explicit fallback notice to Central MWCD/NFSA for unlisted States/UTs (`Other / Unlisted State or UT`) — never substituting another state’s portal.
     - **Central (`AWC-IN-MWCD-001`, `AWC-IN-POSHAN-002`, `AWC-IN-NFSA-003`, `AWC-IN-CPGR-005`, `AWC-IN-RTI-006`, `AWC-IN-NCPCR-007`, `AWC-IN-HELP-011`):** National guidelines, Poshan Tracker boundary, NFSA grievance structure, CPGRAMS escalation, Central RTI boundary, child-rights boundary (`unsupported` for routine supply restocking), and multi-channel helpline conflict notice (`conflicting`).
  3. **Prepare Private Evidence & Chronology:** Browser-only file validation (extension, MIME, 5 MB limit, magic bytes, 4096×4096 PNG dimension check), local canvas EXIF/GPS stripping for JPEG/PNG/WebP, explicit `metadataStripped: false` warning for PDFs, user-entered process chronology, checklist progress, and per-user isolated `localStorage` draft persistence via `sensitiveStorageGuardService` (`chs_anganwadi_supply_v1`).
  4. **Review, Export, Correct & Appeal:** Editable structured summary preserving source citations and non-submission/neutrality warnings, gated by an explicit user review checkbox before Copy, TXT download, JSON download, or Print; plus a public zero-PII form to submit source corrections or appeal automated observations/routing.

## 3. Data Provenance, Freshness Policy & Update Ownership

- **Provenance Schema (`src/data/anganwadiSupplyCatalog.js`):** Every record stores `id`, `schemaVersion`, `recordVersion`, `authorityLevel`, `category`, `jurisdiction`, `source` (`title`, `issuingAuthority`, `jurisdiction`, `url`, `publicationDate`, `effectiveDate`, `lastVerifiedDate`), `verificationStatus`, `freshnessTier`, `supportedIssueTypes`, and strictly separated `officialRequirement`, `explanatoryTip`, `maintainerNote`, and `limitationNotice` fields.
- **No-Guess Rule:** `publicationDate` and `effectiveDate` remain `null` unless directly verified from primary publications. No statutory deadlines, eligibility rules, fees, or local officer phone numbers are invented.
- **Configurable Freshness Policy (`FRESHNESS_MAX_AGE_DAYS`):**
  - `portal_helpline`: `30` days
  - `state_grievance_portal`: `60` days
  - `vhsnd_convergence`: `90` days
  - `statutory_rules`: `180` days
  - Records that are stale, missing `lastVerifiedDate`, invalid, future-dated, `conflicting`, `partial`, `unverified`, `missing`, or `unsupported` report `canPresentAsCurrentVerified: false` and display visible warnings so stale/unverified values are never shown as current verified facts.
- **Ingestion & Deduplication (`importAnganwadiSourceBatch`):** Enforces stable ID format (`AWC-<SCOPE>-<CODE>-<NNN>`), strict calendar ISO dates, `publicationDate <= lastVerifiedDate`, HTTPS-only credential-free URLs, identical-record deduplication, and hard rejection of conflicting duplicate IDs.
- **Update Ownership & Moderation Policy:**
  - Public contributors can submit zero-PII source corrections or classification appeals (`POST /api/anganwadi-supply-monitor/corrections`, rate-limited 12 req/min per client + single-flight deduplicated). Submissions never modify live catalog entries directly.
  - Only maintainers carrying server-verified Clerk `publicMetadata.role === 'admin'` (never inferred from email or display name) can view `/reviews` and `/audit` or invoke `POST /review` and `POST /correction-decision`, enforced within optional jurisdiction scope (`*` or matching state).
  - Every maintainer action requires a mandatory non-PII reason, enforces `expectedRevision` optimistic concurrency (`409`), and writes an append-only audit entry recording `reviewer` (who), `changes` array (what changed), `at` timestamp (when), and `reason` (why).

## 4. Known Limitations & Privacy Boundaries

- **No Government Integration / No Auto-Filing:** Civic Help Setu never files complaints to Anganwadi centres, CDPOs, Jansunwai, 1100, or CPGRAMS; external links clearly state `(leaves Civic Help Setu)`.
- **Zero Child-Health / PII Boundary:** `scanForSensitiveInput` flags Aadhaar, PAN, mobile numbers, emails, bank/account numbers, UPI handles, OTP/passwords, and child-level clinical markers (SAM/MAM/MUAC/birth weight/hemoglobin). No names, faces, or case documents are published in public views.
- **Remaining Exposure:** Canvas re-encoding strips EXIF/GPS/camera tags from JPEG/PNG/WebP uploads, but visible pixels (faces, centre boards, labels) remain visible and must be redacted manually by the user. PDF internal metadata cannot be stripped safely in-browser.
- **Browser Storage & Rate Limiting:** Local drafts in `chs_anganwadi_supply_v1` are isolated per user ID / `guest` scope and protected by `sensitiveStorageGuardService`, but anyone with local OS/DevTools access on an unlocked shared computer can inspect `localStorage`; use **Clear saved draft** on shared devices. API rate limiting uses per-instance in-memory counters (`api/_lib/abuseGuard.js`).
- **State Coverage:** Dedicated state portals cover Delhi, Himachal Pradesh, Maharashtra, Tamil Nadu, Uttar Pradesh, and West Bengal; all other States/UTs explicitly show an unavailable-state fallback notice directing users to MWCD/NFSA.

## 5. Schema Versioning, Migration & Rollback Strategy

- **Additive Architecture:** Existing `/anganwadi-calendar`, `/anganwadi-services`, `/anganwadi-coverage-worker-contact-verification`, and `upAnganwadiService` / `anganwadiNutritionService` schemas remain untouched.
- **Firestore Collections (`firebase/firestore.rules`):** `anganwadiSupplyReviews/{recordId}`, `anganwadiSupplyCorrections/{receiptCode}`, and `anganwadiSupplyAudit/{auditId}` are explicitly locked to `allow read, write: if false;` for direct client SDKs (server Admin SDK only).
- **LocalStorage Namespace:** `chs_anganwadi_supply_v1` (`schemaVersion: 1`), registered in `STORAGE_INVENTORY_ALLOWLIST` with `consentRequired: true`.
- **Migration Path:** When bumping `ANGANWADI_SUPPLY_SCHEMA_VERSION` or `ANGANWADI_DRAFT_SCHEMA_VERSION`, add a pure reader-side migrator, validate catalog batches via `importAnganwadiSourceBatch()`, and use `retire` instead of deleting/renaming published record IDs.
- **Rollback Strategy:** Revert the feature branch merge commit to restore the baseline without affecting `/anganwadi-calendar` or existing user records; retain existing Firestore audit logs under the deployment retention policy.

## 6. Measurable Acceptance Checks

| Dimension | Measurable Check |
|-----------|------------------|
| Correctness | 100% of `ANGANWADI_SOURCE_CATALOG` passes `importAnganwadiSourceBatch()` with 0 duplicate/conflicting IDs; stale/invalid/future/missing/conflicting records return `canPresentAsCurrentVerified: false`; 5 authority tiers mapped deterministically. |
| Privacy & Security | 0 PII/child-health entries accepted on `/corrections` or `/review`; 0 raw uploaded file bytes sent to API or persisted to `localStorage`; cross-user draft isolation verified; Clerk `admin` role + jurisdiction scoping enforced server-side (`401`/`403`/`409`). |
| Accessibility | Single `<h1>`, paired `<label for>`/`id` inputs, keyboard `tablist` (`ArrowRight`/`ArrowLeft`/`Home`/`End`), `aria-live="polite"` status announcements, zero horizontal overflow across mobile/tablet/desktop breakpoints. |
| Resilience & Performance | Lazy-loaded route chunk; handles `loading`, `empty`, `partial_offline`, `network_error`, and `server_error` (`503`) gracefully using the bundled authoritative catalog. |
| Maintainability | Pure shared domain engine (`anganwadiSupplyEngine.js`) reused across UI and API; backward-compatible `/learn/anganwadi-supply-monitor` and root handler preserved; targeted unit, API, integration, a11y, and cross-layer regression tests pass. |
