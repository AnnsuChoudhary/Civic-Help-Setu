# Public Hospital Patient Rights, Medical Records & Referral Escalation (`#6930`)

## Overview & Non-Affiliation Scope
- **Auto-discovered route:** `/learn/public-hospital-patient-rights-referral-escalation`
  - Registry file: [`src/learn/routes/public-hospital-patient-rights-referral-escalation.js`](../src/learn/routes/public-hospital-patient-rights-referral-escalation.js) (auto-discovered by `src/learn/LearnRoutes.jsx`; zero edits required to `src/App.jsx` or shared platform files).
- **Information & navigation aid only:** Civic Help Setu is **not** a government agency, hospital authority, or health regulator. It does **not** deliver healthcare, approve medical record requests, arrange hospital beds or referrals, submit or track official complaints, make legal determinations, act as an emergency dispatch system, or guarantee any outcome.
- **Emergency & safety boundary:** Life-threatening emergencies require calling `112` (or `108` ambulance) or going straight to the nearest emergency department immediately. Evidence/document prep covers resident-held copies and written requests only — never covert recording, trespass, or obstructing clinical care.

## Data Flow & Architecture
All feature modules reside under [`src/features/publicHospitalPatientRightsReferralEscalation/`](../src/features/publicHospitalPatientRightsReferralEscalation/):

```text
Resident Input (browser only — no network upload)
  -> schema.js (strict calendar ISO dates, enums, scope boundaries, validators)
  -> engine.js (deterministic 4-tier authority routing, freshness evaluator, redacted drafts & exports)
  -> privacy.js (reuses dataMinimization.js + safeContent.js + ABHA/UHID/MLC/health redaction + scope guards)
  -> storage.js (localStorage key: chs.public_hospital_patient_rights_referral_escalation.v1 + memory fallback)
  -> PublicHospitalPatientRightsReferralEscalation.jsx & WorkflowPanels.jsx (escaped React text only)
  -> NO outbound network calls, NO backend submission, NO PII analytics
```

### Module Inventory
| File | Responsibility |
|------|----------------|
| `schema.js` | Constants (`RULE_VERSION = 2026.12.1`, `AGING_THRESHOLD_DAYS = 90`, `STALE_THRESHOLD_DAYS = 180`), `SCOPE_BOUNDARIES`, real calendar ISO date checks (`isValidIsoDate`, `diffIsoDays`), and strict validators. |
| `privacy.js` | Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`; redacts OTPs, 14-digit ABHA IDs, Aadhaar, phones, emails, UHID/MRN/MRD/OPD/IPD/MLC/PM-JAY/CGHS/ESIC/RTI/CPGRAMS IDs, IFSC/UPI/accounts, room/bed/house numbers, and labeled health fields. Flags emergency/clinical, legal-determination, and unsafe-evidence prompts. Enforces HTTPS-only URLs with query/fragment stripping and CSV formula-injection neutralization. |
| `catalog.js` | Official HTTPS references (`dataKind: 'official_reference'`), 10 State/UT profiles (`UP`, `RJ`, `MH`, `WB`, `TN`, `KA`, `KL`, `DL`, `GJ`, `OD`) plus explicit `other_india` fallback, hospital ownership overrides, process stages, status explanations, checklist items, glossary, and clearly tagged `illustrative_edge_case` records. |
| `engine.js` | Deterministic 4-tier routing (including overrides for Central/Autonomous hospitals, Cantonment Boards, Municipal Corporation hospitals, Medical Colleges, and CHC/PHC tiers), freshness grading (`fresh`, `aging`, `stale`, `future_dated`, `unverified`, `conflicting`, `unavailable`, `superseded`), draft generation, directory filtering, correction-payload builder, and formula-safe CSV/JSON export. |
| `storage.js` | Offline-first `localStorage` persistence with pre-save redaction, corrupt-payload recovery, 50-record cap, SSR/private-mode memory fallback, and one-click reset. |
| `translations.js` | Bilingual copy (`en`, `hi`). |
| `WorkflowPanels.jsx` | Accessible React panels for source metadata cards, stages/statuses, document checklist & redacted draft builder, local case log, escalation ladder, filterable sources directory, correction report builder, and glossary/coverage table. |
| `PublicHospitalPatientRightsReferralEscalation.jsx` | Responsive main workspace reusing `StandardPageHeader` and `AsyncStatePanel`, keyboard-navigable ARIA tablist (`ArrowLeft`/`ArrowRight`/`Home`/`End`), offline banner, live-lookup-unavailable banner, and Clear All Local Data. |
| `workspace.css` | Mobile-first stylesheet with `:focus-visible`, 44px minimum touch targets, non-color-only freshness badges, `prefers-reduced-motion`, and `@media print`. |

## Jurisdiction & Transparency Safeguards
- **Central / State / District / Local-Body Accuracy:**
  - **Central / Autonomous hospitals** (AIIMS, Safdarjung, RML, ESIC, Railways, CGHS) override state-health-department routing and point to parent Ministries, CPGRAMS, Central RTI Online, and NHRC.
  - **Cantonment Board hospitals** route via Cantonment Board CEO / DGDE (Ministry of Defence).
  - **Municipal Corporation hospitals** route via the ULB Health Department / Municipal Commissioner before State oversight.
  - **State-specific scope caveats** are surfaced directly (e.g., West Bengal's WBCERC covers private establishments rather than state-run public hospitals; Maharashtra BNHRA 1949 & Karnataka KPME 2007 target private facilities; Rajasthan Right to Health Act, 2023 rules carry a conflict/verification flag).
  - **Other State / UT Fallback** transparently reports `unavailable` rather than fabricating rules.
- **Incomplete, Conflicting, Unavailable & Outdated Data:**
  - Freshness bands: `fresh` (≤90 days), `aging` (91–180 days), `stale` (>180 days), `future_dated`, `unverified`, `conflicting`, `unavailable`, `superseded`.
  - Regulatory transition conflicts (IMC 2002 Reg 1.3.2 72-hour indoor record rule vs NMC RMP updates; Consumer Commission free-care scope caveat; Rajasthan RTH implementation) are explicitly flagged `conflicting`.
  - Live hospital MRD queues, bed rosters, referral acceptances, and grievance status lookups are explicitly marked **UNAVAILABLE**.
  - Illustrative edge cases (`dataKind: 'illustrative_edge_case'`) and sample log entries (`provenance: 'illustrative_sample'`) are visually separated from official references.

## Source Maintenance Process
1. Re-verify every `official_reference` entry in `catalog.js` at least every **90 days** (`AGING_THRESHOLD_DAYS`) and prioritize any entry older than **180 days** (`STALE_THRESHOLD_DAYS`) or marked `conflicting`.
2. When updating a rule or link:
   - Confirm the target uses **HTTPS** with no query string or fragment.
   - Update `lastVerified` (strict `YYYY-MM-DD`) and bump `RULE_VERSION` in `schema.js` if routing logic or regulatory scope changed.
   - Record transition caveats in `scopeNote` and `freshnessNote`, using `statusOverride: 'conflicting'` or `'superseded'` rather than deleting ambiguity silently.
3. Run the verification suite before opening a PR:
   ```bash
   npx vitest run src/features/publicHospitalPatientRightsReferralEscalation/ src/learn/LearnRoutes.test.jsx
   npm run lint:security
   ```

## Correction Reporting
Residents and contributors can use the **Report Gap** tab to prepare a redacted, local-only JSON correction payload (`broken_link`, `outdated_rule`, `missing_state_profile`, `conflicting_source`, `accessibility_or_translation`, or `other_factual_gap`). Nothing is uploaded automatically: download or copy the payload and submit it via a repository issue with **no patient names, phone numbers, Aadhaar, ABHA, UHID/MRN, or diagnostic details**.

## Privacy & Security
- Zero backend writes, zero analytics events containing user text, and zero PII input fields.
- All notes are redacted before display in drafts, before `localStorage` persistence, before correction-report preview, and before CSV/JSON export.
- CSV export neutralizes formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
- All dynamic values render as escaped React text; no `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, or `eval`.
