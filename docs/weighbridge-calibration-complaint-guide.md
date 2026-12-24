# Public Weighbridge Calibration and Market Measurement Complaint Guide (#4349)

## 1. Existing Codebase Audit & Gap Confirmation
Before implementing `#4349`, the existing Civic Help Setu codebase was audited:
- `src/pages/WeighbridgeMeasurementGuidePage.jsx` and `src/services/weighbridgeMeasurementGuideService.js` (`#3612`, `/weighbridge-measurement-guide`, `/market-measurement-complaint-guide`) provide only a minimal client-side Level-2 guide with 3 static national links, 9 basic state text summaries, localStorage-only drafts, and no backend persistence, no 5-tier authority directory, no source schema versioning, no staleness/conflict/missing-field governance, no source-review queue or moderation audit log, no evidence attachment magic-byte validation or EXIF/PDF metadata stripping, no registration-free exports with citations, no summary review confirmation gate, and no translation framework integration.
- `src/services/issue3350ApmcWeighmentAssayingDisputeService.js` (`#3350`) is a stateless farmer-only APMC agricultural lot weighment & assaying service.
- `src/services/attachmentSafeUploadService.js` (`#2845`) provides shared client-side magic-byte validation, EXIF/XMP/IPTC/image-comment/PDF `/Info` stripping, and SHA-256 deduplication; it is reused directly.

**Conclusion:** No existing Civic Help Setu feature solved the Level-3 Public Weighbridge Calibration and Market Measurement Complaint Guide problem. Existing routes (`/weighbridge-measurement-guide`, `/market-measurement-complaint-guide`) remain untouched for zero regression.

---

## 2. Target Audiences, Permissions, Journey States & Non-Goals
- **Target Audiences:** Truck operators and produce haulers using public Dharmakantas; retail/wholesale buyers observing market scale issues; civic volunteers/legal-aid assistants; authorized Legal Metrology content reviewers and administrators.
- **Permissions:**
  - *Guest (unauthenticated):* Search/filter rules, inspect 5-tier authorities, run slip math checks, validate/strip files locally, save consent-gated local drafts, export Markdown checklist & JSON evidence index, flag stale/conflicting sources.
  - *Signed-in Citizen:* All guest capabilities plus account-isolated private drafts (`GET/POST/DELETE /api/weighbridge-calibration/drafts`) and appeals on `rejected` / `needs_correction` records.
  - *Reviewer / Administrator:* Backend-verified via Clerk `publicMetadata` (`weighbridgeRole` / `role: 'admin'`); manages `/review-queue`, `/sources/ingest`, moderation decisions (`approved`, `needs_correction`, `rejected`, `retired`), and hash-chained `/audit` log (`weighbridgeCalibration.review` & `weighbridgeCalibration.audit` in `src/services/accessControl.js`).
- **Journey States:** `1. Preserve Weighment Slip & Verification Marks` -> `2. Validate & Strip Metadata From Evidence Files` -> `3. Search Authorities, Rules & Freshness Alerts` -> `4. Editable Summary, Mandatory Review Gate & Export` -> `5. Source Review Queue, Appeals & Audit Log`.
- **Explicit Non-Goals:** Does NOT directly file complaints to Legal Metrology, NCH 1915, CPGRAMS, or Consumer Commissions; does NOT adjudicate defect/fraud/tampering; does NOT instruct on opening seals or test-loading scales; does NOT store raw binary uploads on servers.

---

## 3. Provenance, Maintenance Ownership & Authorities
- **Maintenance Owner:** Civic Help Setu Consumer Rights & Legal Metrology Maintainers (`GoldRay19` / core maintainers).
- **Schema Versions:** Workspace/Draft Schema `weighbridge-calibration/v1`; Source Registry Schema `weighbridge-source-registry/v1`.
- **5-Tier Responsible Authorities:**
  - **Central:** Department of Consumer Affairs — Legal Metrology Division (`consumeraffairs.gov.in`), National Consumer Helpline 1915 (`consumerhelpline.gov.in`), CPGRAMS (`pgportal.gov.in`).
  - **State:** State/UT Controllers of Legal Metrology (Maharashtra `grievances.maharashtra.gov.in`, Delhi `weights.delhi.gov.in`, Karnataka `legalmetrology.karnataka.gov.in`, Uttar Pradesh `up.gov.in`).
  - **District:** District Legal Metrology Officer (LMO) & District Consumer Disputes Redressal Commission (`edaakhil.nic.in`).
  - **Municipal:** Municipal Corporation / Nagar Palika Market Superintendent & Trade Licensing Wing (`mohua.gov.in`).
  - **Institutional:** Government Approved Test Centres (GATC), RRSLs & NABL-Accredited Calibration Labs (`nabl-india.org`).
- **Source Governance Rules:** Every source captures `sourceName`, `authority`, `authorityLevel`, `jurisdiction`, `url` (`https://`), `issueDate`, `lastCheckedAt`, and `reviewIntervalDays` (30–180 days based on policy volatility). `binding_requirement` is separated from `explanatory_note` and `unverified_submission`. Stale records (`ageDays > reviewIntervalDays`), conflicts, missing fields, and `awaiting_verification` flags raise explicit caution banners.

---

## 4. Moderation Policy, Corrections & Appeals
- Public visitors can submit flags (`POST /api/weighbridge-calibration/submissions`), which are deduplicated by content fingerprint, validated against PII and unsafe URLs, and strictly tagged `unverified_submission` + `awaiting_verification`.
- Reviewers/admins transition records to `approved`, `needs_correction`, `rejected`, or `retired` with a mandatory neutral reason (`POST /api/weighbridge-calibration/review-queue/:id/decide`).
- Every state change appends a SHA-256/FNV hash-chained entry to the audit log (`GET /api/weighbridge-calibration/audit`).
- `rejected` or `needs_correction` records can be appealed (`POST /api/weighbridge-calibration/appeals`), moving them back to `awaiting_verification`.

---

## 5. Product Limitations & Residual Privacy Risks
- **No Direct Government Integration:** Never claims an official complaint occurred inside Civic Help Setu; all external filings happen outside the platform via official links.
- **No Legal Proof from Estimates:** Secondary weighment comparisons and slip arithmetic (`Gross - Tare = Net`) are advisory checks and do not establish breach of Maximum Permissible Error (MPE) or fraud.
- **Residual File Metadata Risk:** Browser validation (`attachmentSafeUploadService.js`) enforces magic bytes, blocks disguised executables, encrypted PDFs, and active-script PDFs, and strips EXIF/GPS/XMP/IPTC/image comments/PDF `/Info`. **Residual Risk:** Automated stripping cannot blur personal phone numbers, Aadhaar, or vehicle owner details visible inside photograph pixels or unparsed PDF XMP streams; users must mask visible sensitive data prior to selecting files and confirm the pre-upload disclosure.
- **Unofficial Translations:** Non-English UI strings (`hi`, `bn`, `ta`) render `UntranslatedBadge` and `FALLBACK_NOTE`; authoritative statutory excerpts stay in English.

---

## 6. Safe Migration & Rollback Plan
- **Client Storage (`chs_weighbridge_calibration_v1`):**
  - Registered in `STORAGE_INVENTORY_ALLOWLIST` with `consentRequired: true` and per-account scope isolation (`guest_local` vs `acct_<id>`).
  - `migrateWeighbridgeState()` upgrades legacy `v0` payloads into `weighbridge-calibration/v1` while saving `previousVersionSnapshot`.
  - `rollbackStoredWeighbridgeState()` restores pre-migration payloads cleanly; `clearWeighbridgeState()` purges account data on consent withdrawal.
- **Backend Store (`api/_lib/weighbridgeCalibrationStore.js`):**
  - Uses versioned Firestore collections (`weighbridgeCalibrationSources`, `weighbridgeCalibrationSubmissions`, `weighbridgeCalibrationDrafts`, `weighbridgeCalibrationAudit`).
  - Deployed environments fail closed (`503`) if `WEIGHBRIDGE_CALIBRATION_SALT` or Firestore credentials are missing.
  - Rollback removes `"weighbridge-calibration"` from `api/[...path].js` while keeping stored records intact.

---

## 7. Acceptance Metrics
| Dimension | Target | Verification |
| --- | --- | --- |
| Accuracy & Provenance | 100% of official sources carry `url`, `issueDate`, `lastCheckedAt`, `reviewIntervalDays`, binding classification & stale/conflict evaluation | `weighbridgeCalibrationService.test.js` |
| Security & Privacy | 0 PII/binary leaks; 100% backend RBAC enforcement (403 for citizens on queue/audit/ingest); cross-account isolation (403); rate limits (429) | `weighbridge-calibration-api.test.js`, `weighbridgeCalibrationStorage.test.js`, `eslint:security` |
| Accessibility & Responsiveness | Skip link, semantic landmarks, arrow-key tablist, visible `:focus-visible` outlines, `aria-live` updates, zero overflow at `360px`/`768px`/`1280px` | `WeighbridgeCalibrationWorkspace.test.jsx`, `WeighbridgeCalibrationWorkspace.css` |
| Performance & Regressions | Lazy-loaded route chunk, low-bandwidth mode, 100% existing routes & `MOCK_SERVICES` preserved | `weighbridge-calibration-regression.test.jsx`, `npm run build` |

---

## 8. Manual QA Checklist for Maintainers
1. **Guest Slip Check & No-Login Exports:** Open `/weighbridge-calibration-guide` signed out, enter valid weighbridge slip numbers (`Gross: 14820`, `Tare: 5200`, `Net: 9620`), verify formula output and 5-tier authorities, and export both `.md` checklist and `.json` evidence index confirming official URLs and `Last Checked` dates are included.
2. **Privacy & Neutrality Guards:** Enter a phone number (`9876543210`), Aadhaar (`1234 5678 9012`), or accusatory word (`fraud`) into slip observations and confirm validation blocks saving/analysis.
3. **Pre-Upload Disclosure & File Stripping:** In Tab 2, select a file without ticking disclosure (expect immediate rejection). Tick disclosure, test an `.exe`-header or encrypted PDF (expect rejection with next-step guidance), then test a PNG with a `tEXt` chunk (expect stripped metadata summary).
4. **Summary Review Gate:** In Tab 4, click `Generate Structured Summary`, then click `Copy Reviewed Summary` before checking the review confirmation checkbox (expect block alert); tick confirmation and confirm copy succeeds.
5. **Cross-Account Isolation & Moderation:** Save a draft as Citizen A; sign in as Citizen B and verify Citizen A's draft is invisible; sign in as Admin on Tab 5 to review queue items and inspect the hash-chained audit trail.
6. **Responsive, Offline & Print Verification:** Test at `360px`, `768px`, and `1280px` viewports with offline mode enabled; confirm offline banner displays, zero horizontal overflow occurs, and print preview preserves citations and verification dates.
