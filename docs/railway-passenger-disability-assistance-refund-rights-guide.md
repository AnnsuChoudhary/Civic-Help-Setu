# Railway Passenger Disability Assistance and Refund Rights Guide (`#7287`)

## Route & Conflict-Free Architecture
- **Auto-discovered Learn route:** `/learn/railway-passenger-disability-assistance-refund-rights-guide`
  - Registry file: [`src/learn/routes/railway-passenger-disability-assistance-refund-rights-guide.js`](../src/learn/routes/railway-passenger-disability-assistance-refund-rights-guide.js) (auto-discovered by `src/learn/LearnRoutes.jsx`; shared files such as `src/App.jsx`, `src/components/Navbar.jsx`, and existing railway modules remain untouched).
- **Feature directory:** [`src/features/railwayPassengerDisabilityRightsGuide/`](../src/features/railwayPassengerDisabilityRightsGuide/)
  - `schema.js` — Strict validators for ISO calendar dates, public HTTPS URLs, official source records, assistance planner inputs, refund/TDR checker inputs, follow-up entries, and source-gap reports.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js`; adds railway/disability-specific detection and redaction (PNR, UDID / Divyangjan ID / disability certificate numbers, medical diagnoses, UPI/IFSC/bank details, OTP/PIN/IRCTC credentials, complaint/TDR refs, labeled names), strips disallowed upload/PII keys, validates HTTPS official links, and neutralizes CSV formula injection.
  - `catalog.js` — Structured official references with jurisdiction and last-verified dates, policy-vs-station-level availability matrix, 4 published Indian Railways companion/escort concession categories, card validity summary, cancellation slab minimum charges, TDR rules, accessible contacts & escalation ladder (`139` / RailMadad, Station Master, `138`, DRM/CCM, CPGRAMS, CCPD), checklist, and transparent stale/conflicting/expired/unavailable edge cases.
  - `engine.js` — Pure logic for source freshness (`verified`, `stale` >180 days, `expired`, `conflicting`, `unavailable`, missing URL/date, future date), jurisdiction routing (Indian Railways national vs zonal/divisional vs metro/state rail vs international non-scope), policy-vs-station assistance planning, channel-separated indicative refund/TDR guidance (e-ticket vs PRS counter), privacy-safe request/escalation drafts, safe CSV/JSON exports, and contributor gap-report drafts.
  - `storage.js` — Consent-gated offline-first `localStorage` persistence with automatic pre-save redaction, consent withdrawal/clear, and in-memory fallback.
  - `translations.js` — Plain-language bilingual UI strings (`en`, `hi`) and railway accessibility/refund glossary.
  - `GuidePanels.jsx` — Accessible panels for assistance planning, policy-vs-station matrix, companion concessions, refund/TDR checker, contacts & safe draft builder, local follow-up log, official source audit directory, gap reporter, and glossary.
  - `RailwayPassengerDisabilityRightsGuide.jsx` — Responsive main workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`) with ARIA tabs, keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`), `aria-live` announcements, offline banner, EN/HI toggle, and print layout.
  - `workspace.css` — Mobile-first responsive styles, `:focus-visible` outlines, 44px minimum touch targets, non-color-only status badges, `prefers-reduced-motion`, and `@media print`.

## Acceptance Criteria Coverage
1. **End-to-end citizen workflow, responsive & plain-language:** 8-tab guided workflow covering assistance requests, companion/escort rules, refunds/TDR, accessible contacts/escalation, follow-up tracking, source audit, data-gap reporting, and plain-language glossary (`en` + `hi`).
2. **Official source linking, jurisdiction & last-verified date:** Every policy, fee/slab, concession rule, deadline, and escalation channel links to verified HTTPS official sources with jurisdiction labels and verification dates.
3. **Transparent missing, conflicting, expired & unavailable handling:** Live station-level wheelchair/lift/BOV availability is explicitly marked `Unavailable / Gap` (not fabricated); legacy `₹20` vs 2015 Rules `₹60 + GST` WL/RAC clerkage conflict is flagged `Conflicting Sources`; Southern Railway helpline example (`2026-04-10`) triggers `Stale (>180d)`; illustrative superseded circular triggers `Expired`.
4. **Validation, loading, empty, error, success, keyboard & screen-reader states:** Inline `role="alert"` validation, `LoadingState`, `ErrorState` with retry, `EmptyState` with filter reset, save/download status banners, `aria-live="polite"` announcements, and keyboard-navigable ARIA tabs.
5. **Tests & documentation:** Pure unit tests (`engine.test.js`), schema/privacy/storage tests (`privacyAndSchema.test.js`), RTL UI tests (`RailwayPassengerDisabilityRightsGuide.test.jsx`), and SSR test (`RailwayPassengerDisabilityRightsGuide.ssr.test.jsx`).

## Assumptions, Limitations & Safeguards
- **Independent informational tool:** Civic Help Setu is not affiliated with Indian Railways, IRCTC, DEPwD, DARPG, or CCPD. Nothing entered is transmitted or submitted to any government portal.
- **No medical eligibility decisions or guaranteed outcomes:** Only authorized Government medical authorities and DRM Commercial offices certify concession/escort eligibility. Station equipment availability and refund amounts are never guaranteed.
- **Policy vs. station-level separation:** National policies (complimentary wheelchairs at nominated stations, BOV policy, SLRD/LSLRD coaches, lower-berth quota) are strictly separated from unverified local station availability and station-contract fees.
- **Indian Railways vs. airline/metro rules:** Refund/TDR rules follow the *Railway Passengers (Cancellation of Ticket and Refund of Fare) Rules, 2015*, explicitly separated from DGCA airline rules and metro/international rail operators.
- **Zero sensitive data collection:** PNR, UDID/disability certificate numbers, medical diagnoses, Aadhaar/PAN, IRCTC passwords, OTPs, PINs, UPI/IFSC/bank details, and file uploads are warned against, stripped from saved objects, and redacted from drafts/exports.
- **Illustrative edge-case entries:** `src-live-station-availability` and `src-expired-circular-example` are explicitly tagged `dataKind: 'illustrative_edge_case'` to demonstrate transparent non-fabrication.

## Official Sources Reviewed (`2026-12-29`)
| Source | Authority | Jurisdiction | Last Verified | Status |
| --- | --- | --- | --- | --- |
| `https://indianrailways.gov.in/` | Ministry of Railways (Railway Board) | Indian Railways (National) | `2026-12-29` | Verified |
| `https://divyangjanid.indianrail.gov.in/` | Ministry of Railways | Indian Railways (National) | `2026-12-29` | Verified |
| `https://www.swavlambancard.gov.in/` | DEPwD | Statutory Disability Body | `2026-12-29` | Verified |
| `https://disabilityaffairs.gov.in/` | DEPwD (MoSJE) | Statutory Disability Body | `2026-12-29` | Verified |
| `https://www.irctc.co.in/` | IRCTC Ltd. | Indian Railways (National) | `2026-12-29` | Verified |
| `https://contents.irctc.co.in/` | IRCTC / Ministry of Railways | Indian Railways (National) | `2026-12-29` | Verified (plus WL clerkage conflict flagged) |
| `https://www.operations.irctc.co.in/` | IRCTC / CRIS | Indian Railways (National) | `2026-12-29` | Verified |
| `https://www.irctctourism.com/` | IRCTC Tourism | Zonal / Divisional Railway | `2026-12-29` | Verified |
| `https://www.indianrail.gov.in/` | CRIS | Indian Railways (National) | `2026-12-29` | Verified |
| `https://enquiry.indianrail.gov.in/` | CRIS (NTES) | Indian Railways (National) | `2026-12-29` | Verified |
| `https://railmadad.indianrailways.gov.in/` | Ministry of Railways | Zonal / Divisional Railway | `2026-12-29` | Verified |
| `https://ccpdcourt.gov.in/` | Office of CCPD | Statutory Disability Body | `2026-12-29` | Verified |
| `https://ccpd.nic.in/` | Office of CCPD | Statutory Disability Body | `2026-12-29` | Verified |
| `https://pgportal.gov.in/` | DARPG (CPGRAMS) | Consumer & Administrative | `2026-12-29` | Verified |
| `https://www.indiacode.nic.in/` | Ministry of Law & Justice | Indian Railways (National) | `2026-12-29` | Verified |
| Southern Railway `044-25354457` note | Southern Railway | Zonal / Divisional Railway | `2026-04-10` | Stale (>180d) |

## Data-Update & Maintenance Process
1. Re-verify URLs, concession circulars, clerkage/cancellation slabs, GST rules, e-wheelchair deposit norms, and CCPD/CPGRAMS contacts every **90–180 days**.
2. Update `lastVerifiedDate`, `dataStatus`, and `GUIDE_META.ruleVersion` in `catalog.js` after reviewing primary official publications.
3. If an official circular changes, conflicts, or goes offline, mark `dataStatus` as `'stale'`, `'conflicting'`, `'expired'`, or `'unavailable'` instead of silently deleting caveats or guessing URLs.
4. Contributors can use the **Report Data Gap** tab to generate a sanitized issue draft with zero personal data.
5. Re-run tests, lint, security lint, and production build after any update.

## Verification Commands
```bash
npx vitest run src/features/railwayPassengerDisabilityRightsGuide src/learn/LearnRoutes.test.jsx
npx eslint src/features/railwayPassengerDisabilityRightsGuide src/learn/routes/railway-passenger-disability-assistance-refund-rights-guide.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/railwayPassengerDisabilityRightsGuide src/learn/routes/railway-passenger-disability-assistance-refund-rights-guide.js
npm run build
```
