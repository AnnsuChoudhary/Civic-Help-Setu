# Marriage Registration Across State and Special Marriage Procedures (#6929)

## Overview & Non-Impersonation Scope
Route: `/learn/inter-state-special-marriage-procedures`

This self-contained civic workflow helps residents compare **central, state, district, and local-body** procedures for marriage registration across states and under the **Special Marriage Act, 1954**.

**Scope boundary:** This feature is an **information and navigation aid only**. Civic Help Setu is **not** a government service, does **not** submit notices or applications, does **not** make legal determinations or verify marital validity, is **not** an emergency dispatch system, and provides **no** guarantee of outcome.

## Architecture & Data Flow
No shared application files (`src/App.jsx`, `package.json`, etc.) are modified. `src/learn/LearnRoutes.jsx` auto-discovers the route file:

- `src/learn/routes/inter-state-special-marriage-procedures.js` — route registration (`lazy` loader).
- `src/features/interStateSpecialMarriage/schema.js` — enumerations, tiers, freshness thresholds (`AGING_AFTER_DAYS = 90`, `STALE_AFTER_DAYS = 180`), and allowlisted official government hosts.
- `src/features/interStateSpecialMarriage/privacy.js` — allowlist-enforced `safeHttpsUrl()`, PII auto-redaction (`redactSensitiveText()`), reference masking, and entry/draft sanitizers.
- `src/features/interStateSpecialMarriage/catalog.js` — structured statutory procedures, state/UT profiles, official sources with full metadata, document checklist, process stages, status explanations, escalation ladder, safety resources, and verified internal cross-links.
- `src/features/interStateSpecialMarriage/engine.js` — pure deterministic routing (`buildJurisdictionPlan()`), source freshness evaluation (`evaluateSourceFreshness()`), filtering, safe text/JSON exports, and local-only correction report draft builder.
- `src/features/interStateSpecialMarriage/storage.js` — safe `localStorage` persistence with automatic in-memory fallback for SSR, private browsing, or restricted environments. All loaded and saved entries are re-sanitized.
- `src/features/interStateSpecialMarriage/translations.js` — English (`en`) and Hindi (`hi`) UI copy and plain-language glossary.
- `src/features/interStateSpecialMarriage/WorkflowPanels.jsx` & `InterStateSpecialMarriageWorkflow.jsx` — accessible, responsive tabbed workspace with offline, loading, empty, validation, and error/retry states.
- `src/features/interStateSpecialMarriage/workspace.css` — mobile-first, high-contrast, reduced-motion, and print-friendly styling using repository CSS variables with safe fallbacks.

### Runtime Data Flow
1. User selects procedure, home states for Party A and Party B, filing state, local-body tier, residence duration, and optional safety/confidentiality highlight.
2. `buildJurisdictionPlan()` deterministically computes cross-state status, SMA Section 6(3) inter-district notice forwarding alerts, 4-tier authority breakdown, cautions, tailored document checklist, process stages, and point-of-use official sources.
3. Optional checklist ticks and masked tracker notes stay strictly in browser `localStorage` (or session memory fallback). Zero network calls or backend submissions occur.
4. Exports (`Text` / `JSON`) and correction report drafts always set `transmitted: false` and `officiallyConfirmed: false`.

## Privacy & Data Minimization
- The planner collects **no** names, religions, dates of birth, Aadhaar/PAN/passport/EPIC numbers, phone numbers, emails, street addresses, or document uploads.
- Free-text tracker notes and correction report drafts pass through `redactSensitiveText()`, stripping control characters and redacting common patterns (emails, Aadhaar, PAN, EPIC, passport, mobile numbers, DOB phrases, PIN codes, named party labels, and URL credentials).
- External links pass through `safeHttpsUrl()` enforcing `https:` protocol, no embedded credentials, and strict allowlist matching on official Indian government/statutory domains.
- A one-click **Clear Local Data** button wipes both `localStorage` and in-memory fallback state immediately.

## Source Provenance, Freshness & Maintenance
Every entry in `OFFICIAL_SOURCES` includes:
- `authority` — issuing government body or statutory portal
- `sourceUrl` — allowlisted HTTPS URL
- `lastVerifiedDate` — ISO date (`YYYY-MM-DD`) or blank if incomplete
- `geography` — jurisdiction scope (All India, State/UT, District, or Municipal limits)
- `ruleVersion` — snapshot/circular identifier
- `reportedStatus` — `verified`, `conflicting`, `incomplete`, or `unavailable`
- `caveat` & `fallbackChannel` — practical office/offline alternative

### Freshness Classification Rules
1. Explicit `unavailable` → **Unavailable (Use Offline Fallback)**
2. Explicit `conflicting` → **Conflicting Guidance Flagged**
3. Explicit `incomplete`, missing date, or future date → **Incomplete Metadata / Date Check Needed**
4. Age > 180 days → **Stale (>180 days)**
5. Age > 90 days → **Aging (>90 days)**
6. Otherwise → **Verified Snapshot**

### Maintenance Checklist
When updating a state or statutory rule:
1. Confirm the change directly on the official government domain (check `igod.gov.in` if unsure about domain authenticity).
2. Update `lastVerifiedDate`, `ruleVersion`, `caveat`, and `reportedStatus` in `catalog.js`.
3. Add any new official domain to `ALLOWED_OFFICIAL_HOSTS` in `schema.js` only after verifying it is an authentic government/statutory host.
4. Keep unverified local fees, private phone numbers, and live submission endpoints out of the catalog.
5. Re-run unit, privacy, UI, SSR tests, lint, security lint, and build.

## Correction Reporting
Residents who spot a broken link, outdated notice rule, conflicting district circular, or portal outage can use the **Local Tracker & Feedback** tab to generate a **Source Correction Report Draft**.
- Drafts remain strictly local (`transmitted: false`, `isLocalDraftOnly: true`).
- Suggested replacement URLs are checked against `ALLOWED_OFFICIAL_HOSTS` and rejected if non-official or non-HTTPS.
- Maintainers reviewing a reported correction should verify the cited official source before changing `catalog.js`.

## Accessibility, Offline & Safety Support
- Single `<h1>`, skip link, explicit form labels, ARIA `tablist` keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`), `aria-live="polite"` status announcements, and visible `:focus-visible` outlines.
- Offline mode activates automatically from browser `online`/`offline` events (or `simulateOffline` prop) while keeping checklists, statutory guidance, and local tracker notes usable.
- Dedicated safety banner and escalation tab surface Emergency `112`, Women Helpline `181`, SP/police protection desk guidance, and NALSA/SLSA/DLSA Free Legal Aid `15100` (with clear notice that Civic Help Setu cannot dispatch emergency help).
- English and Hindi toggle plus Compact / Print view.

## Related Guides
- `/learn/district-registrar-marriage-workflow` (post-registration correction & delayed registration)
- `/learn/marriage-registration-jurisdiction-navigator` (appointment checklist companion)
- `/learn/public-legal-aid-eligibility-lawyer-assignment-tracker` (NALSA/SLSA/DLSA legal aid)
- `/learn/rti-application-transfer-first-appeal-checklist` (RTI follow-up)
- `/learn/government-service-delivery-guarantee-deadline-compensation-guide` (Right-to-Services timelines)
- `/learn/district-women-help-desk-referral-directory` (safe referral directory)

## Verification Commands
```bash
npx vitest run src/features/interStateSpecialMarriage src/learn/LearnRoutes.test.jsx
npx eslint src/features/interStateSpecialMarriage src/learn/routes/inter-state-special-marriage-procedures.js
npm run lint:security
npm run build
```
