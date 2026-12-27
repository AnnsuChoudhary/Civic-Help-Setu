# District Relief Material Donation Acceptance and Inventory Disclosure Portal (`#6489`)

## Route & Architecture
- **Auto-discovered route:** `/learn/district-relief-material-donation-portal`
  - Route registry: [`src/learn/routes/district-relief-material-donation-portal.js`](../src/learn/routes/district-relief-material-donation-portal.js) (loaded automatically by `src/learn/LearnRoutes.jsx` so shared files like `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` remain untouched).
- **Feature directory:** [`src/features/districtReliefMaterialDonation/`](../src/features/districtReliefMaterialDonation/)
  - `catalog.js` — Official government/statutory references (`dataKind: 'official_reference'`), state/district/department variations (`Kerala / Wayanad`, `Odisha / Puri`, `Assam / Kamrup Metropolitan`), illustrative collection points (`verified`, `stale`, `conflicting`, `incomplete`, `unavailable`, `superseded`), accepted/restricted/rejected material specifications, inventory needs with transparent timestamps, receipt practices, fraud red flags, citizen 5-step journey, and plain-language glossary.
  - `privacy.js` — Data minimization & automatic redaction reusing `src/utils/dataMinimization.js` and `src/utils/safeContent.js` (plus UPI, IFSC, OTP/PIN, bank account/card, and receipt/challan reference masking).
  - `schema.js` — Validators for ISO dates, official sources, collection points, inventory records, and citizen local preparation drafts.
  - `engine.js` — Pure freshness/staleness logic (`>7d` urgent inventory, `>180d` statutory policy references), state/district/department filtering, authority resolver, inventory reconciliation (`Balance = Received − Dispatched`, `DEFICIT_AUDIT_REQUIRED`), material compatibility checker, fraud risk evaluator, and printable redacted summary builder.
  - `storage.js` — Offline-first `localStorage` draft storage with safe in-memory fallback and mandatory pre-save redaction.
  - `DistrictReliefMaterialDonationPortal.jsx` — Accessible, mobile-friendly workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Responsive light/dark styling with `:focus-visible`, `prefers-reduced-motion`, non-color-only badges, and `@media print`.

## Official Government & Statutory Sources (`dataKind: 'official_reference'`)
| Authority / Portal | Jurisdiction | Source URL | Last Verified |
| --- | --- | --- | --- |
| National Disaster Management Authority (NDMA) | National | `https://ndma.gov.in` | 2026-12-27 |
| MHA Disaster Management Division (NDM India) | National | `https://ndmindia.mha.gov.in` | 2026-12-27 |
| National Institute of Disaster Management (NIDM) | National | `https://nidm.gov.in` | 2026-12-27 |
| National Disaster Response Force (NDRF) | National | `https://ndrf.gov.in` | 2026-12-27 |
| Prime Minister's National Relief Fund (PMNRF) | National | `https://pmnrf.gov.in` | 2026-12-27 |
| National Cyber Crime Reporting Portal | National | `https://cybercrime.gov.in` | 2026-12-27 |
| CPGRAMS Public Grievance Portal | National | `https://pgportal.gov.in` | 2026-12-27 |
| Indian Red Cross Society (IRCS) | National (Statutory Partner) | `https://www.indianredcross.org` | 2026-12-27 |
| Kerala SDMA (KSDMA) | State (Kerala) | `https://sdma.kerala.gov.in` | 2026-12-27 |
| Odisha SDMA (OSDMA) | State (Odisha) | `https://www.osdma.org` | 2026-12-27 |
| Assam SDMA (ASDMA) | State (Assam) | `https://asdma.gov.in` | 2026-12-27 |
| Archived National Relief Circular (stale demo) | National | `https://ndma.gov.in` | 2026-04-10 |

## Privacy-Safe Sample Data & Scope Safeguards
- All district collection points, intake hours, and inventory figures are marked `dataKind: 'illustrative_demo'` and contain **zero real personal names, Aadhaar/PAN numbers, phone numbers, personal emails, or bank/UPI handles**.
- **No official submission or verification claim:** Civic Help Setu does not accept donations, submit applications, authenticate physical receipts, or verify tax/80G eligibility.
- **Anti-fraud safeguards:** Citizens can run an offline red-flag check and jump directly to `https://cybercrime.gov.in`, `https://pgportal.gov.in`, `https://pmnrf.gov.in`, or `https://ndma.gov.in`.
- **Resilience states:** Includes previews for unavailable upstream feeds, error/retry states, stale data (>7d inventory / >180d policy), conflicting notices, incomplete records, and superseded notice chains (`v1` → `v2`).

## Maintenance & Verification
1. Inspect official `.gov.in` / `.nic.in` / SDMA URLs before updating `lastVerifiedAt`. Do not bulk-bump dates.
2. When replacing a district notice, mark the previous version `verificationStatus: 'superseded'` with `supersededById` instead of deleting it.
3. Run tests and lint checks:

```bash
npx vitest run src/features/districtReliefMaterialDonation src/learn/LearnRoutes.test.jsx
npx eslint src/features/districtReliefMaterialDonation src/learn/routes/district-relief-material-donation-portal.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/districtReliefMaterialDonation src/learn/routes/district-relief-material-donation-portal.js
```
