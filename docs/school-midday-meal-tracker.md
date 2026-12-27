# Government School Midday Meal Menu, Inspection & Food Safety Complaint Tracker (`#6490`)

## Route & Architecture
- **Auto-discovered route:** `/learn/school-midday-meal-tracker`
  - Registry file: [`src/learn/routes/school-midday-meal-tracker.js`](../src/learn/routes/school-midday-meal-tracker.js) (loaded automatically by `src/learn/LearnRoutes.jsx`, avoiding edits to shared files such as `src/App.jsx`, `Navbar.jsx`, `Services.jsx`, `RouteMetadata.jsx`, or `firebase/firestore.rules`).
- **Feature directory:** [`src/features/schoolMiddayMealTracker/`](../src/features/schoolMiddayMealTracker/)
  - `catalog.js` — Verified official government source references (`official_reference`), state/district/department governance variations (with explicit fallback for unlisted states/UTs), privacy-safe sample school/block meal menus (`illustrative_demo`), strictly separated official inspection summaries vs unverified community observations, food safety advisories, official complaint channels, guided 5-step journey, and evidence checklist.
  - `translations.js` — Plain-language English (`en`) and Hindi (`hi`) copy and civic glossary.
  - `privacy.js` — Student-identity protection and automatic redaction reusing `src/utils/dataMinimization.js` and `src/utils/safeContent.js` (roll/admission/PEN numbers, child-name phrases, medical details, Aadhaar, phone, email, OTP, password/PIN, bank/IFSC/UPI, card numbers) plus masked complaint reference codes (e.g. `PGMS-2026-8472` -> `**********8472`).
  - `schema.js` — Strict validators for official sources, inspection/observation separation (community observations cannot carry official government `sourceUrl`), ISO calendar dates, and user-entered complaint drafts.
  - `engine.js` — Pure freshness/staleness evaluation against tier-specific windows (`portal_helpline`: 30d, `state_grievance_portal`: 60d, `menu_schedule_notice`/`inspection_summary`/`food_safety_advisory`: 90d, `statutory_rules`: 180d), unified filtering, official-vs-community separation, authority routing (with unlisted-state fallback, private-unaided warning, and emergency `112`/`108` priority warning), menu comparison without alleging violations, duplicate draft check, and printable redacted summary builder.
  - `storage.js` — Offline-first `localStorage` draft persistence (`chs_school_midday_meal_tracker_v1`) with pre-save redaction, masked-only reference storage, and safe in-memory fallback.
  - `ComplaintPlanner.jsx` — Interactive 5-step complaint preparation guide, authority router, required-vs-optional evidence checklist, privacy-safe draft & masked reference tracker, duplicate check, and copyable/printable redacted summary.
  - `SchoolMiddayMealTracker.jsx` — Main responsive, accessible workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first styling supporting dark/light themes, `:focus-visible`, `prefers-reduced-motion`, and `@media print`.

## Verified Official Sources (`dataKind: 'official_reference'`)
Every URL below matches an authoritative government entry already verified in Civic Help Setu (`src/data/schoolMealCatalog.js`). Exact publication dates are shown when confirmed and left `null` ("Not confirmed") when unconfirmed.

| Reference | Issuing Authority | Jurisdiction | URL | Last Verified |
| --- | --- | --- | --- | --- |
| PM POSHAN Scheme Guidelines | DoSE&L, Ministry of Education | All India | `https://pmposhan.education.gov.in/Files/Guidelines/2023/Guidelines%20on%20PM%20POSHAN%20SCHEME.pdf#page=116` | 2026-12-25 |
| PM POSHAN Parents/SMC Tasting Circular | Ministry of Education | All India | `https://pmposhan.education.gov.in/Files/OrderCirculars/2015/Presence_of_parentsTesting_MDM.pdf` | 2026-12-25 (`partial`) |
| RTE Act Section 21 SMC Framework | DoSE&L, Ministry of Education | All India | `https://dsel.education.gov.in/` | 2026-12-25 |
| FSSAI Eat Right School Regulations | FSSAI, MoHFW | All India | `https://eatrightindia.gov.in/eatrightschool` | 2026-12-25 |
| FSSAI Food Safety Connect / FoSCoS | FSSAI (`1800-11-2100`) | All India | `https://foscos.fssai.gov.in/` | 2026-12-25 |
| CPGRAMS Public Grievance Portal | DARPG, Govt. of India | All India | `https://pgportal.gov.in/` | 2026-12-25 |
| Central RTI Online (Central Ministries) | DoPT, Govt. of India | All India (Central only) | `https://rtionline.gov.in/` | 2026-12-25 |
| NCPCR e-Baal Nidan (scope boundary) | NCPCR | All India | `https://ebaalnidan.nic.in/` | 2026-12-25 (`unsupported` routine) |
| Delhi DoE / PGMS | GNCTD | NCT of Delhi | `https://www.edudel.nic.in/` · `https://pgms.delhi.gov.in/` | 2026-12-25 |
| Himachal Pradesh PM POSHAN / Helpline | Dept. of School Education, HP (`1100`) | Himachal Pradesh | `https://mdmhp.nic.in/Grievance/Register` (`partial`) · `https://dit.hp.gov.in/cm-helpline/` | 2026-12-25 |
| Maharashtra Education / Aaple Sarkar | Govt. of Maharashtra | Maharashtra | `https://education.maharashtra.gov.in/` · `https://aaplesarkar.mahaonline.gov.in/` | 2026-12-25 |
| Tamil Nadu School Ed / CM Special Cell | Govt. of Tamil Nadu | Tamil Nadu | `https://tnschools.gov.in/` (`partial`) · `https://cmcell.tn.gov.in/` | 2026-12-25 |
| Uttar Pradesh Basic Ed / Jansunwai | Govt. of Uttar Pradesh | Uttar Pradesh | `https://basiceducation.up.gov.in/` · `https://jansunwai.up.nic.in/` | 2026-12-25 |
| West Bengal State Portal | Govt. of West Bengal | West Bengal | `https://wb.gov.in/` (`partial`) | 2026-12-25 |

## Privacy & Non-Submission Boundaries
- **No government integration:** Civic Help Setu does not submit complaints, verify scheme eligibility, or retrieve live inspection scores.
- **Student identity protection:** Zero fields request student names, roll/admission numbers, parent phone numbers, Aadhaar, or medical records. Free-text drafts automatically redact sensitive patterns before local storage or summary generation.
- **Masked references:** User-entered complaint reference codes are masked (`**********8472`) in preview, saved local logs, and printed summaries; raw unmasked codes are never written to `localStorage`.
- **Sample data transparency:** All school/block menu entries, inspection summaries, and community observations are fictional `illustrative_demo` records exercising `verified`, `stale`, `incomplete`, `conflicting`, `unavailable`, and `superseded` (`v1` → `v2`) states.

## Relationship to Existing Modules
- Preserves `#4289` (`/school-midday-meal-oversight`), `#3172` (`/learn/workspaces/school-meal-service-record`), `#4824` (`midday-meal-menu-quality-feedback`), `#3279`, and `#3338` untouched to avoid merge conflicts and regressions.

## Verification Commands
```bash
npx vitest run src/features/schoolMiddayMealTracker src/learn/LearnRoutes.test.jsx
npx eslint src/features/schoolMiddayMealTracker src/learn/routes/school-midday-meal-tracker.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/schoolMiddayMealTracker src/learn/routes/school-midday-meal-tracker.js
```
