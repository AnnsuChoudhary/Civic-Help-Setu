# Public Park Equipment Repair and Inspection History Board (#3599)

## Overview
A lightweight reporting and transparency board for broken or unsafe equipment in public parks.

- **Routes**: `/park-equipment-repair`, `/park-equipment-board`
- **Page & Styles**: `src/pages/ParkEquipmentRepairBoard.jsx`, `src/pages/ParkEquipmentRepairBoard.css`
- **Domain Service**: `src/services/parkEquipmentRepairService.js`
- **Storage Adapter**: `src/services/parkEquipmentRepairStorage.js`
- **Tests**:
  - `src/services/parkEquipmentRepairService.test.js`
  - `src/pages/ParkEquipmentRepairBoard.test.jsx`

## Data Sources
1. **Park Directory & Official Maintenance Contacts**:
   - Reuses `PUBLIC_PARKS_DIRECTORY` from `src/data/publicParksDirectoryData.js` (park names, wards, addresses, timings, maintenance authority names, officer contacts, and inspection cycles).
2. **Official Portals, Park Rules & Provenance**:
   - `getParkCatalog` in `src/services/parkEquipmentRepairService.js` pairs directory parks with official municipal portal links (`horticulture.karnataka.gov.in`, `bbmp.gov.in`, `ndmc.gov.in`), park safety rules, and provenance metadata evaluated via `verifyParkSourceProvenance` from `src/services/parkMaintenanceScheduleService.js` (`verified` vs. `unverified` placeholder status).
3. **Seeded Baseline Reports & Authority Inspection History**:
   - `getSeedBoardState` provides synthetic baseline records demonstrating all three repair states (`reported`, `acknowledged`, `verified_repaired`) plus both published inspection history entries (`park_ka_blr_001`, `park_ka_blr_002`) and an unpublished inspection state (`park_dl_nd_001`).
   - Local updates are persisted under the allowlisted key `civicbridge_park_equipment_repair_v1` in `STORAGE_INVENTORY_ALLOWLIST` (`src/services/sensitiveStorageGuardService.js`).

## Privacy Boundaries
- **No Child Images or File Uploads**:
  - `ParkEquipmentRepairBoard.jsx` intentionally provides zero `<input type="file">` controls and zero image/media inputs.
  - `assertNoChildImagesOrPii` rejects forbidden image/photo keys (`photo`, `image`, `childImage`, `base64`, `attachment`, etc.), `data:image/*` base64 payloads, and image filenames (`*.jpg`, `*.png`, etc.) in text fields.
- **No Personal Information (Zero PII)**:
  - No fields exist for reporter names, child names, child ages, school names, phone numbers, emails, Aadhaar, PAN, or home addresses.
  - Every submission, correction, status transition, and inspection record is checked with `inspectStringForPII` (`src/services/piiLeakageGuardService.js`), `validateParkZeroPii` (`src/services/parkMaintenanceScheduleService.js`), and child-identifying text guards.
- **Active Emergency Redirect**:
  - Text describing an active injury or medical emergency (e.g., `bleeding`, `unconscious`, `electrocuted`, `child got hurt`) is rejected with `EMERGENCY_REDIRECT` and is never stored; visitors are directed to call `112` or local emergency services immediately.
- **Child Safety Instruction**:
  - The board permanently displays `CHILD_SAFETY_INSTRUCTION` instructing visitors to keep children away from visibly unsafe, broken, sharp, rusted, or cordoned-off equipment until the authority marks it `Verified Repaired`.

## Repair State Machine & Auditability
- **Statuses**:
  - `reported` (`Reported`): Initial citizen observation with immutable `createdAt` timestamp.
  - `acknowledged` (`Acknowledged`): Authority confirmed defect and scheduled cordoning/repair (`acknowledgedAt`).
  - `verified_repaired` (`Verified Repaired`): Authority completed repair and post-repair safety check with a required `inspectionRef` (`verifiedRepairedAt`).
- **Valid Transitions**:
  - Only `reported -> acknowledged -> verified_repaired` transitions are allowed (`STATUS_TRANSITIONS`). Skipping `acknowledged` or reversing `verified_repaired` throws `ParkEquipmentError` (`INVALID_TRANSITION`).
- **Timestamped Corrections**:
  - Reports in `reported` or `acknowledged` states can be corrected via `correctEquipmentReport`, preserving `createdAt`, updating `updatedAt`, incrementing `correctionCount`, and appending field-level diffs and reasons to `revisionHistory`.
  - Reports in `verified_repaired` state are locked (`INVALID_CORRECTION_STATE`) to preserve post-repair audit integrity.

## Failure States
1. **Validation & Privacy Rejection (`VALIDATION_ERROR`, `PRIVACY_VIOLATION`, `EMERGENCY_REDIRECT`)**:
   - Missing/invalid park, unsupported equipment category, short defect description (< 8 chars), invalid or future calendar dates, PII, or image references throw typed `ParkEquipmentError` errors rendered in an accessible `role="alert"` banner without mutating saved state.
2. **Invalid State Transition or Locked Correction (`INVALID_TRANSITION`, `INVALID_CORRECTION_STATE`)**:
   - Attempted status skips, backwards transitions, missing `inspectionRef` on `verified_repaired`, or edits to `verified_repaired` records are blocked with explicit explanations.
3. **Unpublished Authority Inspection History**:
   - When an authority has not published inspection records for a park/filter, the board explicitly displays an empty state rather than fabricating inspection entries.
4. **Offline Mode**:
   - Listening to browser `online`/`offline` events displays an accessible `role="status"` offline banner while keeping cached local reports, park contacts, and inspection logs readable.
5. **Corrupt or Unavailable Browser Storage**:
   - `loadParkEquipmentBoardState` catches JSON parse/storage errors, surfaces a `storageWarning` alert banner, and falls back cleanly to verified baseline records (`migrateBoardState`) or in-memory fallback.
