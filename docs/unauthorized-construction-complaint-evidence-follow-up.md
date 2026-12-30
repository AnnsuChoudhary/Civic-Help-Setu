# Unauthorized Construction Complaint Evidence and Follow-Up System (#7279)

## Overview
An independent, responsive, WCAG-accessible citizen workflow at `/learn/unauthorized-construction-complaint-evidence-follow-up` helping residents:
1. Identify competent building-enforcement authorities across Indian jurisdictions (Municipal Corporations, Development Authorities, NDMC, notified Cantonment Boards via eChhawani, Gram Panchayats, and State escalation portals) plus special-zone overlaps (ASI/NMA heritage zones, wetlands/waterbodies, CRZ, and fire/assembly premises).
2. Document suspected unauthorized construction using neutral, factual language (flagging accusatory/conclusive wording) and privacy-conscious evidence checklists.
3. Inspect local evidence file **metadata only** (never reads or uploads file bytes) for filename privacy, EXIF GPS reminders, MIME compatibility, and size advisories.
4. Review source-linked rules, eligibility notes, fees, and deadlines with jurisdiction, rule version, last-verified date, and transparent `verified` / `aging` / `stale` / `expired` / `conflicting` / `missing` / `unavailable` badges.
5. Maintain strictly local complaint-preparation notes, masked acknowledgement/docket records, lifecycle stages, redacted draft previews, and safe JSON/CSV/TXT exports.

## Zero-Conflict Plugin Layout
This feature adds **15 standalone files** without modifying `src/App.jsx` or any shared registry:
- `src/learn/routes/unauthorized-construction-complaint-evidence-follow-up.js`
- `src/features/unauthorizedConstructionComplaintEvidence/` (`schema.js`, `privacy.js`, `catalog.js`, `engine.js`, `storage.js`, `translations.js`, `WorkflowPanels.jsx`, `UnauthorizedConstructionComplaintEvidence.jsx`, `workspace.css`, plus 4 unit/SSR/UI test files)
- `docs/unauthorized-construction-complaint-evidence-follow-up.md`

It cross-links to companion Civic Help Setu guides (`/learn/municipal-building-plan-approval-notice-explorer`, `/learn/municipal-building-plan-approval-documents`, `/learn/fire-safety-certificate-verification-building-complaint-navigator`, `/learn/wetland-waterbody-encroachment-reporting`, `/learn/public-land-encroachment-record-lookup`, `/learn/urban-construction-dust-compliance-monitor`, and `/learn/civic-grievance-redaction-assistant`).

## Assumptions & Safeguards
- **Informational only**: Civic Help Setu has no government affiliation, cannot file complaints on a citizen's behalf, cannot fetch live docket status or sanctioned drawings, cannot declare construction violations, and cannot guarantee enforcement outcomes.
- **Neutrality & privacy minimization**:
  - `officiallyConfirmed` and `violationDeclared` are strictly forced to `false`.
  - Optional approximate coordinates are bounded to India and capped at 3 decimal places (~110 m).
  - Masked local references and acknowledgement refs reject emails and 10+ digit numbers.
  - Aadhaar-like numbers, PAN, emails, UPI IDs, phone numbers, 4+ decimal GPS coords, OTPs/secrets, bank/IFSC details, and labeled private names are redacted before local persistence and draft previews.
  - Evidence file inspection examines metadata only — zero bytes are read, persisted, or uploaded.
  - CSV exports neutralize formula injection (`CWE-1236`).
- **No invented values**:
  - Municipal complaint filing fees and inspection SLAs that vary locally are explicitly marked `missing` or `unavailable` instead of invented.
  - Bengaluru reflects transitional BBMP → Greater Bengaluru Authority (GBA) naming and is explicitly marked `conflicting` so users verify their active ward office.
  - Unlisted states and Gram Panchayats are marked `missing` rather than guessing URLs.
  - Live docket/sanction-plan APIs are marked `unavailable`.
- **Freshness thresholds** (relative to `2026-12-29`):
  - `<= 90 days`: `verified`
  - `91–180 days`: `aging`
  - `181–365 days`: `stale`
  - `> 365 days`: `expired`
  - Non-HTTPS / unallowlisted URL, blank URL, or invalid date: `missing`
  - Explicit conflict or future verification date: `conflicting`
  - No live API / unreachable integration: `unavailable`

## Official Source Update Process
1. Open the official portal over HTTPS and verify its host is in `ALLOWED_OFFICIAL_HOSTS` (`privacy.js`).
2. Confirm jurisdiction scope, rule/portal version, and any published fee or statutory timeline (mark unverified local details `missing` / `unavailable`).
3. Update `sourceUrl`, `ruleVersion`, `lastVerifiedDate` (`YYYY-MM-DD`), and `catalogStatus` in `catalog.js`.
4. Re-run tests, ESLint, security ESLint, and production build before opening a pull request.

## Verification Commands
```bash
npx vitest run src/features/unauthorizedConstructionComplaintEvidence src/learn/LearnRoutes.test.jsx
npx eslint src/features/unauthorizedConstructionComplaintEvidence src/learn/routes/unauthorized-construction-complaint-evidence-follow-up.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/unauthorizedConstructionComplaintEvidence src/learn/routes/unauthorized-construction-complaint-evidence-follow-up.js
npm run build
```
