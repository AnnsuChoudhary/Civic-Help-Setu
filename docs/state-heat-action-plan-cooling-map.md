# State Heat Action Plan Ward Measures & Public Cooling Centre Map (`#6487`)

## Route & Architecture
- **Auto-discovered route:** `/learn/state-heat-action-plan-cooling-map`
  - Registry file: [`src/learn/routes/state-heat-action-plan-cooling-map.js`](../src/learn/routes/state-heat-action-plan-cooling-map.js) — automatically picked up by `src/learn/LearnRoutes.jsx`. No shared files (`src/App.jsx`, `Navbar.jsx`, `Services.jsx`, `firebase/firestore.rules`, or existing heat modules) are modified.
- **Feature directory:** [`src/features/stateHeatActionMap/`](../src/features/stateHeatActionMap/)
  - `catalog.js` — Verified official government source references (`official_reference`) reused from existing repository entries, state/district/department authority guides with explicit national fallback, issue-specific plain-language steps, bilingual checklist, and privacy-safe `illustrative_demo` sample fixtures exercising `current`, `stale`, `conflict`, `cancelled`, `unavailable`, and versioned (`v1` → `v2`) states.
  - `translations.js` — Plain-language English (`en`) and Hindi (`hi`) UI copy and civic glossary.
  - `privacy.js` — Automatic redaction of personal data, secrets, OTP/PIN/IFSC/UPI/card numbers, health conditions, home address markers, and coordinates (reusing `src/utils/dataMinimization.js` and `src/utils/safeContent.js`), reference-code validation and masking (`LMC-2026-8472` → `*********8472`), and HTTPS-only official URL validation.
  - `schema.js` — Strict validator enforcing unique IDs, ISO calendar dates, oldest-first version histories, out-of-bounds schematic coordinate checks, bilingual titles/summaries, and HTTPS URL rules.
  - `engine.js` — Freshness/staleness evaluator (`cooling_centre`: 14d, `drinking_water`: 14d, `heat_advisory`: 30d, `ward_measure`: 90d), unified filtering, accessible-alternative resolver, state/UT authority routing with unlisted-state fallback, summary metrics, and printable/copyable redacted summary builder.
  - `storage.js` — Offline-first `localStorage` persistence (`chs_state_heat_action_map_notes_v1`) with in-memory fallback. Only redacted notes and masked reference codes are stored.
  - `CoolingCentreMap.jsx` — Accessible, offline-ready SVG schematic ward map with keyboard-navigable markers, quick-tap marker buttons, legend, and explicit non-real-time schematic disclaimer.
  - `StateHeatActionHub.jsx` — Responsive workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first styles supporting light/dark themes, `:focus-visible`, `prefers-reduced-motion`, and `@media print`.

## Verified Official Sources (`dataOrigin: 'official_reference'`)
Every URL below reuses an official HTTPS government entry already catalogued in Civic Help Setu. Unknown publication dates, hours, and amenity states remain `null` ("Not confirmed — verify with authority").

| Source | Issuing Authority | Jurisdiction | URL | Last Verified |
| --- | --- | --- | --- | --- |
| NDMA Heat Wave Hub | NDMA | All India | `https://ndma.gov.in/Natural-Hazards/Heat-Wave` | 2026-12-26 |
| NDMA SACHET Emergency Alerts | NDMA | All India | `https://sachet.ndma.gov.in/` | 2026-12-26 |
| NCDC / MoHFW Heat Health Advisory (PDF) | NCDC, MoHFW | All India | `https://www.ncdc.mohfw.gov.in/uploads/pdf/heat2.pdf` | 2026-12-26 |
| Ministry of Education School Heat Advisory | Ministry of Education | All India | `https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1824489&lang=2&reg=48` | 2026-12-26 |
| CPGRAMS Public Grievance Portal | DARPG, Govt. of India | All India | `https://pgportal.gov.in/` | 2026-12-25 |
| Delhi Heat Wave Action Plan (2023 & 2025 PDFs) | DDMA | NCT of Delhi | `https://ddma.delhi.gov.in/sites/default/files/ddma/generic_multiple_files/hap_delhi_21.4.25_1.pdf#page=47` | 2026-12-26 (`conflict` flagged: p. 75 vs p. 53) |
| Dhenkanal Heat Wave Management Plan 2023 (p. 20) | Dhenkanal District Administration | Odisha (Dhenkanal) | `https://dhenkanal.odisha.gov.in/sites/default/files/2023-06/2023041943.pdf#page=20` | 2026-12-26 |
| Sambalpur District Disaster Management Directory | Sambalpur DDMA | Odisha (Sambalpur) | `https://sambalpur.odisha.gov.in/en/directory/disaster-management` | 2026-12-26 (`unavailable` ward list) |
| Tawi Riverfront Net Zero Cooling Station | Jammu Municipal Corporation | J&K (Jammu) | `https://jmc.jk.gov.in/newsdetail.aspx?id=716` | 2026-12-26 |
| Lucknow DDMA / IMD Lucknow | Lucknow DDMA / IMD | Uttar Pradesh (Lucknow) | `https://lucknow.nic.in/disaster-management/` · `https://mausam.imd.gov.in/lucknow/` | 2026-12-26 |
| Ahmedabad Municipal Corporation Portal | AMC / GSDMA | Gujarat (Ahmedabad) | `https://ahmedabadcity.gov.in/` | 2026-12-26 |
| Nagpur Municipal Corporation & Mahakamgar | NMC / Maharashtra Labour Dept | Maharashtra (Nagpur) | `https://www.nmcnagpur.gov.in/` · `https://mahakamgar.maharashtra.gov.in/` | 2026-12-26 |

## Privacy, Non-Real-Time & Non-Submission Boundaries
- **No live availability claims:** The schematic map uses offline zone positions and never polls live occupancy, queue lengths, or GPS telemetry.
- **No official submission:** This hub does not submit municipal complaints, applications, or eligibility checks.
- **Sample data labeling:** Fictional `illustrative_demo` entries are visibly labeled `"Sample demo (not live data)"` and set `sourceUrl: null` so they cannot be mistaken for live government feeds.
- **Local redacted notes:** User-entered notes redact phone numbers, Aadhaar, email, OTP/PIN, UPI/IFSC, card numbers, health details, home-address markers, and GPS coordinates before writing to `localStorage`, and mask reference IDs (`*********8472`).

## Editorial Review Intervals
- Cooling centres & drinking water points: **14 days**
- Heat advisories: **30 days**
- Ward / seasonal heat action plans: **90 days**

## Relationship to Existing Modules
- Preserves `#6241` (`/learn/ward-heat`), `#3793` (`HeatwaveActionDashboardPage`), and `#983` (`UpHeatwaveReliefMap`) untouched to avoid merge conflicts and regressions.

## Verification Commands
```bash
npx vitest run src/features/stateHeatActionMap src/learn/LearnRoutes.test.jsx
npx eslint src/features/stateHeatActionMap src/learn/routes/state-heat-action-plan-cooling-map.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/stateHeatActionMap src/learn/routes/state-heat-action-plan-cooling-map.js
```
