# Scholarship Disbursement Reconciliation Across PFMS and State Portals (#6938)

## Scope & Disclaimer
This feature provides an **information and navigation aid only** under `/learn/scholarship-disbursement-reconciliation-pfms-state`. Civic Help Setu:
- Is **not** a government service, portal, bank, or grievance authority.
- Has **no live API connection** to PFMS, NSP, UIDAI, NPCI, state treasuries, or bank accounts.
- Does **not** submit applications, approve scholarships, determine legal eligibility, dispatch emergency services, or guarantee disbursement outcomes.

## Files Added
- `src/learn/routes/scholarship-disbursement-reconciliation-pfms-state.js` — auto-discovered route entry for `LearnRoutes.jsx`.
- `src/features/scholarshipDisbursementReconciliationPfmsState/`:
  - `schema.js` — enums, governance tiers (`central`, `state`, `district`, `local_body`), freshness thresholds (`90` days aging, `180` days stale), and metadata/entry validators.
  - `privacy.js` — HTTPS official-host allowlist, automatic PII redaction (Aadhaar, PAN, IFSC, bank account numbers, 9–18 digit raw IDs, email, UPI, phone, high-precision GPS, OTP/PIN/password/tokens, raw UTRs, labeled personal names), masked case reference validation, CWE-1236 CSV neutralization, and local correction draft builder.
  - `catalog.js` — sourced, dated directory of central and state scholarship/grievance portals, state routing profiles, checklist items, five-stage pipeline, cross-portal status explanations, escalation ladder, illustrative sample entries, and verified internal cross-links.
  - `engine.js` — deterministic reconciliation plan builder, freshness evaluator, and official source filtering.
  - `storage.js` — local-only `localStorage` persistence with automatic in-memory fallback and zero network calls.
  - `translations.js` — English (`en`) and Hindi (`hi`) UI copy.
  - `workspace.css` — responsive desktop/mobile styles, print-compact mode, focus-visible indicators, and status badges.
  - `ReconciliationPanels.jsx` — accessible UI panels for Pathway & Authority, Document Checklist & Stages, PFMS vs. State Status Comparator, Official Sources Directory, Local Register & Correction Drafts, and Escalation & Safety.
  - `ScholarshipPfmsReconciliation.jsx` — top-level container with keyboard-navigable ARIA tabs, bilingual switch, offline banner, loading/error retry states, and `aria-live` status announcements.
  - `engine.test.js`, `privacyAndSchema.test.js`, `ScholarshipPfmsReconciliation.test.jsx`, `ScholarshipPfmsReconciliation.ssr.test.jsx` — unit, privacy, schema, interactive UI, and SSR/route discovery tests.
- `docs/scholarship-disbursement-reconciliation-pfms-state.md` — this documentation.

## Data Flow & Privacy Boundaries
1. **Static Catalog Input**: All policy rules, portal links, and status explanations are read from the bundled `catalog.js` snapshot. Dynamic academic-year values (exact income ceilings, share percentages, cutoff dates, and live PFMS token dates) are never invented and direct users to check active official notices.
2. **Client-Only Processing**: Jurisdiction selection, checklist toggles, register notes, and correction drafts run 100% client-side. No backend requests are sent.
3. **PII Minimization & Redaction**:
   - Case references must pass `validateMaskedCaseRef()` (rejects raw Aadhaar, mobile numbers, 9+ digit numeric IDs, PAN, and IFSC).
   - Free-text notes and correction summaries pass through `redactSensitiveText()` before saving or CSV previewing.
   - Storage falls back to memory automatically if `localStorage` is unavailable or denied.
   - `Clear All Local Data` wipes both `localStorage` and memory fallback.
4. **Safe Outbound Links**: Every outbound link passes `isOfficialUrlAllowed()` (HTTPS only, no embedded credentials, no IP literals/localhost, no URL shorteners, strictly matched against `ALLOWED_OFFICIAL_HOSTS`).

## Source Maintenance
- Every source in `OFFICIAL_SOURCES` must specify `id`, `title`, `authority`, `tier`, `geography`, `url`, `lastVerifiedDate` (`YYYY-MM-DD`), `ruleVersion`, and `dataStatus`.
- Freshness evaluation (`evaluateSourceFreshness`):
  - `verified`: ≤ 90 days old and explicitly marked `verified`.
  - `aging`: > 90 and ≤ 180 days old (shows caution badge).
  - `stale`: > 180 days old (shows warning banner and caution badge).
  - `incomplete`, `conflicting`, `unavailable`: always trigger caution banners and explicit badges regardless of date.
- When updating a portal URL or circular:
  1. Confirm the new host belongs to an official government/statutory entity and update `ALLOWED_OFFICIAL_HOSTS` in `privacy.js` if required.
  2. Update `lastVerifiedDate`, `ruleVersion`, and `dataStatus` in `catalog.js`.
  3. Run unit/SSR/security checks before opening a PR.

## Correction Reporting
- Users can prepare a **Source Correction Report Draft** inside Tab 5 (`Local Register & Corrections`).
- Drafts run through `redactSensitiveText()` and `isOfficialUrlAllowed()`, and are stored locally with `transmitted: false`.
- Contributors reviewing a user-shared draft should verify the claim against the official `.gov.in` / `.nic.in` portal before updating `catalog.js`.

## Verification
```bash
npx vitest run src/features/scholarshipDisbursementReconciliationPfmsState/ src/learn/LearnRoutes.test.jsx
npx eslint src/features/scholarshipDisbursementReconciliationPfmsState/ src/learn/routes/scholarship-disbursement-reconciliation-pfms-state.js
npm run lint:security
npm run build
```
