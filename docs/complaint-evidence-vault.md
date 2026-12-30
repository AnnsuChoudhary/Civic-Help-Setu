# Civic Complaint Evidence Vault with Privacy and Retention Controls (#7340)

Routes: `/complaint-evidence-vault`, `/evidence-vault`, `/services/complaint-evidence-vault`.

## Overview

An opt-in, browser-local workspace for organising complaint references, evidence checklists,
metadata-only file fingerprints (SHA-256), expiring local review grants, and follow-up history
without unnecessary sensitive-data retention.

Civic Help Setu is an **independent informational platform**. This workspace:
- does **not** imply government affiliation,
- does **not** submit complaints to government portals,
- does **not** guarantee outcomes, and
- does **not** fetch or imply live government portal status.

## Architecture

| File | Responsibility |
| --- | --- |
| `src/features/complaintEvidenceVault/complaintEvidenceVaultCatalog.js` | Jurisdiction-aware official sources, verification dates, status flags (`verified`, `conflicting`, `expired`, `missing`, `unavailable`), checklists, follow-up steps, and prohibited-data guidance. |
| `src/features/complaintEvidenceVault/complaintEvidenceVaultEngine.js` | Pure domain logic for consent gating, data minimisation/PII screening, complaint cases, metadata-only file fingerprinting, holds, deletion grace period, retention sweep, expiring review grants, tamper-evident audit log, and sanitized export. Reuses `sha256Hex`, `redactText`, `sanitizeFileName`, `sniffMime`, `hashLogEvent`, and `verifyLogChain` from `src/services/evidenceVaultService.js`. |
| `src/features/complaintEvidenceVault/complaintEvidenceVaultStorage.js` | Consent-gated localStorage adapter using exact allowlisted key `chs_complaint_evidence_vault_v1` in `src/services/sensitiveStorageGuardService.js` with per-scope isolation, leak-guard inspection, corruption recovery, and write-failure handling. |
| `src/features/complaintEvidenceVault/ComplaintEvidenceVault.jsx` | Accessible, responsive 5-tab workflow with keyboard tab navigation, ARIA status/alert regions, loading/empty/error/success states, and non-colour status badges. |
| `src/features/complaintEvidenceVault/complaintEvidenceVault.css` | Responsive styles (`360px`–`1200px+`), focus-visible outlines, theme variables, and `prefers-reduced-motion` support. |
| `src/pages/ComplaintEvidenceVaultPage.jsx` | Thin route wrapper. |

## Privacy, Minimisation, Access Boundaries & Retention

1. **Opt-in consent gate**: Consent defaults to `false`. No citizen records are persisted until the user explicitly opts in with the local-device storage purpose selected. Withdrawing consent immediately purges the scope's stored data.
2. **Data minimisation**: Detects and blocks or auto-redacts Aadhaar-like 12-digit numbers, PAN, IFSC, phone numbers, email addresses, JWT tokens, and credential hints (`password=`, `otp=`, `pin=`, etc.).
3. **Metadata-only evidence**: Selecting a local file computes its MIME type (magic-byte sniffed) and SHA-256 fingerprint in memory and discards the raw bytes immediately. No raw PDF/image bytes are ever saved to `localStorage` or uploaded.
4. **Access boundaries**: Local expiring review grants bind one item to one reviewer alias, purpose (`case_review`, `appeal`, `legal_request`), TTL (1–72 hours), and view budget (1–10 reads). Revocation or item deletion immediately revokes active grants.
5. **Retention controls**: Users select a bounded retention window (7, 30, 90, 180, or 365 days), can place/lift personal or legal holds (with reason ≥5 characters) that block sweeps, can schedule deletion with a 7-day cancellable grace period, can purge non-held items immediately, and can trigger a retention sweep reporting removed and held counts.
6. **Tamper-evident local log**: SHA-256 hash-chained log records only event types, roles, timestamps, and hashed target prefixes — never personal identifiers, raw references, or file names.

## Official Sources & Transparent Uncertainty Handling

Every rule, fee, deadline, and authority detail links to an official source URL with jurisdiction and `lastVerifiedDate`:
- **Central**: CPGRAMS (`pgportal.gov.in` / `darpg.gov.in` — flagged `conflicting` due to revised 21-day target vs older 30-day ministry references), DPDP Act 2023 (`meity.gov.in` — operational commencement dates flagged `unavailable`), RTI Online (`rtionline.gov.in` / `cic.gov.in`), National Consumer Helpline (`consumerhelpline.gov.in`), e-Jagriti (`e-jagriti.gov.in` — claim-band fee table flagged `unavailable`), DigiLocker (`digilocker.gov.in`).
- **State/UT**: Maharashtra (`grievances.maharashtra.gov.in` / `aaplesarkar.mahaonline.gov.in`), Karnataka (`ipgrs.karnataka.gov.in` / `sakala.kar.nic.in`), Delhi NCT (`pgms.delhi.gov.in` + `edistrict.delhigovt.nic.in` historical circular flagged `expired`), Tamil Nadu (`cmhelpline.tnega.org`).
- **Unlisted State/UT (`other`)**: Flagged `missing` — never invents another state's fee or timeline; explains Central CPGRAMS scope only.

## Assumptions & Limits

- All tracking is manual and device-local. There is no server sync, live government API integration, or multi-device encryption/recovery service in this feature.
- Retention presets (7–365 days), 7-day deletion grace window, and grant limits (72h / 10 views) are voluntary user preferences, **not legal advice**.
- `localStorage` is unencrypted and accessible to anyone using the same browser profile. Users should not store sensitive documents or credentials.
- Automated PII detection is best-effort regex screening; users must review entries and exports before sharing externally.

## Source Verification & Update Process

1. Re-check each official `.gov.in` / `.nic.in` link in `complaintEvidenceVaultCatalog.js` before its `reviewDueDays` window expires (default 60–180 days).
2. Update `lastVerifiedDate` (`YYYY-MM-DD`) only after confirming the rule, fee, and timeline on the official page.
3. If two official sources disagree, set `status: 'conflicting'` and explain both in `deadlineConflictNote`.
4. If a circular is outdated or awaiting Gazette notification, set `status: 'expired'` or `status: 'unavailable'` rather than inventing values.
5. Run the unit and component tests after any catalog update:
   ```bash
   npx vitest run src/features/complaintEvidenceVault/
   ```
