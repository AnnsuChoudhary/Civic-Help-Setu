# Municipal Construction Debris Collection Rules and Authorised Drop-Off Finder (#3618)

Route: `/construction-debris` (alias: `/cd-waste-finder`)

## Overview

Helps residents and small contractors understand lawful construction and demolition (C&D) waste segregation, on-site storage, pickup, and drop-off obligations under the **Construction and Demolition Waste Management Rules, 2016 (MoEFCC G.S.R. 317(E))**, find evidence-verified authorised facilities, prepare privacy-minimised grievance/receipt notes, and manage a consent-gated local disposal & receipt log.

## Anti-Fabrication & Evidence Rules

- **Jurisdiction, official sources, and verification dates**: Every jurisdiction and facility entry displays its responsible authority, official `.gov.in` / `.nic.in` source URL, and `YYYY-MM-DD` verification date with freshness classification (`fresh`, `aging`, `stale`, `future-dated`, `unknown`).
- **Unknowns explicitly labelled**: Local municipal tipping fees, pickup booking deadlines, helpline contacts, and unverified addresses are explicitly labelled `Unknown — verify on official ULB notice` (`null` in data) rather than fabricated.
- **Evidence-gated facilities**: `validateFacilityEvidence()` only permits facilities that include a non-empty `authorisingBody`, `evidenceRef`, valid non-future `verifiedAt` date, and an `https://` URL on `.gov.in` or `.nic.in`. Unverified facilities are excluded and counted.
- **Missing local info flagged**: Jurisdictions without verified local drop-off facilities render a prominent warning and an empty-state guide directing users to their Urban Local Body (ULB) official portal.

## Setup

No additional environment variables or external API keys are required. The feature runs purely client-side with optional consent-gated `localStorage`.

```bash
npm install
npm run dev
# Visit http://localhost:5173/construction-debris
```

## Data Model

### 1. JurisdictionRule (`src/data/constructionDebrisRulesData.js`)
- `id`: string (e.g., `national-baseline`, `bengaluru-bbmp`, `delhi-mcd`, `pune-pmc`, `unlisted-ulb`)
- `name`, `state`, `authorityName`
- `coverageStatus`: `'baseline_only' | 'partial_missing_facilities' | 'missing_local_data'`
- `missingInformationFlags`: `string[]`
- `sourceName`, `sourceUrl`, `lastVerified` (`YYYY-MM-DD`)
- `feeSchedule`, `pickupDeadline`, `officialContact`, `grievanceChannel`: `string | null` (`null` renders as `Unknown — verify on official ULB notice`)

### 2. AuthorisedFacility (`validateFacilityEvidence`)
- `id`, `name`, `jurisdictionId`, `wardOrZone`
- `authorisingBody`, `evidenceRef`, `sourceName`, `sourceUrl` (`.gov.in`/`.nic.in`), `verifiedAt`
- `acceptedStreams`: subset of `['concrete', 'soil-sand', 'bricks-masonry', 'steel-wood-plastic']`
- Optional fields (`dropOffAddress`, `feeSchedule`, `operatingHours`, `pickupDeadline`, `contactChannel`) wrapped via `formatMaybeUnknown`

### 3. UserDisposalRecord (`chs_cd_debris_records_v1`)
Stored only in `localStorage` when explicit consent is enabled, registered in `STORAGE_INVENTORY_ALLOWLIST` in `src/services/sensitiveStorageGuardService.js`:
- `id`, `jurisdictionId`, `siteLabel`, `wardOrArea`, `wasteStream`, `quantityEstimate`, `disposalMode`, `facilityName`, `receiptRef`, `recordedDate`, `status`, `notes`, `createdAt`, `updatedAt`
- **Data minimisation**: No user name, phone number, email, Aadhaar, PAN, bank account, or street address fields exist. `containsSensitivePII()` rejects records containing sensitive patterns, and users can **Correct** (edit), **Delete** individual records, or **Delete all records / withdraw consent**.

## Automated Verification

```bash
npx vitest run src/services/constructionDebrisFinderService.test.js src/services/constructionDebrisStorage.test.js src/pages/ConstructionDebrisFinderPage.test.jsx src/services/sensitiveStorageGuardService.test.js
npm run lint
npm run lint:security
npm run contracts:check
npm run build
```

## Manual Verification Steps

1. Start the dev server (`npm run dev`) and open `/construction-debris`.
2. Switch between jurisdictions (e.g., National Baseline, Bengaluru BBMP, Other Municipality) and confirm official source links, verification dates, unknown parameter labels, and missing-information banners update accurately.
3. Open **Rules & Scale Check**: enter `25` tonnes/day and confirm the Bulk Generator Rule 4(3) Waste Management Plan requirement appears; switch storage location to footpath/drain and confirm the Rule 4(1) warning appears.
4. Open **Authorised Drop-Off Finder**: verify that when no verified facility evidence exists for a jurisdiction, an explicit empty state flags missing local information rather than inventing addresses or fees.
5. Open **Receipt & Complaint Guidance**: submit empty form to verify validation errors; try entering a 10-digit phone number to verify PII blocking; submit a clean landmark + issue description and confirm the read-only note and copy button work.
6. Open **My Disposal & Receipt Log**: enable consent, save a minimised log entry, click **Correct** to edit and save a change, click **Delete** to remove an entry, and toggle consent off to verify complete erasure from `localStorage`.
7. Resize viewport to mobile width (`<= 640px`) and verify responsive layout, readable text wrapping, and `44px+` touch targets.
