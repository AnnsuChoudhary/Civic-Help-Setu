# Government Bus Pass Eligibility, Renewal and Concession Dispute Navigator (`#4348`)

## 1. Existing Codebase Audit & Gap Confirmation
Before implementing `#4348`, the existing Civic Help Setu codebase was audited:
- `src/pages/TransitConcessionsDirectory.jsx`, `src/data/transitConcessions.js`, and `api/_lib/handlers/transit-concessions.js` (`/transit-concessions`) cover only 7 operators across Bus, Metro, and Suburban Rail, and every record currently carries `status: 'unverified'` with `null` rule fields (`eligibility`, `application`, `renewal`, `lostOrBlockedPass`, `fees`, `validity`, `routeExclusions`). It lacks rejection reasons, concession dispute/grievance routing across 5 authority tiers, account-isolated private drafts, evidence metadata stripping, structured summaries with a mandatory review gate, and registration-free exports with citations.
- `src/pages/StudentTransportConcessionAssistant.jsx` (`/student-transport-concession-assistant`, `#4507`) is a generic student-only `localStorage` checklist with no operator-specific concession rules, no senior/Divyangjan/women/freedom-fighter categories, no backend governance, and no dispute or appeal workflows.
- `src/services/issue3364StateBusPassDirectoryService.js` (`#3364`) is a stateless service-only reference helper (not mounted as an interactive application route or workspace) and lacks rejection workflows, dispute handling, file sanitization, source-review moderation/audit logs, and account-isolated drafts.
- `src/services/attachmentSafeUploadService.js` (`#2845`) provides client-side magic-byte checks, EXIF/XMP/IPTC/text-chunk/PDF `/Info` metadata stripping, and SHA-256 deduplication and is reused directly.

**Conclusion:** No existing Civic Help Setu feature solved the integrated Level-3 Government Bus Pass Eligibility, Renewal and Concession Dispute Navigator problem. Existing routes (`/transit-concessions`, `/student-transport-concession-assistant`) and `issue3364StateBusPassDirectoryService.js` remain untouched for zero regression.

---

## 2. Target Audiences, User Stories, Permissions, Journey States & Non-Goals
- **Target Audiences:** Students (school, college, ITI, university); senior citizens & Divyangjan (UDID / SADAREM >=40%) passengers; notified women-scheme, freedom-fighter, journalist, and daily commuters; civic volunteers & legal-aid navigators; verified transport content reviewers and administrators.
- **Permissions (`FEATURE_SPEC.permissions`):**
  - *Guest (unauthenticated):* Search/filter sources, check operator rules & renewal windows, run rejection/dispute route checks, validate/strip files locally after privacy disclosure, save consent-gated local drafts, export cited Markdown checklists & JSON evidence indexes, and flag stale/conflicting sources (`awaiting_verification`).
  - *Signed-in Citizen:* All guest capabilities plus account-isolated backend drafts (`GET/POST/DELETE /api/bus-pass-navigator/drafts`) and appeals on `rejected` or `needs_correction` records (`POST /api/bus-pass-navigator/appeals`).
  - *Reviewer / Administrator:* Backend-verified via Clerk `publicMetadata` (`busPassRole` / `role: 'admin'`); manages `GET /review-queue`, `POST /sources/ingest`, moderation decisions (`approved`, `needs_correction`, `rejected`, `retired`), and the hash-chained `GET /audit` trail (`busPassNavigator.review` & `busPassNavigator.audit` in `src/services/accessControl.js`).
- **Journey States:** `1. Eligibility, Renewal & Rejection Check` -> `2. Private Evidence Validation & Metadata Strip` -> `3. 5-Tier Authorities, Rules & Freshness Search` -> `4. Editable Grievance Summary, Review & Export` -> `5. Source Review Queue, Appeals & Audit Log`.
- **Explicit Non-Goals:** Does NOT directly submit bus pass applications, renewals, or grievances to SRTCs, MoRTH, CPGRAMS, or e-Daakhil; does NOT make binding eligibility or refund decisions; does NOT store raw binary uploads or personal IDs (Aadhaar, PAN, phone, email, OTP) on servers; does NOT conflate State Road-Transport Bus Passes with Indian Railways concessions (`MST/QST/Railway Divyangjan ID`).

---

## 3. Provenance, Maintenance Ownership & 5-Tier Authorities
- **Maintenance Owner:** Civic Help Setu Public Transit & Citizen Rights Maintainers (`GoldRay19` / core maintainers).
- **Schema Versions:** Workspace/Draft Schema `bus-pass-navigator/v1`; Source Registry Schema `bus-pass-source-registry/v1`.
- **5-Tier Responsible Authorities:**
  - **Central:** MoRTH Parivahan Sewa (`parivahan.gov.in`), DEPwD Swavlamban UDID Portal (`swavlambancard.gov.in`), CPGRAMS (`pgportal.gov.in`), National Consumer Helpline 1915 (`consumerhelpline.gov.in`).
  - **State:** State Transport Departments & SRTCs — DTC (`dtcpass.delhi.gov.in`), BMTC & KSRTC via Seva Sindhu (`mybmtc.karnataka.gov.in`, `sevasindhu.karnataka.gov.in`), MSRTC (`msrtc.maharashtra.gov.in`), MTC/TNSTC (`mtcbus.tn.gov.in`), UPSRTC (`upsrtc.up.gov.in`), GSRTC (`pass.gsrtc.in`), TGSRTC (`tgsrtcpass.cgg.gov.in`).
  - **District:** Regional Transport Officer (RTO/DTO), District Social Welfare / PwD Officer, District Consumer Disputes Redressal Commission (`edaakhil.nic.in`).
  - **Municipal:** Municipal City Bus Undertakings / ULB Transit Wings (e.g., BEST Mumbai `bestundertaking.com`).
  - **Institutional:** SRTC Depot Pass Sections, School/College Principal & Nodal Desks (EMIS/AISHE attestation), District Medical Boards (disability validity & escort endorsements).
- **Source Governance & Review Intervals:** Every source captures `sourceName`, `authority`, `authorityLevel`, `jurisdiction`, `url` (`https://`), `issueDate`, `lastCheckedAt`, and volatility-based `reviewIntervalDays` (30–60d for pass portal windows/ETIM circulars; 90–120d for central portals/district boards; 180d for statutory acts). Binding rules (`binding_requirement`), explanatory guidance (`explanatory_note`), and unverified submissions (`unverified_submission`) stay separated. Stale, conflicting, missing-field, and `awaiting_verification` statuses trigger caution banners.

---

## 4. Privacy, Metadata Stripping & Residual Risks
- **PII Minimization:** Blocks Aadhaar, PAN, Indian mobile numbers, emails, IFSC/bank accounts, OTP/passwords, JWTs, and personal name declarations on both client and server (`400 personal_data_rejected`).
- **Pre-Upload Disclosure & Local File Checks:** File picker remains disabled until the user confirms storage, retention, and residual risk terms. `attachmentSafeUploadService` checks magic bytes, rejects disguised executables, encrypted PDFs, and active-JS PDFs, deduplicates by SHA-256, and strips EXIF/GPS/XMP/IPTC/text-chunks/PDF `/Info` locally.
- **Residual Risks:** Visual text, printed barcodes/QR codes, and unparsed PDF XMP streams are not obscured automatically; users must mask visible identifiers prior to selecting files and review generated summaries before copying.
- **Unofficial Translations:** Non-English UI labels (`hi`, `bn`, `ta`) show `UntranslatedBadge` and `FALLBACK_NOTE`; authoritative English rule wording is preserved verbatim.

---

## 5. Safe Migration & Rollback Plan
- **Client Storage (`chs_bus_pass_navigator_v1`):** Registered in `STORAGE_INVENTORY_ALLOWLIST` with `consentRequired: true` and strict `guest_local` vs `acct_<actorId>` isolation. `migrateBusPassNavigatorState()` upgrades `v0` drafts into `bus-pass-navigator/v1` with `previousVersionSnapshot`; `rollbackStoredBusPassNavigatorState()` restores pre-migration fields; unchecking consent purges that account scope.
- **Backend Store (`api/_lib/busPassNavigatorStore.js`):** Uses versioned Firestore collections (`busPassNavigatorSources`, `busPassNavigatorSubmissions`, `busPassNavigatorDrafts`, `busPassNavigatorAudit`) and fails closed (`503`) in deployed environments if `BUS_PASS_NAVIGATOR_SALT` or Firestore credentials are missing.
- **Rollback:** Remove `"bus-pass-navigator"` from `api/[...path].js` and the lazy routes from `src/App.jsx` while keeping stored Firestore documents intact.

---

## 6. Acceptance Metrics
| Dimension | Target | Verification |
| --- | --- | --- |
| Accuracy & Provenance | 100% of sources track `url`, `issueDate`, `lastCheckedAt`, `reviewIntervalDays`, binding tier, stale/conflict/missing alerts & Railway separation | `busPassNavigatorService.test.js` |
| Security & Privacy | 0 PII/binary leaks; backend RBAC enforcement (401/403); cross-account draft isolation (403); rate limits (429) & honeypot rejection | `bus-pass-navigator-api.test.js`, `busPassNavigatorStorage.test.js`, `lint:security` |
| Accessibility & Responsiveness | Skip link, landmarks, arrow-key/Home/End tablist, `aria-live`, error focus, `>=44px` controls, zero overflow (`360px`/`768px`/`1280px`) | `BusPassNavigatorWorkspace.test.jsx`, `BusPassNavigatorWorkspace.css` |
| Performance & Regressions | Lazy route chunk, low-bandwidth mode, existing `/transit-concessions`, `/student-transport-concession-assistant`, and `MOCK_SERVICES` preserved | `bus-pass-navigator-regression.test.jsx`, `npm run build` |

---

## 7. Manual QA Checklist for Maintainers
1. **Eligibility, Renewal & Boundary Check:** Open `/bus-pass-navigator` signed out, select `Karnataka` / `BMTC` / `student` / `rejected` / `institution_attestation_missing`, verify 8-day expiry window and 5-tier authority links, then select `railway_vs_bus_confusion` and confirm the Indian Railways non-conflation notice displays.
2. **Privacy & Neutrality Guards:** Enter a phone number (`9876543210`) or Aadhaar (`1234 5678 9012`) into notes and submit (expect validation block); enter `"fraud"` and confirm neutral wording adjustment appears.
3. **Pre-Upload Disclosure & File Stripping:** On Tab 2, confirm file input is disabled until disclosure is ticked; test a disguised `.exe` or encrypted PDF (expect rejection with fix guidance), then attach a PNG with a `tEXt` chunk and confirm metadata stripping summary appears.
4. **Summary Review Gate & No-Login Export:** On Tab 4, generate a structured summary and click `Copy Reviewed Summary` before confirming review (expect block alert); tick review confirmation and confirm copy succeeds; test `.md` and `.json` exports signed out and verify official URLs and `Last Checked` timestamps appear.
5. **Cross-Account Isolation & Moderation:** Save a draft as Citizen A; switch to Citizen B and verify Citizen A's draft is invisible; sign in as Admin on Tab 5 to moderate an item and verify the hash-chained audit trail appends.
6. **Offline & Print Verification:** Toggle Offline mode and test `360px`/`768px`/`1280px` layouts; verify offline banner shows, no horizontal scroll occurs, and Print View preserves `Verified Source Citations & Verification Dates`.
