# District Public Library Membership, Digital Resource Access & Facility Audit Directory (`#6495`)

## Overview
An accessible, mobile-friendly civic-information directory helping citizens:
- Identify the correct managing authority and jurisdiction for public libraries across Central, State, District, and Aided/Heritage models.
- Understand plain-language membership steps, required/conditional documents, fees, caution deposits, and renewal rules (showing explicit unverified states whenever data is not published).
- Access official OPAC/digital catalogue links, opening notices, accessible facility audit details, and published public resource availability (without fabricating live seat counts).
- Prepare privacy-safe, locally redacted feedback slips for inaccessible or non-functional library services.

## Route & Architecture (Zero Merge-Conflict Design)
Auto-discovered under `/learn/district-public-library-directory` via `src/learn/routes/district-public-library-directory.js`, avoiding edits to `src/App.jsx` or any shared registry.

| File | Responsibility |
| --- | --- |
| `src/learn/routes/district-public-library-directory.js` | Route registration loaded automatically by `LearnRoutes.jsx`. |
| `src/features/districtPublicLibraryDirectory/catalog.js` | State/district/department variations, official national/state references, per-library audit overlays, feedback categories, and clearly labelled privacy-safe illustrative samples (`stale` and `unavailable`). |
| `src/features/districtPublicLibraryDirectory/privacy.js` | Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`; adds redaction for library card IDs, OTPs/PINs, financial IDs, reading/borrowing-history warnings, and URL sanitization/query stripping. |
| `src/features/districtPublicLibraryDirectory/directoryEngine.js` | Merges `VERIFIED_LIBRARY_FACILITIES` (`src/data/libraryFacilities.js`) with district/department overlays, evaluates source freshness (`fresh`/`aging`/`stale`/`overdue`/`unavailable`), enforces non-fabrication rules (no live seats), filters records, validates feedback drafts, detects duplicates, and formats plain-text feedback slips. |
| `src/features/districtPublicLibraryDirectory/storage.js` | Consent-gated `localStorage` persistence (`chs_district_library_dir_v1`) with in-memory fallback, corrupt-JSON recovery, pre-save redaction, and full wipe support. |
| `src/features/districtPublicLibraryDirectory/DistrictPublicLibraryDirectory.jsx` | Accessible, responsive UI with 4 keyboard-navigable tabs, `StandardPageHeader`, `LoadingState`/`EmptyState`/`ErrorState`, validation alert summary, redaction notices, and printable/copyable feedback slips. |
| `src/features/districtPublicLibraryDirectory/workspace.css` | Mobile-first responsive styles, dark/light theme compatibility, `:focus-visible`, `>= 44px` touch targets, `prefers-reduced-motion`, and `@media print`. |

## Honest Boundaries & Privacy Guarantees
- **Does NOT submit or verify:** The directory explicitly states that it does **not** submit membership applications, verify eligibility, reserve reading-hall seats, or send feedback to any government server.
- **No fabricated live metrics:** Fields such as `liveSeats`, `availableSeats`, `currentOccupancy`, `waitingQueueCount`, and `booksOnShelfLive` are forbidden and tested against.
- **Privacy-first feedback:** Users are warned not to enter Aadhaar, PAN, phone numbers, emails, library card numbers, or reading/borrowing history. Detected identifiers are redacted automatically, reading/borrowing-history entries are blocked on validation, and URL query strings are stripped from shared slips.
- **Consent-gated local storage:** Drafts persist only when the user explicitly opts in, and withdrawing consent deletes all saved drafts immediately.

## Official Sources & Sample Data
Verified official library records are imported directly from `src/data/libraryFacilities.js` and paired with national/state references (`rrrlf.nic.in`, `ndl.iitkgp.ac.in`, `sugamyapustakalaya.in`, `pgportal.gov.in`, `dpl.gov.in`, `dpl.karnataka.gov.in`, `statelibrary.kerala.gov.in`).

Freshness thresholds (evaluated against `referenceDate`):
- `fresh`: 0–90 days
- `aging`: 91–180 days
- `stale`: 181–365 days (warning banner displayed)
- `overdue`: >365 days (audit overdue warning displayed)
- `unavailable`: missing/unreachable source URL or missing verification date

Two clearly marked `illustrative_sample` records exercise stale district-authority audits and unavailable source URLs without containing any real personal data.

## Verification Commands
```bash
npx vitest run src/features/districtPublicLibraryDirectory src/learn/LearnRoutes.test.jsx
npx eslint src/features/districtPublicLibraryDirectory src/learn/routes/district-public-library-directory.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/districtPublicLibraryDirectory src/learn/routes/district-public-library-directory.js
npm run build
```
