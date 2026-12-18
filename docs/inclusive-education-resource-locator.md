# Inclusive Education Resource Centre & Special Educator Facility Locator (`#3699`)

## Purpose & Core Guardrails

The Inclusive Education Resource Centre and Special Educator Facility Locator (`/inclusive-education-locator` and `/services/inclusive-education-locator`) provides a district-wise locator for officially recognised inclusive-education resource centres, special educators, block/school resource rooms, and assessment support across India.

Mandatory guardrails:
1. **No invented listings or outcomes**: Never fabricate street addresses, phone numbers, special educator headcounts, rupee stipends, clinic timings, or guaranteed admissions/assessments.
2. **No children's records or personal PII**: Never collect, store, or display children's names, student/UDISE/APAAR/UDID IDs, clinical diagnoses, Aadhaar, PAN, phone numbers, or email addresses.
3. **Transparent lifecycle labels**: Every facility and rule is explicitly labelled as `active`, `expired`, `paused`, `unavailable`, or `awaiting_verification`.

---

## Data Schema

All structured, jurisdiction-aware data lives in `src/data/inclusiveEducationLocatorData.js`.

### 1. Scheme Rule Record (`INCLUSIVE_EDUCATION_SCHEME_RULES`)
| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Unique slug identifier |
| `title` | `string` | Official act, framework, or circular title |
| `jurisdiction` | `{ level, state, district }` | `'national'` or `'state'` scope |
| `status` | `LocatorStatus` | `'active' \| 'expired' \| 'paused' \| 'unavailable' \| 'awaiting_verification'` |
| `issuingAuthority` | `string` | Ministry, Directorate, or State Project Office |
| `officialSourceUrl` | `string (HTTPS)` | Verified `.gov.in`, `.nic.in`, `.edu.in`, or `s3waas.gov.in` URL |
| `publicationDate` | `string \| null` | ISO `YYYY-MM-DD` publication date when stated in source |
| `effectiveDate` | `string \| null` | ISO `YYYY-MM-DD` effective date when stated in source |
| `lastVerifiedDate` | `string \| null` | ISO `YYYY-MM-DD` date last checked by maintainer |
| `ageGradeCoverage` | `string[]` | Supported `AGE_GRADE_BANDS` IDs |
| `ageGradeLabel` | `string` | Plain-language age/grade summary |
| `coveredServices` | `string[]` | Supported `SERVICE_CATEGORY_META` IDs |
| `eligibilityCriteria` | `string[]` | Source-backed eligibility notes |
| `referralRoute` | `string` | Step-by-step referral path (School -> CRC/BRC -> DEO/DDRC) |
| `unavailableFields` | `string[]` | Explicit list of unverified/variable items not inferred |
| `nonGuaranteeNote` | `string` | Non-guarantee disclaimer |

### 2. Facility Record (`INCLUSIVE_EDUCATION_FACILITIES`)
| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Slug `<state>-<district>-<short-name>` |
| `name` | `string` | Official facility or district BRC framework name |
| `jurisdiction` | `{ state, district, blockOrZone }` | State from `INDIAN_STATES_AND_UTS` + district + block/zone |
| `schematicCoords` | `{ x, y }` | District-level schematic coordinates (`0–100`), never street coordinates |
| `status` | `LocatorStatus` | Explicit lifecycle status |
| `operatingAuthority` | `string` | Operating government authority |
| `officialSourceUrl` | `string (HTTPS)` | Official portal URL |
| `publicationDate` | `string \| null` | Source publication date if stated |
| `effectiveDate` | `string \| null` | Source effective date if stated |
| `verificationDate` | `string \| null` | ISO `YYYY-MM-DD` last verification date |
| `serviceCategories` | `string[]` | `resource_centre`, `special_educator`, `resource_room`, `assessment_support`, `early_intervention`, `assistive_devices` |
| `ageGradeCoverage` | `string[]` | Covered age/grade bands |
| `ageGradeLabel` | `string` | Human-readable age/grade coverage |
| `referralRoute` | `string` | Official referral route |
| `accessibility` | `Record<string, AccessibilityStatus>` | Each feature (`wheelchairRamp`, `accessibleToilet`, `brailleTactileSignage`, `signLanguageOrAudioSupport`, `groundFloorAccess`) is `'available'`, `'not_available'`, or `'unavailable'` |
| `timings` | `string` | Verified hours or explicit `'Unavailable...'` message |
| `coverageGaps` | `string[]` | Transparent list of missing/unverified district facts |

### 3. Device-Only Preparation Notes (`inclusiveEducationLocatorStorage.js`)
- Stored solely in `localStorage` under `civic_inclusive_edu_prep_notes_v1`.
- Contains `visitDate`, checklist booleans (`PREP_CHECKLIST_ITEMS`), and free-text `notes` (validated against `hasForbiddenChildOrPiiData`).
- Never transmitted to `/api/*`, analytics, schematic maps, or shareable URLs.
- Supports JSON export (`exportPrepNotesJson`), single-entry deletion (`deletePrepNote`), and full wipe (`deleteAllPrepNotes`).

---

## Source-Verification Process

1. **Authoritative Domains Only**: Only HTTPS URLs ending in `.gov.in`, `.nic.in`, `.edu.in`, or `.org.in` (including `s3waas.gov.in` official district/ministry PDFs) are accepted for verified records and citizen correction submissions.
2. **180-Day Staleness Enforcement**: `evaluateSourceFreshness()` treats any `verificationDate` or `lastVerifiedDate` older than `STALE_SOURCE_MAX_AGE_DAYS` (`180` days) as stale and transitions `active` records to `expired`. Any `active` record lacking a valid `YYYY-MM-DD` verification date is downgraded to `awaiting_verification`.
3. **Human-Reviewed Correction Queue**:
   - Citizens/educators submit corrections or coverage gaps via `POST /api/inclusive-education-locator`.
   - Submissions undergo strict field allowlisting, honeypot (`website_trap`) screening, official-HTTPS URL validation (or explicit coverage-gap confirmation), and child/PII rejection (`hasForbiddenChildOrPiiData`).
   - Approved items appear in Admin Portal (`InclusiveEducationCorrectionReviewQueue`) via Clerk-authenticated `GET ?view=moderation` / `PATCH` endpoints.
   - Approval records a moderation decision only—maintainers verify the cited official circular and update `src/data/inclusiveEducationLocatorData.js` in a reviewed commit.

---

## How Maintainers Add Another State / UT or District

1. **Verify an Official Source**: Obtain a current `.gov.in` / `.nic.in` State Samagra Shiksha, SCERT, Directorate of Education, or DEPwD/DDRC circular or portal page. Note its `publicationDate`, `effectiveDate` (keep `null` if unstated), and today's ISO date as `verificationDate` / `lastVerifiedDate`.
2. **Use Exact Jurisdiction Names**: Copy the State/UT spelling verbatim from `INDIAN_STATES_AND_UTS` in `src/data/jurisdictions.js`.
3. **Add State Rule (Optional)** to `INCLUSIVE_EDUCATION_SCHEME_RULES` in `src/data/inclusiveEducationLocatorData.js`:
   ```js
   {
     id: 'kerala-samagra-shiksha-cwsn',
     title: 'Kerala — Samagra Shiksha BRC Inclusive Education Support',
     jurisdiction: { level: 'state', state: 'Kerala', district: null },
     status: LOCATOR_STATUSES.ACTIVE, // or AWAITING_VERIFICATION if partial
     issuingAuthority: 'General Education Department / Samagra Shiksha Kerala',
     officialSourceUrl: 'https://samagrashiksha.kerala.gov.in',
     publicationDate: null,
     effectiveDate: null,
     lastVerifiedDate: '2026-12-18',
     ageGradeCoverage: ['early_childhood', 'primary', 'upper_primary', 'secondary', 'senior_secondary'],
     ageGradeLabel: 'Pre-Primary to Class XII',
     coveredServices: ['resource_centre', 'special_educator', 'resource_room', 'assessment_support'],
     eligibilityCriteria: ['...'],
     referralRoute: 'School Head -> BRC / Block Programme Officer',
     plainLanguageSummary: '...',
     unavailableFields: ['List any unverified stipend or roster items explicitly.'],
     nonGuaranteeNote: 'Confirm current academic-year details with the BRC.',
   }
   ```
4. **Add District Facility or Coverage Gap Entry** to `INCLUSIVE_EDUCATION_FACILITIES` in `src/data/inclusiveEducationLocatorData.js`:
   - Set unknown accessibility features to `'unavailable'` (never guess `'available'`).
   - List every unverified detail (timings, street-level school roster, phone) in `coverageGaps`.
5. **Add/Update Translations (Optional)** in `src/data/inclusiveEducationLocatorMessages.js`.
6. **Run Verification Suite**:
   ```bash
   npx vitest run src/services/inclusiveEducationLocatorService.test.js src/pages/InclusiveEducationLocator.test.jsx tests/inclusive-education-locator-api.test.js
   npm run lint:security
   npm run contracts:check
   npm run build
   ```

---

## Manual Test Steps

1. **Responsive & Accessible Navigation (Mobile & Desktop)**:
   - Open `/inclusive-education-locator` (via the Navbar `Explore -> Inclusive Education Locator` link or the Services page quick-action pill).
   - Tab through all filters, view toggles (`Accessible List View`, `District Coverage View`), facility cards, local notes controls, and the correction form. Confirm visible focus rings (`3px`) and minimum `44px` tap targets on mobile (`320px+`).
   - Toggle High Contrast and Text Scaling in the global `AccessibilityToolbar` and verify readable contrast and non-overlapping text.
2. **Multilingual & Fallback Behaviour**:
   - Switch language (`hi`, `bn`, `ta`) via `LanguageSwitcher`. Confirm translated labels appear where defined and the transparent English fallback banner renders whenever a translation is unavailable.
3. **State & Coverage Gap Transparency**:
   - Verify cards display `Active`, `Expired (>180 days)`, `Paused`, `Awaiting Verification`, and `Unavailable / Coverage Gap` badges.
   - Select an uncovered State (e.g., `Goa`) and verify the empty state explains coverage gaps and offers `Reset all filters` and `Report a missing district / coverage gap`.
4. **Offline & Service-Unavailable Recovery**:
   - Toggle offline mode in DevTools (`Network -> Offline`) and confirm the offline banner appears while bundled framework records and local notes continue working.
   - Simulate a `/api/inclusive-education-locator` `503` response and confirm the `Retry live sync` button restores live status when recovered.
5. **Privacy Boundaries**:
   - Type `child name Aarav` or a 10-digit mobile number into the search input or private notes box; confirm rejection without storing or writing to the URL.
   - Save a safe note, click `Share Filter Link`, and verify private notes are omitted from the copied URL.
   - Test `Export Notes (JSON)`, `Delete Selected Note`, and `Delete All Saved Notes`.
