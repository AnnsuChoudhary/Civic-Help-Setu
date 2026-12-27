# Government School Transfer Certificate Delay and Escalation Guide (#6093)

## Overview & Existing-Page Reuse

Rather than creating a duplicate route or editing shared navigation/routing files, this work extends the existing `/school-transfer-certificate-follow-up` workspace (`src/pages/SchoolTransferCertificateWorkspace.jsx`), which is already linked from:
- `src/App.jsx` (`/school-transfer-certificate-follow-up`)
- `src/components/Navbar.jsx`
- `src/features/schoolContinuityPlanner/SchoolContinuityPlanner.jsx`

This keeps it clearly distinct from `/school-transfer-guide` (inter-state admission equivalence & board migration) and `/school-continuity-planner` (multi-child academic continuity planning).

## Architecture

| File | Responsibility |
| --- | --- |
| `src/features/schoolTransferCertificateEscalation/catalog.js` | Jurisdiction-separated official source records, freshness/review states (`verified`, `portal_reference`, `stale`, `superseded`, `conflicting`, `incomplete`, `unavailable`), required vs optional evidence checklist, board-specific escalation routes, plain-language glossary, and multilingual UI strings (`en`, `hi`, `bn`, `ta`). |
| `src/features/schoolTransferCertificateEscalation/privacy.js` | Detection and redaction for Aadhaar, PAN, OTP, password/secret, IFSC, bank account, phone, email, JWT, raw base64 document uploads, and student IDs/PEN/roll numbers. |
| `src/features/schoolTransferCertificateEscalation/schemas.js` | 180-day source-freshness evaluation, record validation, duplicate detection, permission-checked review decisions (`citizen` vs `reviewer` vs `admin`), non-destructive `amendmentHistory`, user-note tagging, and draft form validation. |
| `src/features/schoolTransferCertificateEscalation/storage.js` | Consent-gated device-local persistence registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_school_tc_delay_escalation_v1` with `safeStorageWrite` leak protection, JSON export, and consent-withdrawal purge. |
| `src/features/schoolTransferCertificateEscalation/escalationEngine.js` | Strict jurisdiction/board filtering, required/optional checklist split, progress calculation, redacted enquiry message drafts, and printable summaries. |
| `src/features/schoolTransferCertificateEscalation/SchoolTransferCertificateGuide.jsx` | Accessible, keyboard-navigable (ARIA tabs), mobile-friendly, low-bandwidth-capable workspace with offline/loading/error/retry/empty states, review/audit preview, and `@media print` summary. |
| `src/features/schoolTransferCertificateEscalation/escalation.css` | Scoped responsive and print styles using repository design tokens. |
| `src/pages/SchoolTransferCertificateWorkspace.jsx` | Thin wrapper mounting the modular feature component at `/school-transfer-certificate-follow-up`. |

## Source Provenance & Freshness Policy

- **RTE Act 2009 Section 5(3)**: India Code official PDF (`indiacode.nic.in`), enacted `2009-08-26`, effective `2010-04-01`.
- **DigiLocker IT Rules 2016 Rule 9A**: `digilocker.gov.in/web/about/about-digilocker`.
- **Portal References** (explicitly labelled as portal indexes without fabricated circular dates, fees, or SLAs): `udiseplus.gov.in`, `pgportal.gov.in`, `cbse.gov.in/CBSENew/examinationbyelaws.html`, `cisce.org`, `nios.ac.in`, `edudel.nic.in`, `mahahsscboard.in`, `kseab.karnataka.gov.in`, `dge.tn.gov.in`, `upmsp.edu.in`, `services.india.gov.in`.
- **Freshness Threshold**: Records with `lastVerified` older than 180 days are flagged `stale` (e.g., WBBSE `2026-04-01`). Records missing dates are flagged `incomplete` (e.g., RBSE). Individual school internal policies are marked `unavailable` with no fabricated link.
- **Synthetic Review Fixtures**: Two clearly labelled synthetic fixtures demonstrate `superseded` and `conflicting` states without real orders or personal data.

## Limitations & Scope Guardrails

- Civic Help Setu is an independent civic-information platform and does not impersonate an authority, submit applications/grievances, provide live status, or guarantee outcomes.
- The `Source Review & Audit` panel operates as a local session preview (no server persistence).
- User-entered follow-up notes are permanently tagged as non-official notes (`recordOrigin: 'user_note'`, `officialStatusConfirmed: false`).

## Verification

```bash
npx vitest run src/features/schoolTransferCertificateEscalation src/pages/SchoolTransferCertificateWorkspace.test.jsx src/services/sensitiveStorageGuardService.test.js
npx eslint src/features/schoolTransferCertificateEscalation src/pages/SchoolTransferCertificateWorkspace.jsx src/services/sensitiveStorageGuardService.js
npm run build
```
