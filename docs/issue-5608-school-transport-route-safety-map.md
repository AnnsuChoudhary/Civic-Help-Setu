# Public School Transport Route Safety and Service Reliability Coordination Map (`#5608`)

- **Issue:** `#5608` — `[NSOC26][level3][feature] Public School Transport Route Safety and Service Reliability Coordination Map`
- **Route:** `/learn/school-transport-route-safety-map` (auto-discovered via [`src/learn/routes/school-transport-route-safety-map.js`](../src/learn/routes/school-transport-route-safety-map.js); zero edits to `src/App.jsx`, `Navbar.jsx`, `Services.jsx`, `NSOC26GuideCatalogue.jsx`, or locale files)
- **Feature Module:** [`src/features/schoolTransportSafetyMap/`](../src/features/schoolTransportSafetyMap/)
- **Source Review API:** `/api/school-transport-source-reviews` ([`api/_lib/handlers/school-transport-source-reviews.js`](../api/_lib/handlers/school-transport-source-reviews.js))
- **Source Health Script:** [`scripts/check-school-transport-sources.mjs`](../scripts/check-school-transport-sources.mjs)
- **Schema Version:** `1.0.0` (with deterministic forward migration from `0.9.0`)

## Problem & Scope Boundaries

Families frequently lack a consolidated, verifiable view of publicly operated or publicly documented school transport routes, stop-level accessibility features, operator vs. school authority responsibilities, and active service disruption notices. This module creates an accessible coordination directory anchored strictly to public institutional corridors and official notices.

**Out of scope:**
- **No student-level location data**: Residential addresses, student coordinates, home-to-stop distances, pickup house numbers, student/parent identifiers, and live tracking telemetry are blocked at schema, ingestion, UI, and export boundaries.
- **No automatic approval or route certification**: Civic Help Setu does not approve, certify, or grant fitness/permit clearance for any route or vehicle.
- **No payment processing**: Fare collection, pass billing, and fee settlement are out of scope.
- **No legal determination**: Conflicting or unavailable safety disclosures are presented neutrally as editorial conflicts or disclosure gaps, never as legal liability findings.

## Normalized Data Models (`schemas.js`, v1.0.0)

| Entity | Key Normalized Fields |
| --- | --- |
| `authority` | `id`, `name`, `state`, `jurisdictionKey`, `operatorType` (`srtc_dedicated_fleet`, `municipal_school_bus`, `public_school_contracted`, `joint_pwd_education`), `officialPortalUrl`, `helplineContact` |
| `location` | `id`, `campusCode` (public institutional UDISE/corridor code only), `schoolOrCorridorName`, `state`, `district`, `wardOrBlock`, `authorityId` |
| `route` & `stop` | Linked corridor record (`routeCode`, `routeName`, `operatorName`, `operatorResponsibility`, `scheduleSummary`, `effectivePeriod`, `safetyAttributes[]`) and ordered public boarding stops (`stopCode`, `stopName`, `sequenceOrder`, `accessibilityState`, `accessibilityFeatures[]`) |
| `document` | `id`, `seriesId`, `routeId`, `stopIds[]`, `authorityId`, `locationId`, `documentKind` (`route_charter`, `operator_responsibility`, `safety_permit_audit`, `stop_accessibility_audit`, `disruption_notice`, `corrigendum_or_withdrawal`), `issuer`, `issuedAt`, `version`, `previousVersion`, `status`, `effectivePeriod` (`effectiveFrom`, `effectiveTo`), `archivedHistory[]`, `provenance` |
| `status` & `effectivePeriod` | `id`, `routeId`, `operationalStatus`, `healthState`, `effectivePeriod` (`effectiveFrom`, `effectiveTo`, non-inverted ISO dates), `asOfTimestamp`, `sourceDocumentId` |
| `provenance` | `sourceName`, `sourceUrl`, `referenceNumber`, `publishedAt`, `retrievedAt`, `lastVerifiedDate`, `documentVersion`, `checksum` (`sha256:` / `fnv1a64:`), `previousChecksum`, `canonicalDigest`, `retrievalStatus`, `availabilityNote` |

## Data Layer Separation (`routeEngine.js`)

1. **`official`** (`isOfficialFact: true`): Verbatim route charters, operator responsibility matrices, vehicle safety/fitness audits, stop accessibility records, and official disruption notices (every disruption notice explicitly exposes `issuer` and `issuedAt` timestamp).
2. **`derived`** (`isOfficialFact: false`, `isDerivedIndicator: true`): Computed stop accessibility coverage percentages and route linkage metrics. Derived reliability indicators are **withheld** (`WITHHELD`) whenever official disclosures conflict, a safety source is unavailable, or stop accessibility data is missing.
3. **`public_submission`** (`verifiedOfficial: false`): Family or commuter observations stored separately in browser overlay storage, redacted on intake, and excluded from CSV and default JSON exports.

## Ingestion Validation, Deduplication & Source-Health Checks (`ingestion.js`)

- **Validation**: Enforces real calendar dates (rejecting dates like `2026-02-30`), valid ISO-8601 timestamps, `publishedAt <= retrievedAt`, `publishedAt <= lastVerifiedDate`, non-inverted `effectivePeriod`, cross-state/authority record linkage (`validateRecordLinkage`), official HTTPS `.gov.in`/`.nic.in`/`.edu.in`/`.ac.in` URLs, and zero student-level location or PII keys.
- **Deduplication**: Identical `(seriesId, version)` with matching canonical digest is idempotently skipped (`duplicate_identical_hash`).
- **Conflict Quarantine & Immutable History**: Reusing a version with modified content is quarantined under `conflict_unresolved` (`immutable_version_collision`). Incrementing `version` archives the previous active record in `archivedHistory[]` with `previousChecksum` preserved. Active official documents that disagree on `reportedStatus` or `reportedOperatorName` are flagged side-by-side without auto-resolution.
- **Source-Health Priority**: `missing_provenance` > `conflicting` > `unavailable` > `stale` (`>90` days since `lastVerifiedDate`) > `review_due_soon` (`61–90` days or future clock skew) > `healthy`.

## Privacy, RBAC & Export Safety (`privacy.js`)

- **Zero Student-Level Location Data**: Blocks `studentName`, `studentId`, `childName`, `apaarId`, `rollNumber`, `studentHomeAddress`, `homeCoordinates`, `studentCoordinates`, `pickupHouseNo`, `homeLat`, `homeLng`, `gpsTrack`, `parentPhone`, and Aadhaar/PAN/email/phone fields recursively at ingestion, submission, and export.
- **RBAC Boundaries**: Unknown roles fail closed to `public_viewer`. Only `reviewer`+ may triage/verify; `editor`+ may run batch ingestion or resolve conflicts; sensitive records (`held_sensitive`) cannot advance to `verified_for_update` until redaction is confirmed. Server endpoint `/api/school-transport-source-reviews` enforces Clerk admin verification, jurisdiction scoping (`401`/`403`), input validation (`400`), optimistic revision concurrency (`409`), and rate limiting (`429`).
- **Public Exports**: JSON and formula-safe CSV exports preserve `sourceReferences` (URLs, versions, checksums, `lastVerifiedDate`), embed non-certification and student-privacy disclaimers, and omit unverified public submissions by default.

## Retention, Correction & Update Workflows

1. **Retention & Archival**: Route charters, safety permits, and disruption notices are retained immutably in `archivedHistory[]` upon version bump, with closed `effectiveTo` dates and `previousChecksum` pointers so historical school-term schedules remain auditable. Browser overlay state stays local in `localStorage` (`chsetu_school_transport_safety_map_v1`) and can be cleared anytime.
2. **Correction & Conflict Resolution**:
   - Community users flag missing signage, broken accessibility ramps, or broken links via the isolated `public_submission` form or `POST /api/school-transport-source-reviews` (`action: 'submit'`).
   - Sensitive text matches auto-transition to `held_sensitive` with PII masked.
   - Editors inspect side-by-side conflicting disclosures under `conflict_unresolved` and publish updates only by linking a newer official `documentVersion` or corrigendum (`action: 'publish'` with admin jurisdiction verification).
3. **Update Cadence**:
   - **Disruption & Diversion Notices**: Verified upon publication (recording `issuer`, `issuedAt`, and `effectivePeriod`).
   - **Route Charters & Safety/Fitness Audits**: Re-verified at least every 90 days; automated stale alerts trigger at `>90` days (`review_due_soon` at `61–90` days).
   - **Periodic Link Integrity Sweep**: Run `node scripts/check-school-transport-sources.mjs` weekly and after catalog updates (`HEAD` requests with `redirect: 'manual'` and 8s timeout; exit `1` flags items for human review without auto-publishing).

## Verification Commands

```bash
npx vitest run src/features/schoolTransportSafetyMap api/_lib/handlers/school-transport-source-reviews.test.js tests/school-transport-safety-map.test.js src/learn/LearnRoutes.test.jsx
npx eslint src/features/schoolTransportSafetyMap src/learn/routes/school-transport-route-safety-map.js api/_lib/handlers/school-transport-source-reviews.js api/_lib/handlers/school-transport-source-reviews.test.js scripts/check-school-transport-sources.mjs tests/school-transport-safety-map.test.js api/[...path].js
npx eslint -c eslint.security.config.js --max-warnings 0 src/features/schoolTransportSafetyMap src/learn/routes/school-transport-route-safety-map.js
npm run build
```
