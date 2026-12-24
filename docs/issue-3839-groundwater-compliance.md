# Groundwater Extraction Permission and Borewell Compliance Explainer (#3839)

Open `/groundwater-compliance` or `/borewell-compliance`. Select a state, district, and exact groundwater assessment unit using either the **Accessible directory list** or the keyboard-operable **Schematic zone map**. Neither view uses device GPS or represents surveyed aquifer boundaries. Always confirm active assessment categories, exemptions, fee schedules, and telemetry thresholds on the linked official authority portal. The tool never determines borewell legality, domestic exemption, NOC eligibility, violation status, or environmental compensation.

## Coverage and source maintenance

The water and environmental content maintainer owns `src/components/groundwater/catalog.js`. Public sources verified on `2026-12-23` cover five curated examples across four jurisdictions:

- **Karnataka · Bengaluru Urban (two distinct units — explicit disambiguation required)** — [KGWA Antharjala Portal](https://antharjala.karnataka.gov.in/) and [CGWB Assessment Portal](https://cgwb.gov.in/).
- **Uttar Pradesh · Lucknow** — [UP Ground Water Department (UPGWD)](https://upgwd.gov.in/) and [CGWB](https://cgwb.gov.in/).
- **Maharashtra · Pune (CGWA regulated with base vs amendment conflict check)** — [Bhu-Neer Portal](https://cgwa-bhuneer.mowr.gov.in/), [CGWA Guidelines S.O. 3289(E) (2020-09-24)](https://www.mpcb.gov.in/sites/default/files/water-quality/standards-protocols/Ground_Water_NewGuidelinesNotifiedeng24092021102020.pdf), and [Amendment S.O. 1509(E) (2023-03-29)](https://cgwb.gov.in/cgwbpnm/public/uploads/documents/168682522245941330file.pdf).
- **Delhi · South Delhi** — [Delhi Jal Board (DJB)](https://delhijalboard.delhi.gov.in/) and [CGWB](https://cgwb.gov.in/).

Review quarterly and whenever an authority issues revised zone classifications or NOC portal changes:

- Keep IDs stable, restrict URLs strictly to HTTPS `.gov.in` or `.nic.in` hosts via `isOfficialAuthorityUrl`, and preserve historical revisions in Git.
- Increment `revision` whenever source URLs, authority rules, validity periods, or notices change; restoring an older offline draft automatically resets completed checklist items, confidence status, and manual stage to `verify_sources`.
- Leave `validFrom` / `validTo` as `null` whenever an effective or expiry date is not directly verified from an official notice. Shared consultation freshness marks sources `aging` after 90 days and `stale` after 180 days, and expired `validTo` dates are flagged `expired`.

## Privacy, offline drafts, and human moderation

- **Zero browser persistence by default**: Case notes, checklists, manual stages, and optional coordinates live in React component state only and clear when switching unit, account, or page.
- **No credentials or sensitive identifiers**: Inputs reject Aadhaar, PAN, JWTs, passwords/OTPs, bank/IFSC details, email addresses, phone numbers, biometrics, and numeric identifiers of 8+ digits. Optional coordinates accept decimal pairs (`±90` / `±180`, up to 6 decimals) without calling `navigator.geolocation`.
- **Offline drafts and summaries**: Exported schema-1 `.json` files are unencrypted private drafts limited to 16 KB on restore; delete downloaded `.json` files separately on shared devices. Plain-text `.txt` summaries deliberately omit `caseTag`, `notes`, `lat`, and `lon`.
- **Moderation API (`/api/groundwater-reviews`)**: `POST` accepts strictly `{ recordId, revision, category, reason, consent: true }` and stores a single pending item per `(recordId, revision, category, reason)` in Firestore collection `groundwaterSourceReviews` (`409` on duplicates, `503` when storage is unavailable, no silent client retries).
- **Admin access**: Configure `FIREBASE_SERVICE_ACCOUNT` and `CLERK_SECRET_KEY` server-side and keep `groundwaterSourceReviews` denied to direct clients in `firebase/firestore.rules` (covered by the default deny rule). `GET` and `PATCH` verify an active Clerk session with `admin` role metadata. Moderation is available inside `/groundwater-compliance` (for signed-in Clerk admins) and in the Admin Console (`src/pages/Admin.jsx`). Decisions record an editorial review outcome only and never mutate published directory data.

## Verification

Run:

```bash
npx vitest run src/components/groundwater/GroundwaterCompliance.test.jsx src/pages/GroundwaterCompliancePage.test.jsx api/_lib/handlers/groundwater-reviews.test.js src/utils/diagnostics.test.js src/utils/routeDiagnosticsMonitor.test.js src/components/Navbar.test.jsx
npx eslint src/components/groundwater src/pages/GroundwaterCompliancePage.jsx api/_lib/handlers/groundwater-reviews.js api/_lib/handlers/groundwater-reviews.test.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/components/groundwater src/pages/GroundwaterCompliancePage.jsx
npm run build
```

Verify manually across 360px, 768px, and 1280px viewports: keyboard switching between Directory List and Schematic Map, ambiguity warning on Bengaluru Urban, conflict alert on Pune CGWA, offline language switching across English/Hindi/Bengali/Tamil without losing notes, JSON draft export/restore across source revision changes, summary omission of private notes/coordinates, and Clerk admin review actions.
