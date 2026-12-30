# Competitive Examination Accommodation and Disability Support Navigator (`#6939`)

## Route & Conflict-Free Registration
- **URL:** `/learn/competitive-exam-accommodation-disability-support-navigator`
- **Auto-discovered route manifest:** [`src/learn/routes/competitive-exam-accommodation-disability-support-navigator.js`](../src/learn/routes/competitive-exam-accommodation-disability-support-navigator.js)
  - Automatically discovered by `src/learn/LearnRoutes.jsx` via `import.meta.glob('./routes/*.js')`.
  - **Zero edits** are required to `src/App.jsx`, `src/components/Navbar.jsx`, `src/components/RouteMetadata.jsx`, or shared locale files.
- **Scope:** Information and navigation aid only — Civic Help Setu does **not** deliver government services, process applications, assign scribes, issue disability certificates, make legal determinations, operate emergency dispatch, or guarantee outcomes.

## Related Existing Guides (Cross-Linked)
- `/learn/government-recruitment-exam-accessibility-accommodation-workflow`
- `/learn/state-exam-centre-accessibility-travel-guide`
- `/learn/exam-accommodation-appeal-navigator`
- `/learn/disability-certification-camp-directory`
- `/learn/rti-application-transfer-first-appeal-checklist`

## Architecture (15-File Self-Contained Module)
| File | Responsibility |
| --- | --- |
| `src/learn/routes/competitive-exam-accommodation-disability-support-navigator.js` | Auto-discovered Learn route entry. |
| `src/features/competitiveExamAccommodationNavigator/schema.js` | Shared enums, freshness thresholds (90d aging / 180d stale), and structural validators. |
| `src/features/competitiveExamAccommodationNavigator/privacy.js` | HTTPS allowlist URL validation, PII/medical/UDID/exam-ID detection & redaction, masked reference validation, and CWE-1236 CSV neutralization. |
| `src/features/competitiveExamAccommodationNavigator/catalog.js` | Central, state, district, and local-body source catalog (with intentional `verified`, `aging`, `stale`, `incomplete`, `conflicting`, and `unavailable` entries), state profiles, checklists, stages, status explanations, escalation ladder, glossary, and illustrative samples. |
| `src/features/competitiveExamAccommodationNavigator/engine.js` | Deterministic freshness evaluation, jurisdiction routing planner, source filtering, sanitized local preparation CRUD, non-transmitted correction draft builder, and JSON/CSV/TXT exports. |
| `src/features/competitiveExamAccommodationNavigator/storage.js` | Versioned browser `localStorage` (`chs.competitive_exam_accommodation_navigator.v1`) with corrupt-payload recovery and SSR/private-mode memory fallback. |
| `src/features/competitiveExamAccommodationNavigator/translations.js` | Plain-language English (`en`) and Hindi (`hi`) UI copy. |
| `src/features/competitiveExamAccommodationNavigator/NavigatorPanels.jsx` | Point-of-use `SourceMetadataCard`, pathway finder, documents/stages/status panel, filterable source audit panel, local prep tracker & correction draft builder, and escalation/glossary panel. |
| `src/features/competitiveExamAccommodationNavigator/CompetitiveExamAccommodationNavigator.jsx` | Accessible workspace reusing `StandardPageHeader`, `LoadingState`, and `ErrorState`, with keyboard tablist navigation, offline detection, print/compact toggle, and error/retry flow. |
| `src/features/competitiveExamAccommodationNavigator/workspace.css` | Mobile-first responsive CSS, high-contrast `:focus-visible`, `prefers-reduced-motion`, and `@media print`. |
| `src/features/competitiveExamAccommodationNavigator/*.test.{js,jsx}` | Unit, privacy/schema, interactive UI, and SSR/route-discovery tests. |

## Data Flow & Privacy Guarantees
```text
Resident selections & optional masked preparation note
        │
        ▼
Client-side validation & redaction (privacy.js + engine.js)
  • Rejects Aadhaar, PAN, phone, email, UDID, roll numbers, and long unmasked digits
  • Redacts Aadhaar, PAN, email, UPI, phone, OTP/secrets, UDID/roll/admit IDs,
    bank/IFSC, 5+ decimal GPS, clinical diagnoses, and labeled private names
  • Neutralizes CSV formula prefixes (=, +, -, @, \t, \r)
        │
        ▼
Browser localStorage only (storage.js — memory fallback if unavailable)
  • Key: chs.competitive_exam_accommodation_navigator.v1
  • Zero network requests, zero backend persistence, zero telemetry
  • Strict provenance separation: `user_entered` (`officiallyConfirmed: false`) vs. `illustrative_sample`
```

All official links are validated with `safeHttpsUrl()` against `ALLOWED_OFFICIAL_HOSTS` (HTTPS-only, no credentials, no non-443 ports, no localhost, no IP literals, no URL shorteners).

## Source Maintenance Cadence
Every record in `catalog.js` specifies:
- `authority` — issuing central/state/district body
- `sourceUrl` — allowlisted `https:` official government URL
- `lastVerifiedDate` — `YYYY-MM-DD` or `null` when pending review
- `geography` — jurisdiction scope
- `ruleVersion` — circular/catalog snapshot tag
- `tier` — `central`, `state`, `district`, or `local_body`
- `fallbackChannel` — offline/in-person verification route

Freshness evaluation (`evaluateSourceFreshness()`):
- **Verified:** `<= 90` days old
- **Aging:** `91–180` days old (caution displayed)
- **Stale:** `> 180` days old (e.g., `src-central-dopt`, `src-up-jansunwai`)
- **Incomplete:** missing `lastVerifiedDate` (e.g., `src-ka-kpsc`)
- **Conflicting:** diverging circular notices (e.g., `src-central-nta`, `src-br-bpsc`)
- **Unavailable:** structured extract unavailable (e.g., `src-rj-rpsc`)

Maintainers should review official portals at least every **180 days**, update `lastVerifiedDate` and `ruleVersion`, keep offline fallbacks current, and surface data-quality flags transparently rather than hiding incomplete or disputed entries.

## Correction Reporting Workflow
1. Open **Tab 4: Local Prep & Corrections → Source Correction Report Draft**.
2. Choose the `sourceId`, issue type (`outdated_url`, `wrong_authority`, `rule_update`, `missing_state_rule`, or `conflicting_info`), optional allowlisted `https://` official replacement URL, and a concise factual description.
3. Click **Prepare redacted correction draft**. `scanSensitiveText()` and `redactSensitiveText()` strip PII/medical terms and generate JSON with `transmitted: false`.
4. Manually review the preview to confirm zero personal or medical data remain, then paste it into a GitHub issue referencing `#6939` and the `sourceId`.
5. Maintainers verify against the official `.gov.in` / `.nic.in` / `.ac.in` portal, update `catalog.js`, bump `CATALOG_RULE_VERSION` when rules change, and re-run the verification commands below.

## Verification
```bash
npx vitest run src/features/competitiveExamAccommodationNavigator src/learn/LearnRoutes.test.jsx
npx eslint src/features/competitiveExamAccommodationNavigator src/learn/routes/competitive-exam-accommodation-disability-support-navigator.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/competitiveExamAccommodationNavigator src/learn/routes/competitive-exam-accommodation-disability-support-navigator.js
npm run build
```
