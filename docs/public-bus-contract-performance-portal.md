# Public Bus Service Contract Performance & Missed-Trip Evidence Portal (#3825)

## Overview
The Public Bus Service Contract Performance & Missed-Trip Evidence Portal (`/bus-contract-performance`) implements a jurisdiction-aware, non-inferential civic workflow that keeps dated official bus timetables and contract notices strictly separate from preliminary citizen missed-trip observations.

## Architecture & Modules
- **Domain Models (`src/data/busContractModels.js`)**: Reusable, frozen model constructors for `Geography`, `Authority`, `Category`, `EffectiveDates`, `SourceProvenance` (including `supersessionHistory`), `BusServiceContract`, and explicit status enums (`RECORD_VERIFICATION_STATUSES`, `OBSERVATION_STATUSES`, `REVIEW_QUEUE_STATUSES`, `REVIEW_ITEM_TYPES`).
- **Fixtures & Glossary (`src/data/busContractFixtures.js`)**: Realistic fixtures covering verified records (Delhi DTC), amended schedules with supersession history (Bengaluru BMTC), conflicting official notices (Mumbai BEST), stale records >180 days (Chennai MTC), and incomplete/unverified records with strictly `null` rule fields, plus contextual glossary terms and checklists.
- **Core Service (`src/services/busContractService.js`)**:
  - `lookupJurisdictionSchedules`: Jurisdiction-aware filtering and explicit `LOOKUP_FAILED` error recovery.
  - `inspectContractProvenance`: Checks valid `http`/`https` source URL, publication date, verification date, 180-day staleness threshold, source conflicts, amendments, and missing fields.
  - `recordMissedTripObservation`: Duplicate-resistant observation logging with deterministic fingerprinting and ±15-minute near-window corroboration clustering.
  - `buildAnonymisedServiceGapSummary` & `buildPrintableCaseSummary`: Generates anonymised route summaries and printable React/plain-text dossiers without personal data or legal conclusions.
  - `submitHumanReviewItem` & `decideHumanReviewItem`: Human-in-the-loop review queue for `source_correction`, `source_conflict`, `extracted_clause`, and `sensitive_submission`, backed by RBAC (`accessControl.js`) and append-only audit history.
  - `detectProhibitedBusPortalData`: Blocks passwords, JWT/API tokens, OTPs, phone numbers, emails, Aadhaar/PAN, pass IDs, and staff/driver names.
- **Consent-Gated Storage (`src/services/busContractStorage.js`)**: Registered in `STORAGE_INVENTORY_ALLOWLIST` (`chs_bus_contract_evidence_v1`) with `consentRequired: true` and `safeStorageWrite`.
- **Accessible UI (`src/pages/BusContractPerformancePortal.jsx`)**: 5-step guided workflow with plain-language toggle, low-bandwidth lite mode, contextual glossary dialog (`Escape` support), multilingual labels (`en`, `hi`, `bn`, `ta`), printable case preview (`@media print`, zero `document.write` or `dangerouslySetInnerHTML`), and keyboard/screen-reader landmarks.

## Non-Inference & Safety Guarantees
1. Missing fees, deadlines, penalty clauses, compensation entitlements, or schedule rules remain `null` and are displayed as unavailable — never invented or inferred.
2. Every displayed official rule links to a dated official source (`url`, `publishedAt`, `verifiedAt`) and preserves prior superseded versions.
3. Citizen observations remain visibly labeled as preliminary and separate from official records.
4. No login credentials or unnecessary sensitive personal identifiers are collected or stored.
