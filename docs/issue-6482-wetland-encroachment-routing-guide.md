# Public Wetland Encroachment Case Status & Statutory Authority Routing Guide (`#6482`)

## Route & Conflict-Free Registration
- **URL:** `/learn/wetland-encroachment-routing-guide`
- **Auto-discovered route file:** [`src/learn/routes/wetland-encroachment-routing-guide.js`](../src/learn/routes/wetland-encroachment-routing-guide.js)
  - Auto-discovered by `src/learn/LearnRoutes.jsx` (**zero edits** to `src/App.jsx`, `src/components/Navbar.jsx`, `Services.jsx`, or shared locale files).
- **Cross-links to existing Civic Help Setu guides (zero duplication):**
  - `/learn/wetland-boundary-notification-hub` (`#6208`)
  - `/learn/wetland-boundary-notification-guide` (`#3311`)
  - `/community-pond-encroachment` (`#6088`)
  - `/waterbody-restoration` (`#1442`)
  - `/grievance-department-routing`
  - `/learn/rti-application-transfer-first-appeal-checklist`
  - `/learn/biodiversity-management-committee-pbr-directory` (`#6483`)

## Module Structure
| File | Responsibility |
| --- | --- |
| `src/learn/routes/wetland-encroachment-routing-guide.js` | Conflict-free route entry loaded by `LearnRoutes.jsx`. |
| `src/features/wetlandEncroachmentRoutingGuide/catalog.js` | State/UT & district profiles, wetland legal categories (Rule 3/4/7 overlaps), issue types, authority directory, official HTTPS sources with `lastVerifiedDate` and availability states, 8-stage case lifecycle, evidence checklist, cross-links, and privacy-safe sample cases. |
| `src/features/wetlandEncroachmentRoutingGuide/privacy.js` | HTTPS-only allowlisted URL validator, PII & sensitive data detection/redaction protecting both **private landholder** and **complainant** data, masked reference validation, and CWE-1236 CSV formula neutralization. |
| `src/features/wetlandEncroachmentRoutingGuide/engine.js` | Freshness/staleness/availability evaluation (>180-day threshold), jurisdiction-aware authority routing plan builder, source filtering, duplicate/chronology validation, and privacy-safe JSON/CSV/TXT exports. |
| `src/features/wetlandEncroachmentRoutingGuide/storage.js` | Versioned browser `localStorage` persistence with corrupt-payload recovery and SSR/private-mode memory fallback. |
| `src/features/wetlandEncroachmentRoutingGuide/translations.js` | Plain-language English (`en`) and Hindi (`hi`) UI copy and statutory wetland glossary. |
| `src/features/wetlandEncroachmentRoutingGuide/WetlandEncroachmentRoutingGuide.jsx` | Responsive, WCAG-accessible workspace reusing `StandardPageHeader` and `AsyncStatePanel`, with keyboard tablist navigation, low-bandwidth/print view, and empty/error/retry states. |
| `src/features/wetlandEncroachmentRoutingGuide/CaseTrackerPanel.jsx` | Local-only case-stage tracker strictly separating `user_entered` (`officiallyConfirmed: false`) notes and `illustrative_sample` fixtures from official government records. |
| `src/features/wetlandEncroachmentRoutingGuide/workspace.css` | Theme-aware responsive CSS with high-contrast `:focus-visible`, `@media (prefers-reduced-motion: reduce)`, and `@media print`. |

## Privacy & Non-Impersonation Safeguards
- **No official impersonation:** Clearly warns on every view and export that Civic Help Setu cannot submit complaints, monitor live official case status, verify ownership/legality, or guarantee outcomes.
- **Landholder & complainant protection:** Automatically detects and redacts Aadhaar-like 12-digit numbers, PAN, phone numbers, email addresses, UPI IDs, OTP/PIN/passwords, IFSC/bank account tokens, high-precision GPS coordinates (5+ decimals), and labeled private landholder/complainant names before saving or exporting.
- **Masked references only:** Requires masked references such as `SWAK-****-204` and blocks raw long digit sequences.
- **Privacy-safe sample data:** All illustrative samples (`DEMO-KL-****-204`, `DEMO-TN-****-119`) use fictional placeholders and carry `isIllustrativeSample: true` and `officiallyConfirmed: false`.
- **Safe links & exports:** Only allowlisted `https:` URLs without embedded credentials, IP literals, or URL shorteners are rendered. CSV exports neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).

## Official Source Freshness States (at `2026-12-27`)
- **Verified (<=90d):** MoEF&CC, e-Gazette of India, Wetlands of India, SAC-ISRO VEDAS, PARIVESH, CPCB, CPGRAMS, RTI Online, NGT, SWAK (KL) + Ashtamudi/Sasthamkotta PDFs, TNSWA (TN).
- **Conflicting:** Wetland Authority of Delhi (`swa.delhi.gov.in` — overlapping land-owning agencies noted).
- **Incomplete:** EPCO Madhya Pradesh (`epco.mp.gov.in` — `lastVerifiedDate` pending manual check).
- **Stale (>180d):** UP State Wetland Authority (`upwetlands.in` — `2026-04-10`).
- **Unavailable:** Odisha Forest & Wildlife Portal (`wildlife.odisha.gov.in` — `2026-05-02`).

Re-verify official links at least every **180 days** (`STALE_AFTER_DAYS` in `catalog.js`). Keep stale, unavailable, conflicting, or incomplete entries visibly flagged rather than silently deleting guidance.

## Verification
```bash
npx vitest run src/features/wetlandEncroachmentRoutingGuide src/learn/LearnRoutes.test.jsx
npx eslint src/features/wetlandEncroachmentRoutingGuide src/learn/routes/wetland-encroachment-routing-guide.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/wetlandEncroachmentRoutingGuide src/learn/routes/wetland-encroachment-routing-guide.js
npm run build
```
