# Civic Data Forensics Lab (Issue #3529)

## Overview
The **Civic Data Forensics Lab** is an educational evidence-literacy simulation mounted under `/learn/forensics-lab` and `/learn/forensics-lab/:slug`. Players investigate fictional civic claims by tracing them across gazette notices, municipal budgets, meeting minutes, and open datasets, comparing conflicting versions, flagging stale or unverified sources, calibrating confidence, and reviewing a full primary-source debrief.

- **Practice only & synthetic data:** All cases, municipalities, budgets, and document codes are invented. The simulation never requests real Aadhaar numbers, bank details, passwords, OTPs, or personal documents.
- **Educational non-inference:** Game scores measure evidence-tracing reasoning only and never infer any person's legal eligibility, risk, credibility, or scheme entitlement.
- **Routes & integration:**
  - Registry file: `src/learn/routes/forensics-lab.js` (automatically picked up by `src/learn/LearnRoutes.jsx` without editing `src/App.jsx`)
  - Navigation link: `src/components/Navbar.jsx` -> `/learn/forensics-lab`
  - Page & components: `src/pages/CivicDataForensicsLabPage.jsx`, `src/pages/CivicDataForensicsLabPage.css`, `src/components/forensics/`
  - Engine & storage: `src/services/civicForensicsLabService.js`, `src/services/civicForensicsStorage.js`

---

## Data Schemas

### Scenario Schema (`schemaVersion: "1.0.0"`)
Each scenario module in `src/data/civicForensics/<slug>.js` exports a default object with:

| Field | Type | Description |
| --- | --- | --- |
| `id` / `slug` | `string` | Hyphenated lowercase unique identifier (`[a-z0-9-]+`). |
| `issue` | `number` | Positive GitHub issue number. |
| `schemaVersion` | `string` | Engine contract version (currently `"1.0.0"`). |
| `dataVersion` | `string` | Scenario content revision (e.g. `"2026.12.1"`). |
| `status` | `string` | `"published"` (or `"unavailable"` / `"archived"`). |
| `title` / `summary` | `string` | Plain-text title and summary (no angle brackets). |
| `difficulty` | `string` | `"level2"` or `"level3"`. |
| `estimatedMinutes` | `number` | Estimated duration for player planning. |
| `jurisdiction` | `string` | Explicit fictional jurisdiction + disclaimer that real rules vary by State/ULB. |
| `effectiveDate` | `YYYY-MM-DD` | Effective date of the simulated policy/budget context. |
| `lastVerified` | `YYYY-MM-DD` | Last source-verification date. |
| `fictionalNotice` | `string` | Clear statement that all people, places, and records are fictional. |
| `educationalDisclaimer` | `string` | Explicit non-inference statement. |
| `claim` | `object` | `{ headline, quotedText, claimedSource, circulatedDate, channel, claimTags }`. |
| `records` | `Record[]` | At least 3 evidence records (`gazette`, `budget`, `minutes`, `dataset`, `secondary_claim`). |
| `stages` | `Stage[]` | At least 3 decision stages (supports deterministic `nextStageId` branching). |
| `debrief` | `object` | `{ summary, whyPrimarySourcesMatter[], keyTakeaways[], provenanceChecklist[] }`. |
| `officialReferences` | `OfficialReference[]` | Dated official portal references with `verificationStatus` (`verified` \| `stale` \| `unverified`). |

### Record Schema
- `id`: unique string within the scenario
- `recordType`: `'gazette' | 'budget' | 'minutes' | 'dataset' | 'secondary_claim'`
- `provenanceStatus`: `'primary_verified' | 'superseded' | 'draft_unverified' | 'stale' | 'secondary_unverified'`
- `title`, `documentCode`, `version`, `issuedBy`, `jurisdiction`, `issuedDate`, `effectiveDate`, `officialRefUrl` (`null` or `https://*.gov.in` / `*.nic.in`), `checksumOrRegistryId`, `summary`, `plainLanguageSummary`, `excerpt`, optional `dataRows`

### Stage, Option, and Hint Schemas
- **Stage**: `{ id, order, isRemedialBranch?, objective, stageType, prompt, plainLanguagePrompt, inspectableRecordIds[], options[], hints[] }`
  - `stageType`: `'triage_select' | 'version_compare' | 'cross_check' | 'verdict_synthesis'`
- **Option**: `{ id, label, plainLanguageLabel, isPreferred, points, confidenceDelta, nextStageId, feedback, plainLanguageFeedback, supportingRecordIds[], evidenceCitation }`
  - `nextStageId`: string ID of the next stage (allowing deterministic remedial or advanced branches) or `null` to complete the scenario and open the debrief.
- **Hint**: `{ id, tier, text, plainLanguageText, pointCost }` (`pointCost` applies only in Investigation mode; Practice mode is always 0 cost).

---

## Consent-Gated Storage & Data-Version Handling
- Progress is stored under allowlisted key `civicbridge_forensics_lab_v1` in `src/services/sensitiveStorageGuardService.js` and scoped by authenticated actor ID (`getCurrentActor()?.id || 'guest'`).
- **Explicit consent:** Nothing is written to `localStorage` until the player explicitly opts in. Players can reset scenario progress or withdraw consent and purge all stored lab data at any time.
- **Data-version handling (`migrateProgressPayload`):**
  - `schemaVersion: "0.9.0"` snapshots are automatically upcasted to `"1.0.0"`.
  - When a scenario's `dataVersion` increments, compatible stage/option snapshots are migrated forward; if stage or option IDs were removed/renamed, the engine marks the snapshot `incompatible_version` and resets cleanly with a user-visible notice instead of crashing.

---

## Content Authoring Workflow & Source-Review Process
1. **Drafting a fictional claim:** Choose a common civic-literacy misconception (e.g., retired budget heads, unadopted draft agendas, jurisdiction confusion) using invented cities, wards, and document codes.
2. **Authoring primary vs conflicting records:** Include at least one `primary_verified` record (gazette/budget/minutes/dataset) and at least one conflicting `superseded`, `draft_unverified`, `stale`, or `secondary_unverified` artifact so players practice provenance comparison.
3. **Plain-language parity:** Fill both standard and `plainLanguage*` fields on every record, stage, option, and hint.
4. **Source review & staleness checks:**
   - Every `verified` external reference must be `https://` on a `.gov.in` or `.nic.in` domain with `effectiveDate` and `checkedOn` (`YYYY-MM-DD`).
   - References older than `STALE_REFERENCE_DAYS` (`180` days) or explicitly marked `stale` / `unverified` are surfaced automatically in the UI via `summarizeSourceHealth`.
   - When updating a scenario, re-verify external links and bump `dataVersion` and `checkedOn`.

---

## How Contributors Can Add New Levels
1. Create a new scenario module at `src/data/civicForensics/<your-slug>.js` matching the schema above (use `ward-drain-desilting-claim.js` as a template).
2. `loadScenarios()` uses `import.meta.glob('../data/civicForensics/*.js', { eager: true })`, so your new scenario automatically appears at `/learn/forensics-lab` and `/learn/forensics-lab/<your-slug>`.
3. Run automated validation, unit tests, integration tests, and security lint:
   ```bash
   npx vitest run src/services/civicForensicsLabService.test.js src/services/civicForensicsStorage.test.js src/pages/CivicDataForensicsLabPage.test.jsx
   npx eslint -c eslint.security.config.js src/pages/CivicDataForensicsLabPage.jsx src/services/civicForensicsLabService.js src/services/civicForensicsStorage.js
   ```
4. `validateScenario` automatically runs against every published scenario file in `civicForensicsLabService.test.js` to verify schema completeness, non-cyclic branching, fictional notices, official URLs, absence of sensitive PII prompts, and absence of legal over-claims.
