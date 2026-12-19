# Public-building energy-audit disclosure and retrofit-commitment progress register (#3199)

Route: `/learn/workspaces/public-building-energy-audit-register`. Definition: `src/data/recordWorkspaces/public-building-energy-audit-register.js`. Tests: `src/data/recordWorkspaceTests/public-building-energy-audit-register.test.jsx`.

## Purpose and scope
Existing utility bill tools check single billing disputes, not public-building energy commitments. This register creates an asset-level disclosure workspace for government buildings using published energy audits, tender/work-order records, and annual energy-performance disclosures.

## Records
- **Public building asset** (`building`): unique `buildingKey`, official building name, building type, owning department/agency, city/district, official asset/consumer code, built-up floor area (`m²`), portal URL, online check date, and a private note excluded from exports.
- **Energy audit and baseline** (`audit`): linked by `buildingKey`, audit reference, audit date, auditor/agency and accreditation, baseline version label, baseline status (`established`, `revised`, `missing`, `unverified`), baseline period, energy figure and unit, measurement methodology, boundary/methodology notes, stated recommendations summary, proposed savings estimate and cost, and source URL/citation.
- **Proposed audit recommendation** (`recommendation`): linked by `buildingKey` and `auditRef`, `recCode`, measure category, description, audit-estimated cost, estimated annual savings with unit, simple payback, and audit page reference. Kept strictly separate from approved retrofits.
- **Approved retrofit action** (`retrofit`): linked by `buildingKey` and optional `linkedRecCode`, sanction/tender/work-order reference, scope title, implementation status (`sanctioned`, `tendered`, `awarded`, `in_progress`, `commissioned`, `dropped`, `unverified`), sanction/tender/target/actual completion dates, approved budget, awarded/reported spend, funding source, and tender/work-order source URL.
- **Energy-performance disclosure** (`disclosure`): linked by `buildingKey`, reporting year/cycle, linked baseline version, meter period dates, explicit day count, period completeness (`complete`, `partial`, `estimated`, `missing`), reported energy figure with unit, measurement methodology, methodology/normalization notes, and source URL/citation.

## What it works out
- **Unit normalization**: converts `kWh`, `MWh`, `GWh`, and `GJ` via exact Watt-hours (`1 GJ = 277.778 kWh`), and converts `kWh/m²/yr` (EPI) to total `kWh` only when building floor area (`m²`) is entered.
- **Duplicate assets and orphans**: flags duplicate `buildingKey` entries, same building name and district split across multiple keys, duplicate asset codes across keys, and unlinked child records.
- **Baseline changes**: orders audit/baseline versions chronologically, calculates baseline deltas across versions, and flags disclosures citing a superseded baseline or undated multiple baselines.
- **Proposed vs. approved separation**: reconciles proposed recommendations against approved retrofit actions, tracks sanctioned budget vs. awarded/reported spend, and flags unapproved proposals, missing recommendation links, spend overruns, and overdue actions.
- **Strict savings guard**: displays reported energy figures with units, period, and methodology notes, and refuses to calculate savings whenever baseline energy, measurement methodology, floor area (for EPI), or a complete annual meter period (360+ days, non-partial, non-estimated) is missing.
- **Source provenance & annual summary export**: flags non-official provenance (`verbal`, `siteNote`), missing source references, and stale online checks (>180 days), and exports an annual public progress summary with source links in both structured output and the printable/downloadable packet.

## Sources (checked 2026-12-19)
- Bureau of Energy Efficiency (`https://beeindia.gov.in/`): ECBC, Star Rating for buildings, and Accredited Energy Auditors.
- Ministry of Power (`https://powermin.gov.in/`): Energy Conservation Act policy and public-building programmes.
- Central Public Works Department (`https://cpwd.gov.in/`): public building engineering standards and retrofit circulars.
- Central Public Procurement Portal (`https://eprocure.gov.in/`): published government tender and award records.
- India Code (`https://indiacode.gov.in/`): Energy Conservation Act, 2001 and Right to Information Act, 2005.
- CPGRAMS (`https://pgportal.gov.in/`): public grievance escalation for central departments.

## Limits
The register relies on user-entered figures from published disclosures and does not perform weather-normalized IPMVP regression, verify utility meters on-site, or replace a certified energy auditor's M&V report.
