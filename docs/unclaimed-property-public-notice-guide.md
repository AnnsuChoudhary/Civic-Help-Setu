# Abandoned & Unclaimed Property Public Notice Verification Guide (#3822)

## Overview

The **Abandoned & Unclaimed Property Public Notice Verification Guide** provides a jurisdiction-aware, non-adjudicative civic workflow helping residents distinguish:

1. **Unclaimed Bank Deposits** (10+ years inoperative balances transferred to the RBI Depositor Education and Awareness Fund — searched via **RBI UDGAM**, claimed at the respective bank branch).
2. **Unclaimed Financial Assets** (7+ years unclaimed shares/dividends via **IEPFA Form IEPF-5**, unclaimed insurance amounts via insurer portals / **IRDAI Bima Bharosa**, inoperative **EPFO** balances).
3. **Abandoned / Unclaimed Immovable Property & Revenue Public Notices** (State Revenue / Collectorate *bona vacantia* / escheat / municipal attachment notices governed strictly by **State/UT and District** law and verified on State Land Record / Gazette portals).

Routes:
- `/unclaimed-property-guide`
- `/services/unclaimed-property-guide`
- API endpoint: `/api/unclaimed-property-guide`

---

## Reusable Domain Models (`src/services/unclaimedPropertyModels.js`)

| Model / Evaluator | Purpose |
| --- | --- |
| `createAuthorityModel` | Captures issuing/regulatory authority, `authorityType`, `jurisdictionLevel`, allowlisted domains, helpline, and `safeHttpUrl`-validated portal/grievance URLs. |
| `createGeographyScope` | Models `national`, `state`, `district`, `local`, or `unknown` scope with `jurisdictionCode` (`IN`, `IN-MH`, etc.) and explicit `coverageStatus` (`verified`, `partial`, `coverage_gap`). |
| `createPropertyCategory` | Distinguishes deposit, financial-asset, and immovable-property pathways with statutory basis and distinguishing markers. |
| `createEffectiveDateWindow` | Validates `effectiveFrom` / `effectiveTo` ranges without assuming start dates when missing. |
| `createSourceProvenance` | Retains `sourceUrl`, `publicationDate`, `verificationDate`, `verifiedBy`, `supersedesId`, `supersededById`, `amendmentNote`, and ordered `supersessionHistory`. |
| `createNoticeStatus` | Separates lifecycle (`current`, `amended_active`, `superseded`, `expired`, `future_effective`, `incomplete_record`) from data certainty (`official_verified`, `stale_needs_recheck`, `incomplete_unverified`, `conflicting_sources`, `duplicate_record`, `user_observation_unverified`, `coverage_gap`). |
| `evaluateEffectiveStatus` | Resolves lifecycle as of a target date; returns `incomplete_record` if effective dates are missing/invalid. |
| `evaluateSourceFreshness` | Flags records older than 180 days since `verificationDate` (or missing dates) as stale. |
| `resolveSupersessionChain` | Cycle-safe traversal from oldest predecessor to latest successor across amended notices. |
| `detectDuplicateRecords` | Flags duplicate notice numbers or title/date pairs visibly for human reconciliation without silently deleting entries. |
| `detectNoticeConflicts` | Flags unlinked overlapping active notices with divergent deadlines, fees, or claim channels for human review. |
| `assessRecordCompleteness` | Surfaces missing fields and blocks invented fees, deadlines, statuses, or legal conclusions. |

---

## Official Fixtures & Realistic Error/Uncertainty States (`src/data/unclaimedPropertyData.js`)

The bundled fixture set models:
- **Amended Notice Chains**: `rbi-deaf-2014-v1` → `rbi-udgam-2024-v2`, and `mh-rev-escheat-2023-v1` → `mh-rev-escheat-2025-v2`.
- **Duplicate Records**: `tn-rev-notice-2025-a` & `tn-rev-notice-2025-a-dup` sharing `TN/REV/2025/UP-104`.
- **Conflicting Notices**: `tn-rev-notice-2025-a` (90-day Revenue Gazette window) vs `tn-mun-notice-2026-b` (60-day Municipal window).
- **Stale Records**: `ka-rev-bhoomi-2024` (verified `2025-01-15`, >180 days old).
- **Incomplete Records**: `dl-rev-incomplete-2026` (missing fee, deadline, and status statements — never inferred).
- **State/District Coverage Gaps**: States without bundled verified immovable-property rules display an explicit coverage gap notice instead of falling back to another state or national rules.

---

## Privacy, Zero-Credential & Non-Inference Guardrails

1. **Zero Credentials / Sensitive PII**: `containsProhibitedCredentialOrPii` rejects OTPs, PINs, CVVs, passwords, bearer/JWT tokens, Aadhaar (12 digits), PAN, bank account / folio / IFSC numbers, phone numbers, email addresses, and base64 uploads across UI inputs, `localStorage`, and `POST /api/unclaimed-property-guide`.
2. **Device-Only Private Notes (`src/services/unclaimedPropertyStorage.js`)**: Stored under `chs_unclaimed_property_notes_v1` in `STORAGE_INVENTORY_ALLOWLIST` (`consentRequired: true`) with per-category delete, clear-all, and JSON export.
3. **Separation of Official vs User Data**: Printable case summaries (`buildPrintableCaseSummary` + `fillTextPrintWindow`) strictly separate dated official source records from unverified user observations and checklist state.
4. **No Legal Adjudication**: Missing fees, deadlines, statuses, or entitlements are always displayed as `"Not stated in verified record — confirm with official authority."`

---

## Human Review Queue & Audit History

- `POST /api/unclaimed-property-guide` queues `correction`, `source_conflict`, `extracted_clause`, and `suspicious_notice` submissions with `status: 'pending_review'` and `requiresSensitiveReview` tagging, appending `SUBMITTED_FOR_HUMAN_REVIEW` to `unclaimedPropertyAuditHistory`.
- `GET /api/unclaimed-property-guide?view=moderation` and `PATCH /api/unclaimed-property-guide` require verified administrator auth (`authorizeToiletModerator`) and a mandatory human review rationale (`reviewNote` ≥ 5 characters), recording `HUMAN_REVIEW_DECISION` in the audit history.
- Admins review queued items in `Admin.jsx` via `UnclaimedPropertyReviewQueue`.

---

## Accessibility, Multilingual & Low-Bandwidth Support

- **Multilingual (`src/data/unclaimedPropertyMessages.js`)**: English (`en`), Hindi (`hi`), Bengali (`bn`), and Tamil (`ta`) UI copy with an explicit English-fallback banner for untranslated statutory excerpts.
- **Accessibility**: Semantic landmarks, `aria-pressed` step toggles, `role="radiogroup"` / `role="radio"`, `aria-live="polite"` status announcements, `role="alert"` validation/error summaries, and keyboard-operable controls.
- **Low-Bandwidth Mode**: Respects `navigator.connection?.saveData`, offers a one-click text-first toggle (disabling animations/shadows), and falls back cleanly to bundled offline fixtures.
