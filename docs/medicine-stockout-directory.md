# Public Hospital Essential Medicine Stock-Out Reporting & Substitution Guidance Directory (#4302)

## 1. Repository Inspection & Existing Overlap Analysis

Before designing `#4302`, all related healthcare, hospital grievance, free-medicine, and drug price-control modules in Civic Help Setu were inspected and preserved intact:

| Existing Module / Route | Current Behaviour | Why It Does Not Already Cover #4302 |
|---|---|---|
| `src/services/issue3336FreeMedicineEntitlementGuideService.js` (`#3336`) | Backend-only domain service distinguishing NLEM/State EDL vs Facility Formulary vs Actual Stock and offering text report helpers for 8 states (`DL`, `KL`, `MH`, `OR`, `RJ`, `TN`, `UP`, `WB`). | Has no React UI route, no `App.jsx`/`Navbar.jsx`/`Services.jsx` discovery, no searchable multi-filter source catalog, no browser evidence validation/EXIF stripping, no per-user `localStorage` draft isolation, no serverless API or Clerk RBAC review queue, and no multilingual UI bundles. |
| `/medicine-price-control`, `/essential-drug-price-comparison` (`src/pages/MedicinePriceControlPage.jsx`, `src/features/3837-medicine-price-control-comparison/`, `api/_lib/handlers/medicine-price-reports.js`, `#3837`) | Compares retail pharmacy printed MRP, cut-strip pro-rata math, and GST against NPPA DPCO 2013 ceiling prices and PMBJP Jan Aushadhi benchmarks. | Focuses on retail MRP overcharging rather than public hospital pharmacy stock-outs, NA-endorsement & local-purchase workflows, hospital vs clinical substitution boundaries, or hospital-tier/state medical services corporation escalation. |
| `/hospital-grievance-escalation` (`src/pages/HospitalGrievanceEscalationGuidePage.jsx`, `#4772`), `publicHospitalGrievanceNavigatorService.js` (`#714`), `districtHospitalGrievance/` (`#5438`), `hospitalFeedbackRecovery/` | General hospital grievance worksheets (billing, wait-times, records, sanitation, feedback) with manual source URL entry. | Does not cover essential medicine stock-out workflows, generic INN vs clinical substitution boundaries, EDL vs formulary vs counter stock separation, hospital supply-chain portals (DVDMS / State MSCs), or curated moderated catalogs. |
| `/health-services` (`src/pages/HealthDirectoryPage.jsx`) & `/public-health-facility-board` (`src/pages/PublicHealthFacilityBoardPage.jsx`) | Generic facility directory and static facility status worksheet (`HEALTH_SERVICES`). | Does not cover essential medicine stock-outs, substitution safety boundaries, or 5-tier procurement/grievance channels. |
| `/patient-rights-workflow` (`#3835`), `/clinical-establishment-explorer` (`#3836`), `/public-health-insurance-guide`, `/learn/public-health-centre-referral-diagnostic-availability` | Scoped to medical record copies, private clinical establishment billing/disclosures, disability health coverage, and diagnostic referrals. | Separate healthcare workflows; none addresses essential medicine stock-out reporting and substitution guidance at public hospitals. |

### Reused Repository Utilities
- `src/utils/safeContent.js` (`sanitizePlainText`, `safeHttpUrl`)
- `src/services/piiLeakageGuardService.js` (`inspectStringForPII`)
- `src/services/sensitiveStorageGuardService.js` (`inspectStorageWrite`, `STORAGE_INVENTORY_ALLOWLIST`)
- `src/utils/imageMetadataStripper.js` (`stripJpegMetadataBytes`, `stripPngMetadataBytes`)
- `src/utils/translationCoverage.js` (`getServiceFallbackStatus`)
- `src/components/common/UntranslatedBadge.jsx`
- `api/_lib/handlers/agent-approval-inbox.js` (`defaultVerifyApprovalActor`), `api/_lib/firebaseAdmin.js`, `api/_lib/abuseGuard.js`

---

## 2. User Journey & 5-Tier Jurisdiction Responsibility Map

Users enter via `/medicine-stockout-directory` (aliases `/hospital-medicine-stockout`, `/services/medicine-stockout-directory`, `/learn/medicine-stockout-directory`) with no account required:

1. **Tab 1 — Stock-Out & Authority Map (`Discovery`):**
   - Select State/UT (`All-India / Central`, `Delhi`, `Kerala`, `Maharashtra`, `Odisha`, `Rajasthan`, `Tamil Nadu`, `Uttar Pradesh`, `West Bengal`, or `Other / Unlisted State or UT`), hospital tier/governance (`SHC-AAM`, `PHC/UPHC`, `CHC/SDH`, `District Hospital`, `State Medical College`, `Central/Autonomous Institute`, `Municipal/ULB Dispensary`, `Unknown`), programme context (`NHM FDSI`, `JSSK`, `NTEP TB`, `NACO ART`, `AB-PMJAY IPD`), primary stock-out category, substitution/brand variance observed, NA-endorsement status, preparation stage, and optional dates.
   - Enforces the clinical safety boundary: clearly separates **administrative hospital stock status** from **prescriber-only clinical substitution decisions**, actively blocks prompts requesting alternative medicines or dosage changes, flags timeline conflicts, and warns explicitly when a State/UT is unlisted or facility tier is unknown.
   - Displays separated 5-tier authority cards:
     - **Central (`central`):** MoHFW/CDSCO NLEM (`cdsco.gov.in`), NHM FDSI & JSSK (`nhm.gov.in`), MoHFW/CDAC DVDMS (`dvdms.mohfw.gov.in`), vertical programme counters (`tbcindia.mohfw.gov.in` `1800-11-6666`, `naco.gov.in` `1097`, `pmjay.gov.in` `14555` IPD-only), PMBJP Jan Aushadhi interface (`janaushadhi.gov.in`, `partial`), CPGRAMS (`pgportal.gov.in`, `partial`), Central RTI (`rtionline.gov.in`, `unsupported` for state hospitals), and substitution clinical-boundary framework (`mohfw.gov.in`).
     - **State (`state`):** Verified State Medical Services Corporations & Health Portals (`health.delhi.gov.in`, `rmsc.health.rajasthan.gov.in`, `tnmsc.tn.gov.in`, `kmscl.kerala.gov.in`, `osmcl.nic.in`, `arogya.maharashtra.gov.in`, `upmscl.up.gov.in`, `wbmscl.gov.in`). Unlisted states show an explicit unavailability warning instead of guessing.
     - **District (`district`):** District CMO/CDMO & District Drug Warehouse (`url: null`, `verificationStatus: 'missing'` — never fabricates unverified district phonebooks).
     - **Municipal (`municipal`):** Municipal corporation dispensaries & corporation hospitals (`portal.mcgm.gov.in`, `erp.chennaicorporation.gov.in`, `mcdonline.nic.in`, `partial` scope limited to ULB facilities).
     - **Institutional (`institutional`):** Treating hospital pharmacy store, Pharmacy & Therapeutics Committee (PTC), Medical Superintendent / GRO, and prescribing doctor (`url: null`, `verificationStatus: 'conflicting'` because NA stamp and local-purchase SOPs vary per hospital).

2. **Tab 2 — Official Sources, Freshness Policy & Appeals:**
   - Search by plain-language phrase/synonyms (`stockout`, `substitute`, `generic`, `jan aushadhi`, `edl`, `dvdms`, `tb`, `art`, `na`, state names), State/UT, authority tier, category, record ID (`HMS-...`), verification status, and freshness state with `Reset filters` preserving the user's draft.
   - Deterministic sorting (`relevance`, `authority_tier`, `last_verified_desc`, `id_asc`) with explicit ranking explanation text.
   - Separates `Official requirement / scope`, `Explanatory tip`, `Community observation (unverified)`, `Maintainer note`, and `Scope limitation`, plus `loading`, `empty`, `partial_offline`, `network_error`, and `server_error` (`5xx`) recovery states.
   - Zero-PII public Source Correction & Classification Appeal form (`POST /api/medicine-stockout-directory/corrections`) returning `HMS-COR-XXXX-XXXX`, alongside `MedicineSourceReviewQueue.jsx`.

3. **Tab 3 — Private Evidence & Checklist:**
   - 6-item interactive counter enquiry & safety checklist plus browser-local file validation (`JPG`, `PNG`, `WEBP`, `PDF` up to 5 MB / 4096×4096 px); rejects executables, HTML, SVG, scripts, and spoofed signatures.
   - Strips raster EXIF/GPS/comment metadata via canvas redraw and `stripJpegMetadataBytes` / `stripPngMetadataBytes` fallback while disclosing visible pixel exposure (patient names, UHID/MRN, faces, QR codes) and unstripped PDF properties.
   - Saves sanitized metadata-only drafts per user/guest scope under `chs_medicine_stockout_directory_v1` (guarded by `inspectStorageWrite`), plus JSON checklist export/import.

4. **Tab 4 — Editable Summary & Export:**
   - Structured summary with issue category, substitution-boundary disclaimer, dates, local evidence inventory, and currently verified official citations (excluding stale, unverified, conflicting, missing, or retired sources).
   - Editable `<textarea>` with live PII/clinical check and mandatory user review checkbox gating Copy, Download `.txt`, and Print. External links state `(leaves Civic Help Setu)`.

---

## 3. Data Provenance, Freshness Policy & Moderation Governance

- **Catalog Owner:** Civic Help Setu Public Health Access Maintainers (`src/data/medicineStockoutDirectoryCatalog.js`, catalog version `2026.12.1`, schema `1.0.0`).
- **Source Provenance:** Every non-null URL uses `https://` on `.gov.in` or `.nic.in` portals attested in Civic Help Setu. Missing `publicationDate` / `effectiveDate` fields remain `null`; no unverified fees, deadlines, or officer phonebooks are fabricated.
- **Configurable Freshness Policy (`FRESHNESS_MAX_AGE_DAYS`):**
  - `counter_stock_notice`: `14` days
  - `procurement_supply_portal`: `30` days
  - `grievance_channel`: `30` days
  - `formulary_schedule`: `90` days
  - `statutory_policy`: `180` days
  - Stale, future-dated, invalid-date, and non-`verified` records have `canPresentAsCurrentVerified: false`, display a danger warning, and are omitted from verified summary citations.
- **Moderation & Audit Governance:**
  - Server-side Clerk JWT + `publicMetadata.role === 'admin'` + `publicMetadata.jurisdiction` checks (`authorizeMaintainer` + `isJurisdictionPermitted`) guard `/reviews`, `/audit`, `/review`, and `/correction-decision` (never email or display name).
  - Review actions (`approve`, `correct`, `needs_correction`, `retire`, `reopen`) require optimistic `expectedRevision` matching (`409` on conflict) and write field diffs (`computeRecordDiff`), reviewer ID, UTC timestamp, and reason to `medicineStockoutAudit`.
  - Public write endpoint `POST /api/medicine-stockout-directory/corrections` enforces IP rate limiting (`12 req / 60s`), `16 KB` cap, PII & clinical-prompt screening, and single-flight deduplication.

---

## 4. Non-Clinical Boundary, Privacy & Known Limitations

- **Zero clinical advice & zero automated filing:** Never recommends drug substitutions, dosage modifications, or stopping treatment, and never submits government grievances automatically.
- **Language boundary:** Genuine UI label translations reside in `src/locales/{en,hi,bn,ta}.json` (`nav.medicineStockoutDirectory`, `medicineStockout.*`); official procedural text remains in authoritative English with `UntranslatedBadge` disclosure.
- **Known limitations:**
  - Does not provide live hospital pharmacy counter inventory or DVDMS warehouse stock numbers.
  - Visual content inside uploaded images (patient names, UHID/MRN, faces) and PDF properties cannot be automatically redacted in-browser and require manual masking before official submission.
  - District CMO directories and per-hospital local-purchase SOPs are marked `missing` or `conflicting` (`url: null`) until verified locally.
  - Serverless in-memory rate limiting applies per warm instance; edge/WAF rate limiting is recommended in production.

---

## 5. Migration & Rollback Strategy

- **Additive Schema & Storage Isolation:**
  - Browser drafts use dedicated `localStorage` key `chs_medicine_stockout_directory_v1` (`schemaVersion: 1`) scoped per `user:<id>` or `guest`, leaving `#3336`, `#3837` (`chs_medicine_price_control_progress_v1`), `/hospital-grievance-escalation`, and `/health-services` untouched.
  - Firestore collections `medicineStockoutReviews`, `medicineStockoutCorrections`, and `medicineStockoutAudit` are locked against direct client read/write in `firebase/firestore.rules`.
- **Zero-Risk Rollback:**
  1. Revert the feature branch commit(s) to remove `/medicine-stockout-directory` and `/api/medicine-stockout-directory` cleanly without disturbing existing healthcare or medicine-price features.
  2. Retain audit collections in Firestore as read-only records if already deployed; no destructive migration is required.
  3. Exported `.txt` summaries and `.json` checklists remain usable offline.

---

## 6. Measurable Acceptance Checks

| Dimension | Measurable Criterion | Verification Method |
|---|---|---|
| Correctness | Strict schema/URL/ISO-date validation rejects invalid records and conflicting duplicate IDs; stale/non-verified sources excluded from verified presentation; 5 authority tiers separated | `src/services/medicineStockoutDirectoryEngine.test.js` & `src/data/medicineStockoutDirectoryFixtures.js` |
| Privacy & Security | Zero Aadhaar/ABHA/UHID/phone/email/credential or clinical substitution prompts accepted in drafts, corrections, or exports; raster EXIF stripped; executables/HTML/SVG rejected; per-user isolated drafts; server Clerk RBAC + jurisdiction scoping + rate limit + `409` concurrency check | `src/services/medicineStockoutDirectoryEvidenceService.test.js`, `tests/medicine-stockout-directory-api.test.js`, `npm run lint:security` |
| Accessibility | Single `<h1>`, paired `<label htmlFor>`, keyboard `tablist` (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `aria-live="polite"`, `role="alert"`, responsive grids (`360px`/`768px`/`1280px`) with zero horizontal overflow | `src/features/medicineStockoutDirectory/Navigator.test.jsx`, `src/pages/MedicineStockoutDirectoryPage.test.jsx` |
| Performance & Resilience | Lazy-loaded route chunk; low-bandwidth mode toggle; explicit `loading`, `empty`, `partial_offline`, `network_error`, and `server_error` (`503`) recovery with zero external assets | `src/features/medicineStockoutDirectory/Navigator.test.jsx`, `npm run build` |
| Regression & Maintainability | Existing `#3336`, `/medicine-price-control`, `/hospital-grievance-escalation`, `/health-services`, `MOCK_SERVICES`, `Navbar`, `Services`, `RouteMetadata`, `locales`, `diagnostics`, and `api/[...path].js` remain green | `tests/medicine-stockout-directory-regression.test.jsx`, `npm test`, `npm run build` |
