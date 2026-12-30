# Public Building Energy Retrofit Grant & Verified Savings Disclosure System (#5607)

- **Route:** `/learn/public-building-energy-retrofit-grant-disclosure` (auto-discovered via [`src/learn/routes/public-building-energy-retrofit-grant-disclosure.js`](../src/learn/routes/public-building-energy-retrofit-grant-disclosure.js))
- **Feature Module:** [`src/features/publicBuildingEnergyRetrofit/`](../src/features/publicBuildingEnergyRetrofit/)
- **Source Review API:** `/api/energy-retrofit-source-reviews` ([`api/_lib/handlers/energy-retrofit-source-reviews.js`](../api/_lib/handlers/energy-retrofit-source-reviews.js))
- **Source Health Script:** [`scripts/check-energy-retrofit-sources.mjs`](../scripts/check-energy-retrofit-sources.mjs)
- **Schema Version:** `1.0.0` (with migration from `0.9.0`)

## Problem & Scope Boundaries

Public building energy efficiency upgrades are frequently announced without linking the initial energy audit baseline, grant sanction order, procurement award, commissioning milestone, and post-retrofit metered consumption report. This module builds a normalized 5-stage project evidence graph with strict verification and savings guards.

**Out of scope:**
- No automatic grant approval by Civic Help Setu.
- No energy-savings certification or official M&V endorsement.
- No payment processing, tranche disbursement, or contractor billing.
- No legal determinations or irregularity findings (missing reports or conflicting figures are presented neutrally as disclosure gaps or editorial conflicts).

## Normalized Data Models (`schemas.js`)

| Entity | Key Normalized Fields |
| --- | --- |
| `authority` | `id`, `name`, `authorityKind`, `state`, `jurisdictionKey`, `officialPortalUrl` |
| `location` | `id`, `buildingCode`, `buildingName`, `buildingType`, `floorAreaSqm`, `state`, `district`, `cityOrWard`, `jurisdictionKey`, `authorityId` |
| `document` | `id`, `seriesId`, `projectId`, `authorityId`, `locationId`, `documentKind` (`energy_audit`, `funding_order`, `procurement`, `installation_milestone`, `performance_report`), `version`, `previousVersion`, `status`, `effectivePeriod` (`effectiveFrom`, `effectiveTo`), `archivedHistory[]`, `provenance` |
| `provenance` | `sourceName`, `sourceUrl`, `referenceNumber`, `publishedAt`, `retrievedAt`, `lastVerifiedDate`, `documentVersion`, `checksum` (`sha256:` / `fnv1a64:`), `previousChecksum`, `retrievalStatus` |
| `status` & `health` | Stage status enum + health priority (`missing_provenance` > `conflicting` > `unavailable` > `stale` > `review_due_soon` > `healthy`) |

## Verified Savings Rules & Data Layer Separation (`disclosureEngine.js`)

1. **Three strictly isolated layers:**
   - `official`: Published audit, grant, procurement, commissioning, and performance disclosure documents anchored to official HTTPS portals.
   - `derived` (`isOfficialFact: false`): Computed stage linkage counts, grant utilization deltas, and verified measured savings.
   - `public_submission` (`verifiedOfficial: false`): Citizen or facility-user observations stored separately from official records and excluded from default public exports.
2. **Projected vs. Measured Savings:**
   - **Projected savings** originate solely from `energy_audit` documents and remain separated from post-retrofit results.
   - **Measured savings** are calculated and displayed **only** when all guards pass:
     1. Linked baseline consumption (> 0) with unit and floor area (if `kWh/m²/yr`).
     2. Disclosed baseline period dates and verifiable baseline methodology.
     3. Complete post-retrofit measurement period (`>= 360` days, `completeness === 'complete'`).
     4. Verifiable post-retrofit methodology (`utility_bills`, `ami_scada`, `ipmvp_option`, `sample_spot`) — never `estimated` or `missing`.
     5. Healthy, non-conflicting, available official source links and valid `lastVerifiedDate` on both baseline and performance documents.
   - Whenever any guard fails, measured savings are withheld (`displayAllowed: false`) with explicit `withheldReasons[]`.

## Ingestion, Deduplication & Source-Health Checks (`ingestion.js`)

- **Validation:** Rejects non-calendar dates (`2026-02-30`), inverted `effectivePeriod` (`effectiveTo < effectiveFrom`), `publishedAt > lastVerifiedDate`, non-official or non-HTTPS URLs, cross-state authority/location mismatches, and out-of-scope decision keys.
- **Deduplication:** Identical `(seriesId, version)` with matching canonical digest/checksum is skipped idempotently.
- **Conflict Quarantine:** Same `(seriesId, version)` with differing payload/checksum is never overwritten; it is quarantined side-by-side and queued under `conflict_unresolved`.
- **Immutable Version History:** Incrementing `version` archives the previous snapshot inside `archivedHistory[]` and preserves `previousChecksum`.
- **Source-Health Monitoring:** Flags records >90 days since `lastVerifiedDate` as `stale`. `node scripts/check-energy-retrofit-sources.mjs` runs sequential 8-second `HEAD` checks with `redirect: 'manual'` and never auto-publishes changes.

## Moderation, Privacy & Permission Boundaries (`privacy.js`, `api/_lib/handlers/energy-retrofit-source-reviews.js`)

- **PII Protection:** Blocks personal keys (`aadhaar`, `pan`, `phone`, `email`, `bankAccount`, `ifsc`, `upiId`, `otp`, `password`) and redacts sensitive text patterns. Submissions triggering sensitive rules enter `held_sensitive` and cannot transition to `verified_for_update` or `resolved_applied` until redaction is confirmed.
- **Role Boundaries:** `public_viewer` and `contributor` roles can read disclosures, submit unverified public notes, and flag broken/conflicting portal links; only `reviewer`, `editor`, and `maintainer` roles can triage, hold, verify, or resolve moderation queue items.
- **Server-Side Source Reviews:** `GET /api/energy-retrofit-source-reviews` returns public review status (`Cache-Control: private, no-store`); `POST` allows anonymous enumerated flags (`broken`, `changed`, `conflict`, `appeal`) while `publish`/`withhold` actions require a server-verified Clerk `admin` scoped to the record's jurisdiction (`401`/`403` enforced).

## Retention, Correction & Update Workflows

1. **Routine Updates & Re-verification (Every 90 Days):** Run `node scripts/check-energy-retrofit-sources.mjs`, verify updated figures on the issuing `.gov.in`/`.nic.in` portal, and ingest a new incremented document version (`v2`, `v3`) rather than mutating historical snapshots.
2. **Correction & Corrigendum Workflow:** When an audit baseline or post-retrofit meter figure is revised, retain the prior record in `archivedHistory[]` with `status: 'superseded'` and link the new version via `previousChecksum`.
3. **Conflict Resolution:** When two official bulletins disagree at the same version, keep both visible side-by-side (`conflict_unresolved`) and withhold derived savings until an authorized editor ingests the official corrigendum.
4. **Retention & Rollback:** Browser-local overlays (`chsetu_energy_retrofit_disclosure_v1`) remain strictly on the user's device and can be cleared anytime. Server-side `energyRetrofitSourceReviews` documents and transactional `events/{revision}` audit logs store hashed actor IDs only. Rolling back this feature removes the `/learn` route, feature directory, and API registration without altering existing database collections.

## Verification Commands

```bash
npx vitest run src/features/publicBuildingEnergyRetrofit api/_lib/handlers/energy-retrofit-source-reviews.test.js tests/energy-retrofit-disclosure.test.js src/learn/LearnRoutes.test.jsx tests/api-dispatcher-loads.test.js
npm run lint
npm run lint:security
npm run contracts:check
npm run build
```
