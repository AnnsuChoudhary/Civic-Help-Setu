# Public Health Scheme Claim Rejection & Hospital Empanelment Dispute (`#6934`)

## Overview & Non-Affiliation Scope
- **Auto-discovered route:** `/learn/public-health-scheme-claim-dispute`
  - Registry file: [`src/learn/routes/public-health-scheme-claim-dispute.js`](../src/learn/routes/public-health-scheme-claim-dispute.js) (auto-discovered by `src/learn/LearnRoutes.jsx`, keeping `src/App.jsx` and other shared files untouched).
- **Independent informational platform:** Civic Help Setu is an informational and navigation aid only. It does **not** verify beneficiary eligibility, process or approve claims, empanel or suspend hospitals, submit complaints, offer legal determinations, dispatch emergency care, or guarantee outcomes.
- **Emergency safety:** Active medical emergencies must call `112` (or `108` ambulance where active) or proceed to the nearest emergency department immediately without waiting for pre-authorisation.

## Architecture & Data Flow
All feature files live under [`src/features/publicHealthSchemeClaimDispute/`](../src/features/publicHealthSchemeClaimDispute/):

```text
User Input (in browser only)
  -> schema.js (strict validation, real ISO calendar dates, allowed enums)
  -> engine.js (pure deterministic routing, freshness evaluation, status explanations)
  -> privacy.js (reuses dataMinimization.js + safeContent.js + health/ID redaction)
  -> storage.js (localStorage key: chs_health_claim_dispute_v1, in-memory fallback)
  -> PublicHealthSchemeClaimDispute.jsx & DisputePanels.jsx (React escaped text only)
  -> NO outbound network calls, NO backend submission, NO analytics containing PII
```

### Module Inventory
| File | Purpose |
|------|---------|
| `schema.js` | Constants (`RULE_VERSION = 2026.12.1`, `STALE_THRESHOLD_DAYS = 180`), ISO calendar date validator, and validators for sources, routes, follow-up entries, and correction reports. |
| `privacy.js` | Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`; adds redaction for OTPs, ABHA IDs, PM-JAY/CGHS/ECHS/ESIC/claim/pre-auth/HEM/UHID/MRN identifiers, IFSC, UPI, bank accounts, house/ward/bed numbers, and labeled patient/diagnosis fields. Enforces HTTPS-only links, strips query/fragment on display, and escapes CSV formula injection. |
| `catalog.js` | Official statutory/portal references (`dataKind: 'official_reference'`), 11 state/UT profiles + generic fallback covering central/state/district/local-body variations, scheme tiers, dispute types, rejection/empanelment status signals, document checklist, escalation ladder, data-quality scenario notes, glossary, and explicit `illustrative_edge_case` entries. |
| `engine.js` | Pure logic for source freshness (`fresh`, `aging`, `stale`, `future_dated`, `unverified`, `conflicting`, `unavailable`, `superseded`), multi-level authority routing, status explanations, checklist progress, sanitized offline draft builder, filterable source directory, JSON/CSV exports, and correction-draft markdown generator. |
| `storage.js` | Offline-first `localStorage` persistence with automatic pre-save redaction, 50-record cap, and safe in-memory fallback when browser storage is blocked. |
| `translations.js` | Bilingual UI copy (`en`, `hi`). |
| `DisputePanels.jsx` | Accessible panels for source provenance cards, status explainer, checklist & draft builder, local follow-up log, escalation ladder, filterable sources directory, correction reporter, and glossary. |
| `PublicHealthSchemeClaimDispute.jsx` | Responsive main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`), keyboard-navigable ARIA tablist (`ArrowLeft`/`ArrowRight`/`Home`/`End`), offline detection banner, and one-click local data clearing. |
| `workspace.css` | Mobile-first stylesheet with `:focus-visible`, 44px minimum touch targets, non-color-only badges, `prefers-reduced-motion`, and `@media print`. |

## Privacy & Data Minimization Model
- **Zero backend collection:** Inputs never leave the browser.
- **Automatic redaction before persistence/export:** `redactHealthDisputeNote` scrubs HTML/scripts, secrets, emails, Indian mobile numbers, Aadhaar, PAN, EPIC/Passport IDs, GPS coordinates, OTPs, 14-digit ABHA numbers, scheme/claim/pre-auth/HEM/UHID/MRN identifiers, IFSC/UPI/bank account references, house/bed numbers, and labeled diagnosis/patient-name snippets.
- **Transparent user warning:** `detectSensitivePatterns` alerts the user via `role="alert"` whenever a sensitive pattern is stripped without echoing the raw value.
- **Safe exports:** CSV exports neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR).
- **Safe links:** External links require `https://` with no embedded credentials; `target="_blank"` links include `rel="noopener noreferrer"`.

## Source Maintenance & Freshness Policy
- **Review cadence:** Verify official HTTPS URLs, state convergence status, and scheme circulars every **90–180 days** (`AGING_THRESHOLD_DAYS = 90`, `STALE_THRESHOLD_DAYS = 180`).
- **Versioning:** Update `RULE_VERSION` in `schema.js`, `lastReviewed` in `catalog.js`, and individual `lastVerifiedDate` / `ruleVersion` values in `OFFICIAL_SOURCES` after review.
- **Transparent failure handling:**
  - *Outdated (>180 days)*: Marked `stale` with exact age in days (`src-sha-uttar-pradesh` intentionally carries `2026-04-15` to visibly demonstrate stale detection).
  - *Unavailable / non-HTTPS*: Marked `unavailable` with no clickable link (`src-edge-legacy-http`, `dataKind: 'illustrative_edge_case'`).
  - *Conflicting*: Marked `conflicting` with guidance to obtain a written ruling (`src-edge-conflicting-dual`, `dataKind: 'illustrative_edge_case'`).
  - *State-only vs PM-JAY mismatch*: Displays an explicit jurisdiction conflict warning (e.g., West Bengal Swasthya Sathi).

## Correction Reporting Workflow
Contributors and residents can use **Tab 7 (Report Gap)** to generate a privacy-sanitized Markdown report for filing a repository issue. Personal data, claim IDs, and diagnoses are automatically redacted, and suggested URLs must use `https://`.

## Official Sources Reviewed (`2026-12-30`)
- Ayushman Bharat PM-JAY: `https://pmjay.gov.in/`
- NHA Beneficiary Portal: `https://beneficiary.nha.gov.in/`
- NHA CGRMS Grievance Portal: `https://cgrms.nha.gov.in/`
- PM-JAY Hospital Empanelment Module (HEM): `https://hospitals.pmjay.gov.in/`
- CGHS (MoHFW): `https://cghs.mohfw.gov.in/`
- ECHS (Ministry of Defence): `https://www.echs.gov.in/`
- ESIC: `https://www.esic.gov.in/`
- UMANG: `https://web.umang.gov.in/`
- CPGRAMS: `https://pgportal.gov.in/`
- e-Jagriti Consumer Commissions: `https://e-jagriti.gov.in/`
- State Health Agencies: Maharashtra MJPJAY (`mjpjay.maharashtra.gov.in`), Telangana Rajiv Aarogyasri (`rajivaarogyasri.telangana.gov.in`), Karnataka AB-ArK (`arogya.karnataka.gov.in`), Tamil Nadu CMCHIS (`cmchistn.com`), Kerala KASP (`sha.kerala.gov.in`), Uttar Pradesh SACHIS (`sachis.in`, flagged stale), Gujarat (`gujarat.gov.in`), Rajasthan MAA Yojana (`maayojana.rajasthan.gov.in`), West Bengal Swasthya Sathi (`swasthyasathi.gov.in`), Odisha GJAY (`gjay.odisha.gov.in`), Delhi Health (`health.delhi.gov.in`), Delhi DGEHS (`dgehs.delhi.gov.in`).

## Verification Commands
```bash
npx vitest run src/features/publicHealthSchemeClaimDispute src/learn/LearnRoutes.test.jsx
npx eslint src/features/publicHealthSchemeClaimDispute src/learn/routes/public-health-scheme-claim-dispute.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/publicHealthSchemeClaimDispute src/learn/routes/public-health-scheme-claim-dispute.js
npm run build
```
