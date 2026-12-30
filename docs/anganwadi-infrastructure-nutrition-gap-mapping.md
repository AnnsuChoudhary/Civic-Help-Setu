# Anganwadi Infrastructure and Nutrition Service Gap Mapping (#6937)

## Scope & Non-Government Disclaimer

Route: `/learn/anganwadi-infrastructure-nutrition-gap-mapping`

This feature is an **information and navigation aid only**. Civic Help Setu does **not**:
- deliver, approve, inspect, or resolve Anganwadi services,
- connect live to Poshan Tracker, stock registers, or state ICDS servers,
- provide a legal determination,
- act as an emergency dispatch system (acute safety/medical cases direct to `112` / `108` / `1098`), or
- guarantee any administrative outcome.

## Relationship to Existing Anganwadi Routes

- `#7331` (`/learn/anganwadi-service-access-nutrition-grievance-guide`) covers individual household service access, nutrition entitlements, missed THR/HCM allowances, and Poshan Tracker record corrections.
- `#6937` (`/learn/anganwadi-infrastructure-nutrition-gap-mapping`) covers **centre-level infrastructure and nutrition service gap mapping** (buildings, drinking water, toilets, kitchen/power/cooling, ramps/safety, equipment, staffing/hours, convergence across GP/ULB/ADC, and transparent data-quality auditing).

## Architecture & Data Flow

```text
src/learn/routes/anganwadi-infrastructure-nutrition-gap-mapping.js
  -> src/features/anganwadiGapMapping/AnganwadiGapMapping.jsx
       ├── catalog.js       (verified static sources, state/local-body matrix, checklists, stages)
       ├── schema.js        (constants, URL safety, freshness evaluation, strict validators)
       ├── privacy.js       (PII & child-data redaction, GPS rounding, safe CSV/JSON exports)
       ├── engine.js        (pure 4-tier authority resolver, notices, drafts, summary stats)
       ├── storage.js       (consent-gated localStorage `chs_anganwadi_gap_mapping_v1` + memory fallback)
       ├── translations.js  (bilingual EN / HI copy)
       ├── workspace.css    (scoped `.agm-*` responsive & print styles)
       └── MappingPanels.jsx (accessible 5-tab workflow UI)
```

All processing runs **client-side only**. Nothing entered in the notebook, draft builder, or correction report form is transmitted to any backend server.

## Jurisdiction Coverage & Rule Versioning

Each authority card displays:
1. Authority name (central, state/UT, district/block, local body)
2. Official `https://` source URL
3. Last-verified ISO date & computed freshness label
4. Geography scope
5. Rule version (`2026.4-saksham-poshan2` / source-specific version)

Local-body and context overlays distinguish:
- **Rural (`gram_panchayat`)**: DWSM/PHED (water), SBM-G/GP (sanitation), GP/Rural Engineering/MGNREGS convergence (building), Gram Sabha/VHSNC/ALMC.
- **Urban (`urban_local_body`)**: ULB Water Supply/Jal Board, SBM-U, Municipal Engineering / rented-space owner check, Ward Committee/MAS/Urban ALMC.
- **Tribal / Fifth & Sixth Schedule (`tribal_autonomous`)**: ITDP/ADC, PESA Gram Sabha or Village Council, special governance overlay notice.
- **Fallback (`GENERIC`)**: Directs unlisted States/UTs to `https://www.india.gov.in/official-website-states-and-union-territories` with an explicit `incomplete` notice.

## Transparent Data-Quality States

| Status | Meaning |
| --- | --- |
| `verified` | Static reference verified within 180 days (live local status still requires confirmation). |
| `outdated` | Snapshot older than 180 days (automatically promoted by `enrichSourceWithFreshness`). |
| `conflicting` | Multiple departments/sources may assign ownership differently (verify asset owner in writing). |
| `incomplete` | State/local rules, SLAs, or urban bylaws are only partially indexed. |
| `unavailable` | Live centre feed (stock, opening status, tracker data) is not available inside this tool. |

## Privacy & Data Minimization

- Only centre-level administrative labels (e.g., public AWC code, ward, GP) are requested.
- Explicit checkbox confirmation is required before saving notebook entries.
- `privacy.js` automatically redacts Aadhaar numbers, mobile numbers, emails, PAN, IFSC, ration card IDs, bank account numbers, DOBs, beneficiary/minor name cues, and rounds precise GPS coordinates to 2 decimal places (`~1km approx`).
- CSV export neutralizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`).
- Storage defaults to **session memory only**; `localStorage` persistence requires explicit user opt-in and can be wiped at any time.

## Source Maintenance & Correction Reporting

1. Review `OFFICIAL_SOURCES` in `src/features/anganwadiGapMapping/catalog.js` at least every 180 days against `DEFAULT_REFERENCE_DATE`.
2. Update `lastVerified`, `ruleVersion`, `dataQuality`, and `conflictNote` together after checking the official `.gov.in` / `.nic.in` source URL.
3. Users who spot outdated, broken, or conflicting data can generate a sanitized **Correction Draft** in Tab 4 (`Sources & Corrections`). Drafts are local only and can be pasted into the repository issue tracker after review; they never auto-mutate catalog data.
4. Keep every URL credential-free `https://` so `validateSourceRecord()` passes in `engine.test.js`.

## Verification

```bash
npx vitest run src/features/anganwadiGapMapping src/learn/LearnRoutes.test.jsx
npx eslint src/features/anganwadiGapMapping src/learn/routes/anganwadi-infrastructure-nutrition-gap-mapping.js
npm run lint:security
npm run build
```
