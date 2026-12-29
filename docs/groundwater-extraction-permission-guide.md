# Groundwater Extraction Permission and Borewell Compliance Guide (#7282)

## Overview
An independent, state-sensitive, WCAG-accessible civic-information workflow mounted via auto-discovered Learn route `/learn/groundwater-extraction-permission-guide`. It helps citizens:
1. Identify the likely groundwater authority (Central CGWA vs independent State Ground Water Authorities vs dual/overlapping jurisdictions) and see cautious exemption caveats.
2. Check registration, renewal (including a live renewal-window checker strictly scoping CGWA Clause 11.0(i)'s 90-day window to CGWA-regulated jurisdictions), reporting obligations, and source-linked fee/deadline rules.
3. Follow privacy-safe reporting procedures for suspected illegal groundwater extraction, prepare auto-redacted draft summaries (never submitted anywhere), and manage local follow-up logs with JSON/CSV/TXT export.
4. Inspect official source publication/validity/last-verified dates with explicit handling of `verified`, `aging`, `stale`, `expired`, `conflicting`, `missing`, and `unavailable` states.
5. Generate privacy-safe source-correction drafts for maintainers and cross-link to companion guides.

## Non-Duplication & Zero-Conflict Layout
Companion groundwater modules already present in the repository:
- `/learn/groundwater-borewell-permission-navigator` (`#3141`) — custom rule-record entry & conflict detector.
- `/groundwater-compliance` / `/borewell-compliance` (`#3839`) — five-example district assessment-unit explainer and moderation workspace.
- `/learn/rainwater-harvesting-compliance-guide`, `/learn/wetland-waterbody-encroachment-reporting` (`#7318`), and `/learn/drinking-water-quality-navigator`.

This PR adds **15 standalone files** under:
- `src/learn/routes/groundwater-extraction-permission-guide.js`
- `src/features/groundwaterExtractionPermissionGuide/`
- `docs/groundwater-extraction-permission-guide.md`

No existing shared file (`src/App.jsx`, `Navbar.jsx`, `package.json`, etc.) is modified.

## Assumptions & Explicit Limitations
- **No government affiliation or live integration**: Civic Help Setu cannot file NOC applications, submit complaints, inspect live Bhu-Neer / IN-GRES / State dockets, verify borewell legality, or guarantee outcomes.
- **No invented values**:
  - Central CGWA figures (e.g., Clause 11.0(i) 90-day renewal lead time, ₹5,000 BharatKosh renewal processing fee, typical 3-year/5-year validity) are scoped **strictly** to CGWA-regulated States/UTs and linked to official sources.
  - Independent State Authority fees, renewal windows, complaint inspection SLAs, and NGT filing fees/limitation periods are explicitly flagged `missing` rather than estimated.
  - Telangana's WALTA direct HTTPS filing URL is intentionally omitted (`missing`) until directly verified from an official Gazette/portal notice.
- **Freshness thresholds** (relative to editable reference date, default `2026-12-29`):
  - `<= 90 days`: `verified`
  - `91–180 days`: `aging` (demonstrated by Tamil Nadu SGSWRDC, `2026-08-15`)
  - `181–365 days`: `stale` (demonstrated by Maharashtra GSDA, `2026-04-12`)
  - `> 365 days` or past `validTo`: `expired` (demonstrated by superseded pre-2020 CGWA notice, `validTo: 2020-09-23`)
  - Explicit conflict or future `lastVerifiedDate`: `conflicting` (demonstrated by CGWA S.O. 1509(E) interacting with base S.O. 3289(E))
  - Missing or non-allowlisted URL / missing date: `missing` (demonstrated by Telangana WALTA portal record)
  - No live external feed: `unavailable` (demonstrated by live Bhu-Neer / IN-GRES integration boundary)
- **Privacy minimization**: All notes remain strictly client-side in `localStorage` (`chs.groundwater_extraction_permission_guide.v1`) with automatic redaction (Aadhaar-like, PAN, phone, email, UPI, vehicle plates, bank/IFSC, plot/house numbers, NOC/RTI IDs, 4+ decimal GPS, OTP/secrets, labeled private party names), 3-decimal coordinate cap, and CWE-1236 CSV formula neutralization.

## Data-Update Process
Review every **90 days** (or whenever CGWA / a State Authority issues a Gazette notification):
1. Open the official HTTPS `.gov.in` / `.nic.in` / verified Authority portal link.
2. Confirm notification number, publication date, `validTo` (if superseded), fee schedule, and exemption interaction.
3. Update `OFFICIAL_SOURCES`, `STATE_PROFILES`, `RULE_FEE_DEADLINES`, and `GUIDE_META` in `src/features/groundwaterExtractionPermissionGuide/catalog.js` (and `ALLOWED_OFFICIAL_HOSTS` in `privacy.js` only after verifying the official domain).
4. Never delete caveats or invent values — mark records `stale`, `expired`, `conflicting`, `missing`, or `unavailable` as needed.
5. Re-run the verification commands below before merging.

## Verification Commands
```bash
npx vitest run src/features/groundwaterExtractionPermissionGuide src/learn/LearnRoutes.test.jsx
npx eslint src/features/groundwaterExtractionPermissionGuide src/learn/routes/groundwater-extraction-permission-guide.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/groundwaterExtractionPermissionGuide src/learn/routes/groundwater-extraction-permission-guide.js
npm run build
```
