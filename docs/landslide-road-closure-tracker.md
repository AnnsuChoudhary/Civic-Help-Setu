# Public Landslide-Prone Road Closure Notice & District Restoration Tracker (`#6488`)

## Route & Architecture
- **Auto-discovered route:** `/learn/landslide-road-closure-tracker`
  - Route definition: [`src/learn/routes/landslide-road-closure-tracker.js`](../src/learn/routes/landslide-road-closure-tracker.js) (auto-loaded by `src/learn/LearnRoutes.jsx`, avoiding edits to `src/App.jsx` or shared navigation files).
- **Feature directory:** [`src/features/landslideRoadClosure/`](../src/features/landslideRoadClosure/)
  - `catalog.js` — Verified official government portal references (`official_reference`), state/district/department authority directory, plain-language glossary, and privacy-safe illustrative demo closure notices (`illustrative_demo`, `liveFeedStatus: 'not_connected'`).
  - `privacy.js` — Data-minimization and sensitive-data redaction reusing `src/utils/dataMinimization.js` and `src/utils/safeContent.js` (OTPs, credentials, bank accounts, IFSC, UPI, cards, Aadhaar, PAN, phones, emails, driving licences, vehicle plates, precise coordinates).
  - `schema.js` — Strict validators for ISO dates/timestamps, http(s) URLs, notice provenance, preserved version histories, live-feed prohibition, and local citizen reference entries.
  - `engine.js` — Pure freshness/staleness logic (`<=24h` fresh, `24–72h` aging, `>72h` stale), safe alternate route blocking guard, multi-dimensional filtering, authority resolution, immutable append-only history updater (reviewer role guard), and redacted printable summary builder.
  - `storage.js` — Offline-first `localStorage` persistence for checklists and citizen local notes with pre-save redaction and in-memory fallback.
  - `NoticeTimeline.jsx` — Accessible preserved version history and restoration milestone timeline (IST timestamps, authority, official links).
  - `AuthorityChecklist.jsx` — State/district/department authority finder, required steps, checkable document list, and privacy-safe local reference tracker.
  - `LandslideRoadClosureTracker.jsx` — Main accessible workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first responsive CSS with non-color-only badges, `:focus-visible`, `prefers-reduced-motion`, and `@media print`.

## Verified Official Government Sources (`dataKind: 'official_reference'`)
| Portal | Authority | Jurisdiction | Source URL | Last Verified |
| --- | --- | --- | --- | --- |
| NDMA SACHET | NDMA | National | `https://sachet.ndma.gov.in` | 2026-12-27 |
| GSI Bhusanket | Geological Survey of India | National | `https://bhusanket.gsi.gov.in` | 2026-12-27 |
| MoRTH | Ministry of Road Transport & Highways | National | `https://morth.gov.in` | 2026-12-27 |
| NHAI | National Highways Authority of India | National | `https://www.nhai.gov.in` | 2026-12-27 |
| BRO | Border Roads Organisation | National | `https://bro.gov.in` | 2026-12-27 |
| IMD | India Meteorological Department | National | `https://mausam.imd.gov.in` | 2026-12-27 |
| CPGRAMS | DARPG | National | `https://pgportal.gov.in` | 2026-12-27 |
| UK PWD / MIS | Uttarakhand PWD | State (Uttarakhand) | `https://pwd.uk.gov.in` / `https://mispwd.uk.gov.in` | 2026-12-27 |
| USDMA | Uttarakhand SDMA | State (Uttarakhand) | `https://usdma.uk.gov.in` | 2026-12-27 |
| Chamoli District | DDMA Chamoli | District (Uttarakhand) | `https://chamoli.nic.in` | 2026-12-27 |
| HPPWD / HPSDMA | Himachal Pradesh PWD & SDMA | State (Himachal Pradesh) | `https://hppwd.hp.gov.in` / `https://hpsdma.nic.in` | 2026-12-27 |
| Mandi District | DM / DDMA Mandi | District (Himachal Pradesh) | `https://hpmandi.nic.in` | 2026-12-27 |
| KSDMA / Kerala PWD | Kerala SDMA & PWD | State (Kerala) | `https://sdma.kerala.gov.in` / `https://www.pwd.kerala.gov.in` | 2026-12-27 |
| Wayanad District | District Collector / DDMA Wayanad | District (Kerala) | `https://wayanad.gov.in` | 2026-12-27 |
| Mangan District | DAC / DDMA Mangan | District (Sikkim) | `https://mangan.nic.in` | 2026-12-27 |

## Freshness, Routing Safety & Privacy Policy
- **Stale closure data protection:** Notices older than **72 hours**, marked `unavailable`, `conflicting`, or `superseded`, or carrying an alternate route advisory older than 72 hours automatically **block** alternate route recommendations and display a plain-language warning.
- **No fabricated live feed:** All sample notices carry `dataKind: 'illustrative_demo'` and `liveFeedStatus: 'not_connected'`. The app never claims to submit applications, file official grievances, or verify eligibility.
- **Preserved notice history:** Every update appends a new version (`v1 -> v2 -> ...`) with issuing authority, IST timestamp, and source URL. Citizens cannot overwrite official entries; only reviewer mode can append updates.
- **Privacy minimization:** User-entered local reference notes are sanitized and automatically redacted of sensitive identifiers before browser storage or printable export.

## Verification Commands
```bash
npx vitest run src/features/landslideRoadClosure src/learn/LearnRoutes.test.jsx
npx eslint src/features/landslideRoadClosure src/learn/routes/landslide-road-closure-tracker.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/landslideRoadClosure src/learn/routes/landslide-road-closure-tracker.js
```
