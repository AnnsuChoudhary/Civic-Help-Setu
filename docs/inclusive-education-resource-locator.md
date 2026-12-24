# Inclusive Education Resource Centre & Special Educator Facility Locator (`#3699`, `#3719`)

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
| `jurisdiction` | `{ level, state, district }` | `'national'`, `'state'`, or `'district'` scope |
| `status` | `LocatorStatus` | `'active' \| 'expired' \| 'paused' \| 'unavailable' \| 'awaiting_verification'` |
| `issuingAuthority` | `string` | Ministry, Directorate, or District/State authority |
| `officialSourceUrl` | `string (HTTPS)` | Verified `.gov.in`, `.nic.in`, `.edu.in`, `.org.in`, or `s3waas.gov.in` URL |
| `publicationDate` | `string \| null` | ISO `YYYY-MM-DD` publication date when stated in source (`null` otherwise — never inferred from filenames) |
| `effectiveDate` | `string \| null` | ISO `YYYY-MM-DD` effective date when stated in source |
| `lastVerifiedDate` | `string \| null` | ISO `YYYY-MM-DD` date last checked by maintainer |
| `ageGradeCoverage` | `string[]` | Supported `AGE_GRADE_BANDS` IDs |
| `ageGradeLabel` | `string` | Plain-language age/grade summary |
| `coveredServices` | `string[]` | Supported `SERVICE_CATEGORY_META` IDs |
| `eligibilityCriteria` | `string[]` | Source-backed eligibility notes |
| `referralRoute` | `string` | Step-by-step referral path (School -> CRC/BRC -> DEO/DDRC) |
| `unavailableFields` | `string[]` | Explicit list of unverified/variable items not inferred |

### 2. Facility Record (`INCLUSIVE_EDUCATION_FACILITIES`)
| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Slug `<state>-<district>-<short-name>` |
| `name` | `string` | Official facility or planned resource-room entry name |
| `jurisdiction` | `{ state, district, blockOrZone }` | State from `INDIAN_STATES_AND_UTS` + district + block/zone (`null` if unstated) |
| `status` | `LocatorStatus` | Explicit lifecycle status |
| `operatingAuthority` | `string` | Operating government authority |
| `issuingAuthority` | `string` (optional) | Approving/issuing body when separate (e.g., Ministry of Education PAB) |
| `officialSourceUrl` | `string (HTTPS)` | Primary official portal or document URL |
| `districtSourceUrl` | `string (HTTPS)` (optional) | Secondary official district directory reference (e.g., `haridwar.nic.in`) |
| `publicationDate` | `string \| null` | Source publication date if stated |
| `effectiveDate` | `string \| null` | Source effective date if stated |
| `verificationDate` | `string \| null` | ISO `YYYY-MM-DD` last verification date |
| `serviceCategories` | `string[]` | `resource_centre`, `special_educator`, `resource_room`, `assessment_support`, `early_intervention`, `assistive_devices` |
| `ageGradeCoverage` | `string[]` | Covered age/grade bands (empty when unverified) |
| `ageGradeLabel` | `string` | Human-readable age/grade coverage |
| `referralRoute` | `string` | Official referral / enquiry route |
| `accessibility` | `Record<string, AccessibilityStatus>` | Each feature (`wheelchairRamp`, `accessibleToilet`, `brailleTactileSignage`, `signLanguageOrAudioSupport`, `groundFloorAccess`) defaults to `'unavailable'` unless audited (`'available'` / `'not_available'`) |
| `timings` | `string` | Verified hours or explicit unverified/confirm message |
| `coverageGaps` | `string[]` | Transparent list of missing/unverified district facts |

### 3. Device-Only Preparation Notes (`inclusiveEducationLocatorStorage.js`)
- Stored unencrypted solely in browser `localStorage` under `civic_inclusive_edu_prep_notes_v1`; never sent to `/api/*`, analytics, coverage views, or shareable URLs.
- Contains `visitDate`, allowlisted checklist booleans (`PREP_CHECKLIST_ITEMS`), and free-text `notes` (validated against `hasForbiddenChildOrPiiData`).
- Supports JSON export (`exportPrepNotesJson`), single-entry deletion (`deletePrepNote`), and full wipe (`deleteAllPrepNotes`).
- Shareable URLs (`buildShareableLocatorUrl`) allowlist only validated `state`, known directory `district`, `category`, `status`, `ageBand`, and `wheelchair=1`; free-text `query` and private notes are always omitted.

---

## Source-Verification Process (Checked `2026-12-23`)

1. **Authoritative Domains Only**: `isOfficialHttpsUrl()` accepts only HTTPS URLs without embedded credentials or control characters ending in `.gov.in`, `.nic.in`, `.edu.in`, or `.org.in` (including `s3waas.gov.in` official district/ministry PDFs). Any record lacking a valid official HTTPS URL or authority cannot evaluate to `active`.
2. **Bundled Official Sources (Checked `2026-12-23`)**:
   - **Samagra Shiksha Implementation Framework (Section 9.3)**: `https://samagra.education.gov.in/docs/ss_implementation.pdf#page=144`
   - **DEPwD Cross-Disability Early Intervention Centres**: `https://depwd.gov.in/en/cross-disability-early-intervention-centres/` (Dehradun, Mumbai, Lucknow, Bhopal, Kozhikode, Patna, Madurai, Jaipur)
   - **NIEPID Secunderabad General Services**: `https://niepid.nic.in/en/general-service/`
   - **Delhi DoE Historical References (`awaiting_verification`)**: `https://edudel.nic.in/SamagraShiksha/content/2020/inclusiveeducation.pdf#page=71` and `https://www.edudel.nic.in/ssa/1crc_dt_07062012.htm`
   - **Tamil Nadu — Kanniyakumari District SSA (`awaiting_verification`)**: `https://kanniyakumari.nic.in/ssa/`
   - **Uttarakhand — Haridwar Resource Rooms (`awaiting_verification`)**: 2021–22 PAB Annexure X plan (`https://cdnbbsr.s3waas.gov.in/s39af76329c78e28c977ab1bcd1c3fe9b8/uploads/2025/05/202505011601792677.pdf`) paired with `https://haridwar.nic.in/tehsil/`. Marked `awaiting_verification` because historical planning documents do not confirm current staffing or active operation.
3. **180-Day Staleness & Future-Date Guard (`STALE_SOURCE_MAX_AGE_DAYS = 180`)**:
   - `evaluateSourceFreshness()` treats any `verificationDate` / `lastVerifiedDate` older than `180` days as stale (`effectiveStatus = 'expired'`, `canShowOperationalDetails = false`) and withholds operational timings in the UI.
   - Future verification dates (`ageDays < 0`) and missing dates downgrade `active` records to `awaiting_verification`.
   - Synthetic `paused`, `expired`, and `unavailable` status examples are covered in unit tests rather than fabricated in production facility records.
4. **Human-Reviewed Correction Queue**:
   - Citizens/educators submit corrections or coverage gaps via `POST /api/inclusive-education-locator`.
   - Submissions undergo strict field allowlisting, `facilityId` slug validation, honeypot (`website_trap`) screening, official-HTTPS URL validation (or explicit coverage-gap confirmation), non-future `sourceDate` validation, and child/PII rejection (`hasForbiddenChildOrPiiData`).
   - Approved items appear in Admin Portal (`InclusiveEducationCorrectionReviewQueue`) via Clerk-authenticated `GET ?view=moderation` / `PATCH` endpoints.
   - Approval records a moderation decision only—maintainers verify the cited official circular and update `src/data/inclusiveEducationLocatorData.js` in a reviewed commit.

---

## How Maintainers Add Another State / UT or District

1. **Verify an Official Source**: Obtain a current `.gov.in` / `.nic.in` State Samagra Shiksha, SCERT, Directorate of Education, or DEPwD/DDRC circular or portal page. Record `publicationDate` and `effectiveDate` only when explicitly stated (`null` otherwise — never infer from PDF upload paths), and set today's ISO date as `verificationDate` / `lastVerifiedDate`.
2. **Use Exact Jurisdiction Names**: Copy the State/UT spelling verbatim from `INDIAN_STATES_AND_UTS` in `src/data/jurisdictions.js`.
3. **Add State or District Rule (Optional)** to `INCLUSIVE_EDUCATION_SCHEME_RULES` in `src/data/inclusiveEducationLocatorData.js` using `guidance(...)` (or explicit object), setting `status: LOCATOR_STATUSES.AWAITING_VERIFICATION` if the document is historical or partial.
4. **Add District Facility or Historical Plan Entry** to `INCLUSIVE_EDUCATION_FACILITIES` in `src/data/inclusiveEducationLocatorData.js`:
   - Leave unknown accessibility features out (`accessibility: {}`) so every feature renders `'Unavailable / unverified'` rather than guessed.
   - List every unverified detail (timings, staffing, intake criteria) in `coverageGaps`.
5. **Add/Update Translations (Optional)** in `src/data/inclusiveEducationLocatorMessages.js`.
6. **Run Verification Suite**:
   ```bash
   npx vitest run src/services/inclusiveEducationLocatorService.test.js src/pages/InclusiveEducationLocator.test.jsx tests/inclusive-education-locator-api.test.js
   npm run lint
   npm run lint:security
   npm run contracts:check
   npm run build
   ```

---

## Manual Test Steps

1. **Responsive & Accessible Navigation (Mobile & Desktop)**:
   - Open `/inclusive-education-locator` (via the Navbar `Explore -> Inclusive Education Locator` link or `/services`).
   - Check `360px` mobile, `768px` tablet, and `1280px` desktop widths for zero horizontal overflow and minimum `44px` tap targets; repeat at `200%` text scaling.
   - Tab through all filters, view toggles (`Accessible List View`, `District Coverage View`), non-overlapping district pins, facility cards, local notes controls, and the correction form (`noValidate` inline alert summary). Confirm visible `:focus-visible` rings (`3px`).
   - Toggle High Contrast (in both Dark and Light themes) and Large/X-Large text in `AccessibilityToolbar` and verify readable borders and contrast.
2. **Multilingual & Fallback Behaviour**:
   - Switch language (`hi`, `bn`, `ta`) via `LanguageSwitcher`. Confirm translated labels appear where defined and the transparent English fallback banner renders whenever a translation is unavailable.
3. **State & Coverage Gap Transparency**:
   - Filter `Uttarakhand -> Haridwar` to verify the 6 PAB 2021–22 rooms show `Awaiting Verification`, approving authority, and both `officialSourceUrl` and `districtSourceUrl`.
   - Select an uncovered State (e.g., `Goa`) and verify the empty state explains coverage gaps and offers `Reset all filters` and `Report a missing district / coverage gap`.
4. **Offline & Service-Unavailable Recovery**:
   - Toggle offline mode in DevTools (`Network -> Offline`) and confirm the offline banner appears while bundled framework records and local notes continue working.
   - Simulate a `/api/inclusive-education-locator` `503` response and confirm the `Retry live sync` button restores live status when recovered.
5. **Privacy Boundaries**:
   - Type `child name Aarav` or a 10-digit mobile number into the search input or private notes box; confirm rejection without storing or writing to the URL.
   - Enter clean search text, click `Share Filter Link`, and verify free-text search and private notes are omitted from the copied URL.
   - Test `Export Notes (JSON)`, `Delete Selected Note`, and `Delete All Saved Notes`.
