# State Coastal Fisher Safety Alert, Weather Advisory & Harbour Closure Hub (`#6484`)

## Route & Architecture
- **Auto-discovered route:** `/learn/coastal-fisher-safety-alert-hub`
  - Route registry file: [`src/learn/routes/coastal-fisher-safety-alert-hub.js`](../src/learn/routes/coastal-fisher-safety-alert-hub.js) (loaded automatically by `src/learn/LearnRoutes.jsx`; zero edits to shared files such as `src/App.jsx`, `Navbar.jsx`, `Services.jsx`, `RouteMetadata.jsx`, or `firebase/firestore.rules`).
- **Feature directory:** [`src/features/coastalFisherSafetyHub/`](../src/features/coastalFisherSafetyHub/)
  - `schema.js` — Domain enums, strict ISO date/timestamp validation, official `.gov.in`/`.nic.in` HTTPS allowlist, and validators for official sources, notices, emergency contacts, and tracker drafts.
  - `privacy.js` — Automatic redaction of personal, credential, vessel/permit, and exact GPS identifiers reusing `src/utils/dataMinimization.js` and `src/utils/safeContent.js`, plus masked-only reference codes (`INCOIS-2026-4821` → `************4821`).
  - `catalog.js` — Verified official portal references (`official_reference`), authorized emergency contacts (with expired-record hiding demo), coastal state/district/department variations (plus explicit fallback for unlisted states/UTs), and privacy-safe `illustrative_demo` notices exercising `active`, `expired`, `superseded`, `conflicting`, `incomplete`, `stale`, and `unavailable` states.
  - `translations.js` — Plain-language English (`en`) and Hindi (`hi`) copy and maritime civic glossary.
  - `engine.js` — Pure IST timestamp formatting, freshness/expiry evaluation, explicit supersession (`v1 → v2`), conflict detection, contact validity gating, authority routing, filtering, and plain-text printable summary builder.
  - `storage.js` — Local-only persistence (`chs_coastal_fisher_safety_hub_v1`) with pre-save redaction, masked-only references, and in-memory fallback.
  - `AuthorityPlanner.jsx` — Interactive state/district/situation authority router showing responsible departments, ordered steps, required/optional document checklist, official links, and unlisted-state / emergency banners.
  - `CoastalFisherSafetyHub.jsx` — Accessible, responsive 6-tab workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first styles supporting dark/light themes, `:focus-visible`, `prefers-reduced-motion`, and `@media print`.

## Verified Official Sources (`dataKind: 'official_reference'`)
Every URL below matches an authoritative `.gov.in` / `.nic.in` source already indexed in Civic Help Setu.

| Reference | Authority | Jurisdiction | URL | Last Verified |
| --- | --- | --- | --- | --- |
| INCOIS | MoES, Govt. of India | All coastal states & UTs | `https://incois.gov.in/` | 2026-12-11 |
| IMD Mausam | MoES, Govt. of India | All India | `https://mausam.imd.gov.in/` | 2026-12-20 |
| NDMA SACHET (CAP) | NDMA | All India | `https://sachet.ndma.gov.in/` | 2026-12-20 |
| NDMA | MHA, Govt. of India | All India | `https://ndma.gov.in/` | 2026-12-20 |
| Indian Coast Guard SAR Manual (2020) | Indian Coast Guard | Indian SAR Region | `https://indiancoastguard.gov.in/WriteReadData/bookpdf/202306220511264938362NMSARMANUAL2020.pdf` | 2026-07-30 (`partial`) |
| Dept. of Fisheries (PMMSY 2020) | MoFAH&D, Govt. of India | All India | `https://www.dof.gov.in/sites/default/files/2021-12/PMMSY-Guidelines24-June2020.pdf` | 2026-07-30 (`partial`) |
| Kerala Fisheries / Forms / Orders | Govt. of Kerala | Kerala | `https://fisheries.kerala.gov.in/index.php/en/fishermen-development-ml` · `https://fisheries.kerala.gov.in/en/department-forms` | 2026-07-30 |
| Tamil Nadu Fisheries | Govt. of Tamil Nadu | Tamil Nadu | `https://www.fisheries.tn.gov.in/` | 2026-12-11 |
| Goa Directorate of Fisheries | Govt. of Goa | Goa | `https://fisheries.goa.gov.in/contact-us/` | 2026-07-30 (`partial`) |
| Odisha Directorate of Fisheries | Govt. of Odisha | Odisha | `https://fisheries.odisha.gov.in/en/citizens-charter/` | 2026-07-30 |
| Maharashtra Dept. of Fisheries | Govt. of Maharashtra | Maharashtra | `https://fisheries.maharashtra.gov.in/` | 2026-12-11 |
| West Bengal Fisheries Dept. | Govt. of West Bengal | West Bengal | `https://wbfisheries.wb.gov.in/official/` | 2026-07-30 |
| Puducherry Fisheries Dept. | Govt. of Puducherry | Puducherry | `https://fisheries.py.gov.in/whos-who` | 2026-07-30 |

## Safety, Privacy & Non-Submission Boundaries
- **No independent warnings:** Never generates weather, cyclone, or navigation warnings and never declares waters "safe" or fishing "permitted"/"allowed".
- **No live government integration:** Does not submit applications, issue harbour clearances, or verify relief eligibility.
- **Privacy-by-default:** Free-text notes redact vessel registration IDs, harbour passes, crew names, phone numbers, Aadhaar, emails, OTPs, credentials, bank/IFSC/UPI details, and GPS coordinates before storage. Reference codes are stored masked only.
- **Expired contact hiding:** Contacts past their recorded `validUntil` date automatically hide their phone number and link back to the official directory.
- **Sample data transparency:** All alert and harbour closure cards are clearly marked `illustrative_demo` sample records.

## Relationship to Existing Modules
Preserves existing modules untouched (`fisherfolk-seasonal-support`, `fishing-ban-relief-navigator`, `fisheries-landing-centre-directory`, `issue-5161-coastal-livelihood-permit-relief-portal`, `issue-5806-coastal-fishing-compensation-navigator`) to avoid regressions and merge conflicts.

## Verification Commands
```bash
npx vitest run src/features/coastalFisherSafetyHub src/learn/LearnRoutes.test.jsx
npx eslint src/features/coastalFisherSafetyHub src/learn/routes/coastal-fisher-safety-alert-hub.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/coastalFisherSafetyHub src/learn/routes/coastal-fisher-safety-alert-hub.js
```
