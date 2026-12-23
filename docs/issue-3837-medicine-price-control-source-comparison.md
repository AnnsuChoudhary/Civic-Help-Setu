# Medicine Price-Control and Essential Drug Availability Source Comparison (`#3837`)

## 1. Objective & Entry Points

Delivers an end-to-end, jurisdiction-aware civic workflow for official NPPA DPCO price-control notifications, equivalent formulation/strength/pack normalization, overcharge evidence checklists, private progress tracking with printable evidence summaries, separated citizen reporting, and a human verification queue with auditable correction history.

- **Feature module**: `src/features/3837-medicine-price-control-comparison/`
  - `medicinePriceModel.js` — reusable jurisdiction-aware schemas (`AUTHORITY_LEVELS`, `SERVICE_CATEGORIES`, `validateAuthorityServiceRecord`, `validatePriceNotificationRecord`), `.gov.in` / `.nic.in` HTTPS provenance validator, exact-boundary timestamp evaluator (`evaluateSourceStatus`), equivalent formulation/strength/dosage-form/pack-size & tax-inclusive vs ex-GST comparator (`compareFormulationAndPrice`), changed/expired/stale/missing/conflicting/duplicate/unavailable snapshot builder (`buildMedicineBoardSnapshot`), privacy-by-default scanner (`scanSensitiveMedicineInput`), `< 5` aggregate builder (`buildAvailabilityGapSummary`), printable summary generator (`buildPrintableEvidenceSummary`), and auditable correction ledger (`buildAuditableCorrectionLedger`).
  - `__fixtures__/medicinePriceFixtures.js` — curated official authorities (`NPPA`, `PMBJP Jan Aushadhi`, `RMSCL Rajasthan`, `TNMSC Tamil Nadu`), superseded/active/stale/expired price notifications, document checklists, and synthetic edge-case fixtures (conflicting rules, broken links, missing data, exact & conflicting duplicates).
  - `medicinePriceLocales.js` — multilingual UI labels (`en`, `hi`, `bn`, `ta`), plain-language journey steps, and contextual terminology glossary while keeping authoritative statutory circulars in English.
  - `medicinePriceStorage.js` — memory-only by default; optional consent-gated browser-local persistence (`chs_medicine_price_control_progress_v1`) written strictly via `safeStorageWrite` (`src/services/sensitiveStorageGuardService.js`), plus sanitized JSON draft export/import with automatic re-verification reset when the underlying official notification revision changes.
  - `MedicinePriceControlBoard.jsx` + `MedicinePriceControlBoard.css` — WAI-ARIA keyboard-navigable (`ArrowLeft`, `ArrowRight`, `Home`, `End`), screen-reader-labelled, low-bandwidth-ready workspace.
- **Page & Routes**:
  - `src/pages/MedicinePriceControlPage.jsx`
  - `/medicine-price-control`, `/essential-drug-price-comparison`, `/services/medicine-price-control` (registered in `src/App.jsx`, `src/components/Navbar.jsx`, and `src/utils/diagnostics.js`).
- **Verification Queue & API**:
  - `/api/medicine-price-reports` (`api/_lib/handlers/medicine-price-reports.js`, registered in `api/[...path].js`)
  - Admin console queue: `src/components/admin/MedicinePriceReviewQueue.jsx` rendered in `src/pages/Admin.jsx`.

## 2. Explicit Boundaries & Non-Claims

- **No guaranteed outcomes**: Never guarantees refund, consumer compensation, legal penalty, eligibility, or live pharmacy stock availability.
- **Non-clinical boundary**: Never recommends medicine substitutions (brand-to-generic or cross-salt), dosage changes, or treatment decisions (`detectClinicalAdvicePrompt` actively refuses clinical prompts and directs users to their prescribing doctor).
- **3-layer availability separation**: Distinguishes Policy Lists (`NLEM` / `State EDL`), Facility Tier Formularies (`PHC` / `CHC` / `DH`), and Live Counter Stock (always reported as unknown / verify at counter; `liveStockClaimed: false` is enforced by schema validation).
- **Official vs. user reports**: Official `.gov.in` / `.nic.in` notifications (`data-origin="official_record"`) are strictly separated from unverified citizen reports (`data-origin="user_report"`). Public aggregates suppress counts below `5`.

## 3. Jurisdiction, Provenance, and Edge-Case Handling

- **Visible jurisdiction & scheme year**: Every authority, notification, comparison output, printable summary, and audit entry shows normalized `jurisdictionLabel` and `schemeYear` (`2025-26`, `2026-27`, etc.) alongside `effectiveFrom` / `effectiveTo`.
- **Per-item source provenance**: Every rule, statutory fee, status, checklist item, and procedure links to an official `.gov.in` / `.nic.in` HTTPS URL, issuing authority, `publishedAt`, and ISO `verifiedAt` timestamp.
- **Changed, expired, stale, broken, missing, conflicting & duplicate records**:
  - Notifications referencing an earlier ID via `corrects` move the prior notice to `archivedNotifications` (`archivedBecause: 'corrected'`) and flag the active notice (`isChangedNotice: true`).
  - Notices past `effectiveTo` move to `archivedNotifications` (`archivedBecause: 'expired'`).
  - Sources past `freshnessDays` (`90` days) are flagged `stale`; `linkStatus: 'broken'` is flagged `broken_link`; `dataStatus: 'missing'` or `'unavailable'` renders explicit `role="alert"` warnings and prevents speculative comparisons.
  - Conflicting active rules/prices and duplicate record IDs are flagged side-by-side in `conflicts` / `duplicateRecords` without guessing a winner.

## 4. Privacy-by-Default & Security Controls

- **Zero sensitive inputs**: Never requests OTPs, passwords, Aadhaar, ABHA IDs, PAN, phone numbers, email addresses, or prescription scans. Client and server scanners (`scanSensitiveMedicineInput`) block sensitive text and raw base64 payloads.
- **Consent-gated storage**: Device-local progress requires explicit opt-in under allowlisted key `chs_medicine_price_control_progress_v1` and supports immediate deletion / consent withdrawal.
- **Clerk RBAC moderation**: `GET /api/medicine-price-reports?view=queue` and `PATCH /api/medicine-price-reports` require a verified active Clerk session and `admin` role in `publicMetadata`. Finalized review decisions cannot be overwritten (`409`) and append to an immutable correction history without mutating official records.

## 5. Verification Commands

```bash
npx vitest run \
  src/features/3837-medicine-price-control-comparison/medicinePriceModel.test.js \
  src/features/3837-medicine-price-control-comparison/MedicinePriceControlBoard.test.jsx \
  src/pages/MedicinePriceControlPage.test.jsx \
  api/_lib/handlers/medicine-price-reports.test.js \
  tests/api-dispatcher-loads.test.js
npm run lint
npm run lint:security
npm run contracts:check -- --base main
npm run build
```

## 6. Manual Fallback

If offline or if `/api/medicine-price-reports` is unavailable, citizens can still use all embedded official NPPA/PMBJP/State EDL snapshots, run formulation/pack/GST arithmetic comparisons, export sanitized `.json` drafts, and download or print offline evidence dossiers with `[FILL OFFLINE]` placeholders for filing directly on `https://nppaipdms.gov.in/` (Toll-Free `1800-111-255`) or `https://consumerhelpline.gov.in/` (`1915`).
