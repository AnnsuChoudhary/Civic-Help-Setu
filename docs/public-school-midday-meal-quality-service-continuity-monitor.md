# Public School Mid-Day Meal Quality and Service Continuity Monitor (#6936)

## Scope & Non-Government Disclaimer

Route: `/learn/public-school-midday-meal-quality-service-continuity-monitor`

This feature is an **information and navigation aid only**. Civic Help Setu does **not**:
- deliver, cook, approve, inspect, or resolve mid-day meal services,
- connect live to PM POSHAN AMS, PFMS cooking-cost transfers, foodgrain stock registers, or state education portals,
- submit complaints on behalf of residents or track live portal status,
- provide a legal determination (such as Food Security Allowance eligibility),
- act as an emergency dispatch system (acute safety or medical risks direct to `112` / `108` / `1098`), or
- guarantee any administrative outcome.

## Relationship to Existing Mid-Day Meal Routes

- `/learn/public-school-midday-meal-quality-grievance-workflow` (#7330) focuses on individual meal-quality grievance pathways.
- `/learn/school-midday-meal-tracker` focuses on published menu and inspection summaries.
- `/learn/school-meal-oversight` focuses on menu comparisons and local photo metadata stripping.
- `/learn/5231-public-government-school-meal-quality-inspection` focuses on auditable inspection registers.
- `/learn/public-school-midday-meal-quality-service-continuity-monitor` (#6936) focuses on **service continuity and quality monitoring across all four authority tiers** (foodgrain/cooking-cost/fuel interruptions, cook-cum-helper disruptions, centralized kitchen vs. school-based kitchen responsibility splits, 3+ missed-day Food Security Allowance (FSA) triggers, school eligibility boundaries, source freshness auditing, and privacy-safe continuity logging).

## Architecture & Data Flow

```text
src/learn/routes/public-school-midday-meal-quality-service-continuity-monitor.js
  -> src/features/middayMealContinuityMonitor/MiddayMealContinuityMonitor.jsx
       ├── catalog.js       (verified static sources, state/local-body matrix, kitchen models, checklists, stages)
       ├── schema.js        (constants, safe HTTPS URL check, freshness evaluation, strict validators)
       ├── privacy.js       (PII, student/staff name & roll-no redaction, GPS rounding, safe CSV/JSON exports)
       ├── engine.js        (pure 4-tier authority resolver, data notices, drafts, summary stats)
       ├── storage.js       (consent-gated localStorage `chs_midday_meal_continuity_monitor_v1` + memory fallback)
       ├── translations.js  (bilingual EN / HI copy)
       ├── workspace.css    (scoped `.mmc-*` responsive & print styles)
       └── MonitorPanels.jsx (accessible 5-tab workflow UI)
```

All processing runs **client-side only**. No observations, checklists, drafts, or correction reports are transmitted to any server.

## Jurisdiction Coverage & Rule Versioning

Every authority card and source card displays:
1. Authority name (local body, district/block, state/UT, central)
2. Official `https://` source URL (validated credential-free)
3. Last-verified ISO date & computed freshness badge
4. Geography scope
5. Rule version (`2026.4-pm-poshan` / source-specific version)

Supported jurisdiction overlays:
- **School eligibility**: Government, government-aided, Special Training Centres, and private unaided schools (flagged as outside routine PM POSHAN; routed to FSSAI Eat Right School / FoSCoS for hygiene concerns).
- **Kitchen delivery models**: School-based kitchen-cum-store vs. centralized NGO/SHG cluster kitchen (splits responsibility between contracted kitchen/FoSCoS and receiving school tasting/logging).
- **Local body types**: Rural (`gram_panchayat`), Urban (`urban_local_body`), and Tribal / Fifth & Sixth Schedule (`tribal_autonomous` with ITDP/ADC/PESA Gram Sabha overlay).
- **Fallback (`GENERIC`)**: Directs unlisted States/UTs to `https://www.india.gov.in/official-website-states-and-union-territories` with an explicit `incomplete` notice.

## Transparent Data-Quality States

| Status | Meaning |
| --- | --- |
| `verified` | Static reference verified within 180 days (live local meal status still requires confirmation). |
| `outdated` | Snapshot older than 180 days (automatically promoted by `enrichSourceWithFreshness`). |
| `conflicting` | Jurisdiction splits or state-vs-central variations exist (e.g., FSA threshold rules, DoE vs. MCD, TN supplemental menu, centralized kitchen split). |
| `incomplete` | Dedicated state/block portal links, officer contacts, or local SLAs are only partially indexed. |
| `unavailable` | Live PM POSHAN AMS, stock balance, or PFMS feed is not connected inside this tool. |

## Privacy & Data Minimization

- Only institutional school-level codes (e.g., public school code, ward, block) are requested.
- Saving an observation requires explicit confirmation that entries exclude children’s faces, student names, roll numbers, Aadhaar numbers, and private home addresses.
- `privacy.js` automatically redacts Aadhaar numbers, mobile numbers, emails, PAN, IFSC, ration card IDs, bank account numbers, student/child/cook/staff name cues, roll/admission numbers, DOBs, and rounds precise GPS coordinates to 2 decimal places (`~1km approx`).
- CSV export neutralizes spreadsheet formula injection prefixes (`=`, `+`, `-`, `@`).
- Storage defaults to **session memory only**; `localStorage` persistence requires explicit user opt-in and can be deleted at any time.

## Source Maintenance & Correction Reporting

1. Review `OFFICIAL_SOURCES` in `src/features/middayMealContinuityMonitor/catalog.js` at least every 180 days against `DEFAULT_REFERENCE_DATE`.
2. Update `lastVerified`, `ruleVersion`, `dataQuality`, and `conflictNote` together after checking the official `.gov.in` / `.nic.in` source URL.
3. Never add unverified or non-HTTPS URLs; `validateSourceRecord()` in `engine.test.js` enforces schema and URL safety.
4. Residents or contributors who notice broken links, outdated circulars, or conflicting authority rules can prepare a sanitized **Correction Draft** in Tab 4 (`Sources & Corrections`). Drafts remain local only and never auto-modify catalog data.

## Verification

```bash
npx vitest run src/features/middayMealContinuityMonitor src/learn/LearnRoutes.test.jsx
npx eslint src/features/middayMealContinuityMonitor src/learn/routes/public-school-midday-meal-quality-service-continuity-monitor.js
npm run lint:security
npm run build
```
