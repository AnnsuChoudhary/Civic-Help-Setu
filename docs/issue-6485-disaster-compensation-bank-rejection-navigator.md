# Public Disaster Compensation Bank Rejection & Aadhaar Seeding Correction Navigator (`#6485`)

## Route & Conflict-Free Registration
- **URL:** `/learn/disaster-compensation-bank-rejection-navigator`
- **Auto-discovered route file:** [`src/learn/routes/disaster-compensation-bank-rejection-navigator.js`](../src/learn/routes/disaster-compensation-bank-rejection-navigator.js)
  - Automatically discovered by `src/learn/LearnRoutes.jsx` (zero edits to `src/App.jsx`, `src/components/Navbar.jsx`, or shared locale files).
- **Cross-links to existing Civic Help Setu guides (zero duplication):**
  - `/disaster-relief-compensation-guide`
  - `/learn/disaster-compensation-orders`
  - `/learn/district-disaster-relief-status-hub`
  - `/learn/scholarship-bank-rejection-correction-navigator`

## Module Structure
| File | Responsibility |
| --- | --- |
| `src/learn/routes/disaster-compensation-bank-rejection-navigator.js` | Conflict-free route entry loaded by `LearnRoutes.jsx`. |
| `src/features/disasterBankRejectionNavigator/catalog.js` | Relief schemes, failure reasons, state/district/department variations, official HTTPS sources with `lastVerifiedAt` dates and health states, escalation ladder, cross-links, and fictional sample data. |
| `src/features/disasterBankRejectionNavigator/translations.js` | Plain-language English (`en`) and Hindi (`hi`) UI copy and DBT/NPCI/PFMS/SDRF glossary. |
| `src/features/disasterBankRejectionNavigator/privacy.js` | PII detection/redaction, masked reference validation, HTTPS-only URL guard, CSV formula neutralization, and safe log redaction. |
| `src/features/disasterBankRejectionNavigator/engine.js` | Source freshness/staleness/availability checks (>180-day threshold), catalog integrity validation, jurisdiction-aware correction plan builder, timeline chronology validation, duplicate detection, and JSON/CSV/TXT exports. |
| `src/features/disasterBankRejectionNavigator/storage.js` | Versioned browser `localStorage` draft persistence with corrupt-payload recovery and SSR/private-mode memory fallback. |
| `src/features/disasterBankRejectionNavigator/DisasterBankRejectionNavigator.jsx` | Responsive, WCAG-accessible React workspace with keyboard tablist navigation, Hindi toggle, low-bandwidth mode, error/retry/empty/stale states, and print support. |
| `src/features/disasterBankRejectionNavigator/navigator.css` | Theme-aware CSS reusing Civic Help Setu design tokens, mobile layouts, high-contrast `:focus-visible`, reduced-motion support, and `@media print` styling. |

## Official Sources Registry
| Portal | URL | Jurisdiction | Verification State (at `2026-12-27`) |
| --- | --- | --- | --- |
| MHA Disaster Management Division | `https://ndmindia.mha.gov.in/` | National (`IN`) | Verified (`2026-12-27`) |
| NDMA | `https://ndma.gov.in/` | National (`IN`) | Verified (`2026-12-27`) |
| PFMS | `https://pfms.nic.in/` | National (`IN`) | Verified (`2026-12-27`) |
| DBT Bharat | `https://dbtbharat.gov.in/` | National (`IN`) | Verified (`2026-12-27`) |
| NPCI Official Portal (BASE Info) | `https://www.npci.org.in/` | Bank / Agency (`IN`) | Verified (`2026-12-27`) |
| UIDAI myAadhaar Portal | `https://myaadhaar.uidai.gov.in/` | National (`IN`) | Verified (`2026-12-27`) |
| PMFBY Official Portal | `https://pmfby.gov.in/` | National (`IN`) | Verified (`2026-12-27`) |
| RBI Complaint Management System | `https://cms.rbi.org.in/` | Bank / Agency (`IN`) | Verified (`2026-12-27`) |
| CPGRAMS | `https://pgportal.gov.in/` | National (`IN`) | Verified (`2026-12-27`) |
| UP Rahat Portal | `https://rahat.up.nic.in/` | State (`UP`) | Verified (`2026-12-27`) |
| Maharashtra Disaster Management / e-Panchnama | `https://disastermanagement.mahait.org/` | State (`MH`) | Stale (`2026-04-15`, >180 days) |
| OSDMA Odisha | `https://www.osdma.org/` | State (`OD`) | Verified (`2026-12-27`) |
| ASDMA Assam | `https://asdma.gov.in/` | State (`AS`) | Unavailable (`2026-05-01`) |
| KSDMA Kerala | `https://sdma.kerala.gov.in/` | State (`KL`) | Conflicting (`2026-12-27`) |
| Maharashtra Government Circulars Portal | `https://www.maharashtra.gov.in/` | State (`MH`) | Incomplete (date pending) |

## Privacy & Non-Impersonation Safeguards
- **No official impersonation:** Clearly warns on every view and export that Civic Help Setu cannot access bank systems, check live PFMS/NPCI/UIDAI/PMFBY status, submit applications, alter Aadhaar seeding, or verify eligibility.
- **Strict data separation:** User notes and tracker entries carry `origin: 'user_entered'` and `officiallyConfirmed: false` in browser storage and exports.
- **Automatic PII redaction:** Scans and redacts Aadhaar-like 12-digit numbers, PAN, OTPs, passwords, PINs, emails, UPI IDs, phone numbers, card numbers, IFSC codes in labeled context, long bank account numbers, and document IDs before saving or exporting.
- **Privacy-safe sample data:** All sample scenarios use fictional placeholders (`EX-FL-****-108`, `EX-PMFBY-****-72`) with zero real personal identifiers.
- **Safe URLs & CSV exports:** Only `https:` URLs without embedded credentials are rendered; CSV exports neutralize spreadsheet formula injection characters (`=`, `+`, `-`, `@`, `\t`, `\r`).

## Maintenance & Verification
Re-verify official portal entries at least every **180 days** (`STALE_AFTER_DAYS` in `catalog.js`). Keep stale, unavailable, conflicting, or incomplete entries visible with explicit warning flags rather than silently removing baseline guidance.

```bash
npx vitest run src/features/disasterBankRejectionNavigator src/learn/LearnRoutes.test.jsx
npx eslint src/features/disasterBankRejectionNavigator src/learn/routes/disaster-compensation-bank-rejection-navigator.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/disasterBankRejectionNavigator src/learn/routes/disaster-compensation-bank-rejection-navigator.js
npm run build
```
