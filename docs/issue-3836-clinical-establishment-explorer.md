# Clinical Establishment Registration and Public Facility Disclosure Explorer (`#3836`)

## 1. Objective & Entry Points

Delivers a jurisdiction-aware civic explorer for state/UT clinical establishment registry links, facility category and registration status inspection, public facility disclosure verification, duplicate record resolution, and separated citizen discrepancy reporting with a human verification queue and auditable correction history.

- **Feature module**: `src/features/3836-clinical-establishment-explorer/`
  - `clinicalEstablishmentExplorerModel.js` — reusable jurisdiction-aware schemas (`AUTHORITY_LEVELS`, `SERVICE_CATEGORIES`, `FACILITY_CATEGORIES`, `REGISTRATION_STATUSES`, `DISCLOSURE_STATUSES`, `validateAuthorityRecord`, `validateFacilityDisclosureRecord`), `.gov.in` / `.nic.in` HTTPS provenance validator, exact-boundary timestamp evaluator (`evaluateSourceStatus`), facility disclosure & duplicate resolution engine (`evaluateFacilityDisclosureAndDuplicates`), changed/expired/stale/missing/conflicting/duplicate/unavailable snapshot builder (`buildClinicalExplorerSnapshot`), privacy-by-default scanner (`scanSensitiveEstablishmentInput`), `< 5` aggregate builder (`buildDisclosureGapSummary`), printable summary generator (`buildPrintableDisclosureSummary`), and auditable correction ledger (`buildAuditableCorrectionLedger`).
  - `__fixtures__/clinicalEstablishmentFixtures.js` — curated official registering authorities (`MoHFW CEA Central`, `DGMH UP`, `DRA Lucknow`, `WBCERC West Bengal`, `Maharashtra BNRA`, `Tamil Nadu DMS`, `Delhi DGHS stale/conflicting`), facility disclosure snapshots (including provisional-to-permanent upgrade chain, expired temporary window, missing digital register, broken portal link), disclosure checklist items, and synthetic edge-case fixtures (conflicting state vs. district records, exact & conflicting duplicates).
  - `clinicalEstablishmentExplorerLocales.js` — multilingual UI labels (`en`, `hi`, `bn`, `ta`), plain-language journey steps, and contextual terminology glossary while keeping authoritative statutory circulars in English.
  - `clinicalEstablishmentExplorerStorage.js` — memory-only by default; optional consent-gated browser-local persistence (`chs_clinical_establishment_explorer_v1`) written strictly via `safeStorageWrite` (`src/services/sensitiveStorageGuardService.js`), plus sanitized JSON draft export and pasteable import with automatic re-verification reset when the underlying official facility revision changes.
  - `ClinicalEstablishmentExplorer.jsx` + `ClinicalEstablishmentExplorer.css` — WAI-ARIA keyboard-navigable (`ArrowLeft`, `ArrowRight`, `Home`, `End`), screen-reader-labelled, low-bandwidth-ready explorer workspace.
- **Page & Routes**:
  - `src/pages/ClinicalEstablishmentExplorerPage.jsx`
  - `/clinical-establishment-explorer`, `/facility-disclosure-explorer`, `/services/clinical-establishment-explorer` (registered in `src/App.jsx`, `src/components/Navbar.jsx`, and `src/utils/diagnostics.js`).
- **Verification Queue & API**:
  - `/api/clinical-establishment-reports` (`api/_lib/handlers/clinical-establishment-reports.js`, registered in `api/[...path].js`)
  - Admin console queue: `src/components/admin/ClinicalEstablishmentReviewQueue.jsx` rendered in `src/pages/Admin.jsx`.

## 2. Explicit Boundaries & Non-Claims

- **No guaranteed outcomes**: Never guarantees registration eligibility, fee waivers, inspection findings, legal outcomes, or live bed/doctor availability (`outcomeGuaranteed: false`, `liveBedAvailabilityClaimed: false`).
- **Non-clinical boundary**: Administrative registration status is never treated as a clinical quality rating or hospital recommendation (`clinicalRatingProvided: false`, `detectClinicalOrQualityPrompt` actively refuses clinical quality or live bed queries and directs medical emergencies to `112`/`108`).
- **Official vs. user reports**: Official `.gov.in` / `.nic.in` registry disclosures (`data-origin="official_record"`) are strictly separated from unverified citizen discrepancy reports (`data-origin="user_report"`). Public aggregates suppress counts below `5`.

## 3. Jurisdiction, Provenance & Edge-Case Handling

- **Visible jurisdiction & scheme/registry year**: Every authority, facility snapshot, disclosure/duplicate evaluation, printable summary, and audit entry shows normalized `jurisdictionLabel` and `schemeYear` (`2025-26`, `2026-27`, etc.) alongside `effectiveFrom` / `effectiveTo`, explicitly distinguishing Central CEA 2010 adopted states from dedicated State Acts (`WB CEA 2017`, `Bombay Nursing Homes Registration Act 1949`, `TN CEA 1997`, `Delhi Nursing Homes Registration Act 1953`).
- **Per-item source provenance**: Every rule, fee, status, disclosure item, checklist step, and procedure links to an official `.gov.in` / `.nic.in` HTTPS URL, issuing authority, `publishedAt`, and ISO `verifiedAt` timestamp.
- **Changed, expired, stale, broken, missing, conflicting & duplicate records**:
  - Records referencing an earlier ID via `corrects` move the prior record to archived (`archivedBecause: 'corrected'`) and flag the replacement (`isChangedNotice: true`).
  - Records past `effectiveTo` move to archived (`archivedBecause: 'expired'`).
  - Sources past `freshnessDays` (`90` days) are flagged `stale`; `linkStatus: 'broken'` is flagged `broken_link`; `dataStatus: 'missing'` or `'unavailable'` renders explicit `role="alert"` warnings (`absence from a digital list is not proof of non-registration`).
  - Conflicting rules/records and duplicate record IDs or overlapping facility+registration+district entries are flagged side-by-side without guessing a winner or auto-merging.

## 4. Privacy-by-Default & Security Controls

- **Zero sensitive inputs**: Never requests OTPs, passwords, Aadhaar, ABHA IDs, PAN, phone numbers, email addresses, patient diagnoses/UHIDs, or file uploads. Client and server scanners (`scanSensitiveEstablishmentInput`) block sensitive text and raw base64 payloads.
- **Consent-gated storage**: Device-local progress requires explicit opt-in under allowlisted key `chs_clinical_establishment_explorer_v1` and supports immediate purge / consent withdrawal.
- **Clerk RBAC moderation**: `GET /api/clinical-establishment-reports?view=queue` and `PATCH /api/clinical-establishment-reports` require a verified active Clerk session and `admin` role in `publicMetadata`. Finalized review decisions cannot be overwritten (`409`) and append to an immutable correction history without mutating official records.

## 5. Verification Commands

```bash
npx vitest run \
  src/features/3836-clinical-establishment-explorer/clinicalEstablishmentExplorerModel.test.js \
  src/features/3836-clinical-establishment-explorer/ClinicalEstablishmentExplorer.test.jsx \
  src/pages/ClinicalEstablishmentExplorerPage.test.jsx \
  api/_lib/handlers/clinical-establishment-reports.test.js
npx eslint -c eslint.security.config.js --max-warnings 0 \
  src/features/3836-clinical-establishment-explorer/clinicalEstablishmentExplorerModel.js \
  src/features/3836-clinical-establishment-explorer/__fixtures__/clinicalEstablishmentFixtures.js \
  src/features/3836-clinical-establishment-explorer/clinicalEstablishmentExplorerLocales.js \
  src/features/3836-clinical-establishment-explorer/clinicalEstablishmentExplorerStorage.js \
  src/features/3836-clinical-establishment-explorer/ClinicalEstablishmentExplorer.jsx \
  src/pages/ClinicalEstablishmentExplorerPage.jsx \
  src/components/admin/ClinicalEstablishmentReviewQueue.jsx \
  src/App.jsx src/components/Navbar.jsx src/pages/Admin.jsx \
  src/services/sensitiveStorageGuardService.js src/utils/diagnostics.js
npm run contracts:check
npm run build
```

## 6. Manual Fallback

If offline or if `/api/clinical-establishment-reports` is unavailable, citizens can still use all embedded official authority and facility snapshots, run disclosure and duplicate checks, export sanitized `.json` drafts, and download or print offline evidence summaries with `[FILL OFFLINE]` placeholders for filing directly via `https://www.clinicalestablishments.gov.in/` or their District Registering Authority (CMO / DM).
