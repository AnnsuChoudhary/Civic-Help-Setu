# Groundwater Extraction Permission and Borewell Compliance Guide (`#6856`)

## Route & Conflict-Free Architecture
- **Auto-discovered route:** `/learn/groundwater-extraction-permission-compliance-guide`
  - Registry file: [`src/learn/routes/groundwater-extraction-permission-compliance-guide.js`](../src/learn/routes/groundwater-extraction-permission-compliance-guide.js) (auto-discovered by `src/learn/LearnRoutes.jsx`; shared files such as `src/App.jsx`, `Navbar.jsx`, and `Services.jsx` remain untouched).
  - Note: Complements the existing community-entry rule log at `/learn/groundwater-borewell-permission-navigator` (`#3141`) without modifying its files.
- **Feature directory:** [`src/features/groundwaterExtractionComplianceGuide/`](../src/features/groundwaterExtractionComplianceGuide/)
  - `schema.js` — Strict validators for ISO calendar dates, official source entries, pathway finder inputs, renewal calculator inputs, compliance log entries, and outdated-information reports.
  - `privacy.js` — Reuses `src/utils/dataMinimization.js` and `src/utils/safeContent.js` plus groundwater-specific redaction for plot/khasra/survey/khata numbers, house/flat numbers, borewell/NOC/rig reference IDs, OTPs, vehicle plates, IFSC/UPI, and long numeric IDs; enforces HTTPS-only URL checks and CSV formula-injection escaping.
  - `catalog.js` — Curated authoritative reference catalog (`OFFICIAL_SOURCES`), 12 groundwater use categories (`USE_CATEGORIES`), IN-GRES assessment-unit categories (`ASSESSMENT_UNITS`), 16 State/UT profiles + generic fallback (`STATE_PROFILES`), national vs. state renewal/reporting reference matrix, compliance checklist, and transparent edge-case entries (`illustrative_edge_case`, `stale`, `conflicting`, `incomplete`, `unavailable`, `superseded`).
  - `engine.js` — Pure logic for source freshness evaluation (`>180 days` stale detection), jurisdiction/pathway resolution, KLD threshold checks (5 / 10 / 100 KLD), 90-day renewal window calculator, matrix filtering, catalog health summary, JSON/CSV exports, and sanitized outdated-information draft generation.
  - `storage.js` — Browser-only `localStorage` persistence (`civic-help-setu.groundwater-compliance-guide.v1`) with automatic pre-save redaction, corrupt-JSON/quota recovery, safe in-memory fallback (SSR/private mode), and one-click Clear All Saved Data.
  - `translations.js` — Bilingual UI strings (`en`, `hi`) and regulatory glossary.
  - `CompliancePanels.jsx` — Accessible workflow panels for Pathway Finder, Renewal & Reporting Planner, National vs. State Matrix, Local Compliance Log, Official Sources Directory, Report Outdated Info, and Glossary & Limits.
  - `GroundwaterExtractionComplianceGuide.jsx` — Main responsive, keyboard-accessible workspace reusing `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
  - `workspace.css` — Mobile-first styles with `:focus-visible`, 44px minimum touch targets, non-color-only status badges, `prefers-reduced-motion`, and `@media print`.

## Data Flow & Privacy Boundary

```mermaid
flowchart LR
  User["User Input (Jurisdiction, Use, KLD, Optional Dates)"] --> Validate["schema.js Validation"]
  Validate --> Engine["engine.js Pure Resolution"]
  Catalog["catalog.js (Static Authoritative Sources)"] --> Engine
  Engine --> UI["Accessible UI + Point-of-Use Provenance"]
  User -->|"Optional Reminder"| Scrub["privacy.js Redaction"]
  Scrub --> Local["storage.js (Browser localStorage / Memory Only)"]
  User -->|"Outdated Info Report"| Draft["buildGapReportDraft (PII-scrubbed, Copy/Download)"]
```

- **Zero backend submission:** No entered values, reminders, or draft reports are transmitted to any server, third-party API, or government portal.
- **Data minimization:** The tool never requests names, Aadhaar, PAN, phone numbers, emails, exact GPS coordinates, plot/khasra numbers, or borewell IDs.
- **Automatic redaction:** Any sensitive pattern accidentally typed into optional labels, notes, district labels, or outdated-info descriptions is redacted before local storage or draft output.
- **No public exposure:** Optional compliance reminders live solely in the user's browser and can be removed individually or wiped completely at any time.

## Scope & Limitations
1. **Information and navigation aid only:** Not a government service, legal determination, permit issuer, hydrogeological yield assessment, emergency dispatch system, or guarantee of eligibility/NOC approval.
2. **No invented fees or SLAs:** State-specific fees, citizen-charter SLAs, and unverified state validity periods are explicitly marked *"Not verified — confirm on official portal"*.
3. **National vs. State distinction:** CGWA rules (`S.O. 3289(E)` amended by `S.O. 1509(E)`) apply directly only in States/UTs without a notified State Ground Water Authority (SGWA). NCT of Delhi is modeled separately because DJB, DPCC, and Revenue District Magistrate Advisory Committees enforce stricter joint controls.
4. **Transparent edge cases:**
   - `src-tn-wrd` carries `lastVerifiedDate: '2026-03-15'` (`>180 days` stale warning relative to `2026-12-29`).
   - `src-ka-kgwa` is flagged `conflicting` due to dual public portal references (`kgwa.in` / `antharjala.karnataka.gov.in`).
   - `src-ap-wrd` is flagged `incomplete` because a unified HTTPS online NOC application link and fee/SLA schedule were not confirmed.
   - `src-cgwa-nocap-legacy` is flagged `superseded` pointing users toward `Bhu-Neer`.
   - `src-illustrative-unavailable` and `src-illustrative-conflict` (`dataKind: 'illustrative_edge_case'`) demonstrate transparent handling of offline/discontinued links and missing verification metadata.
5. **HTTPS safety:** External links are checked through `safeHttpsUrl` (rejecting HTTP, `javascript:`, and credential-bearing URLs) and open with `rel="noopener noreferrer"`. Historically HTTP-only legacy domains are mentioned strictly as plain-text caveats, never as live links.

## Maintenance & Updating Official Sources
- Review official URLs, Gazette notifications, and notified-area lists every **90–180 days** (update `GUIDE_META.lastReviewedDate`, `GUIDE_META.catalogVersion`, and each reviewed source's `lastVerifiedDate` and `applicableVersion` in `catalog.js`).
- When a portal moves, goes offline, or contradicts another order, update `dataStatus` to `'stale'`, `'conflicting'`, `'incomplete'`, `'unavailable'`, or `'superseded'` and record a clear `limitations` note rather than deleting caveats or guessing replacement links.
- Add missing State/UT profiles cleanly to `STATE_PROFILES` and `OFFICIAL_SOURCES` with verified HTTPS URLs before switching away from the `OTHER` fallback.

## Outdated-Information Reporting Process
1. Open Tab 6 (**6. Report Outdated Info**).
2. Select the issue category (`broken_link`, `outdated_notification`, `conflicting_rule`, `missing_state_or_district`, `incorrect_threshold_or_timeline`, or `accessibility_or_clarity`).
3. Describe the affected jurisdiction, notification date/version, and optional official HTTPS URL (query strings and fragments are stripped automatically).
4. Review the generated PII-scrubbed draft, copy or download it, and file a GitHub issue in the repository for maintainer review.

## Authoritative Sources Reviewed (`2026-12-29`)
- CGWA Bhu-Neer Portal: `https://cgwa-bhuneer.mowr.gov.in/`
- CGWA Main Portal: `https://cgwa.mowr.gov.in/`
- CGWA Legacy NOCAP (superseded reference): `https://cgwa-noc.gov.in/`
- CGWB / IIT Hyderabad IN-GRES: `https://ingres.iith.ac.in/`
- India Code (Environment Protection Act, 1986): `https://www.indiacode.nic.in/`
- CPGRAMS: `https://pgportal.gov.in/`
- National Green Tribunal (NGT): `https://greentribunal.gov.in/`
- State/UT Authorities: Maharashtra GSDA (`gsda.maharashtra.gov.in`), Karnataka KGWA (`kgwa.in`), Tamil Nadu WRD NOC (`noc.onlinetn.com`, stale marker), Punjab PWRDA (`pwrda.punjab.gov.in`), Haryana HWRA (`hwra.org.in`), UP UPGWD (`upgwd.gov.in`), West Bengal Silpasathi/SWID (`silpasathi.in`), Kerala SGWA (`groundwater.kerala.gov.in`), Goa WRD (`goawrd.gov.in`), Telangana Bhujal (`bhujal.telangana.gov.in`), Andhra Pradesh WRD (`irrigation.ap.gov.in`, incomplete marker), Delhi DJB (`delhijalboard.delhi.gov.in`), Delhi DPCC (`dpcc.delhi.gov.in`), New Delhi District Magistrate (`dmnewdelhi.delhi.gov.in`).

## Verification Commands
```bash
npx vitest run src/features/groundwaterExtractionComplianceGuide src/learn/LearnRoutes.test.jsx
npx eslint src/features/groundwaterExtractionComplianceGuide src/learn/routes/groundwater-extraction-permission-compliance-guide.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/groundwaterExtractionComplianceGuide src/learn/routes/groundwater-extraction-permission-compliance-guide.js
npm run build
```
