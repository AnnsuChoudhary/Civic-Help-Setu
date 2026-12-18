# Municipal Public Bench and Rest-Point Accessibility Inventory (#3610)

## Overview
The Municipal Public Bench and Rest-Point Accessibility Inventory provides residents, caregivers, seniors, and accessibility advocates with a privacy-conscious public walking-corridor inventory along civic corridors.

- **Route**: `/bench-inventory` (alias `/rest-points`)
- **UI Workspace**: `src/pages/BenchRestPointInventoryWorkspace.jsx` (`src/pages/BenchRestPointInventoryWorkspace.css`)
- **Domain Service**: `src/services/benchRestPointService.js`
- **Seed Fixtures**: `src/data/benchRestPointSeed.js`

## Setup
1. Install dependencies from the repository root:
   ```bash
   npm ci
   ```
2. Start the local Vite development server:
   ```bash
   npm run dev
   ```
3. Navigate to `/bench-inventory` or `/rest-points`.

## Data Model
### Public Rest-Point Record
Only public municipal / civic-corridor seating (`public_municipal`, `public_transit_corridor`, `public_park_perimeter`, `public_health_corridor`) is allowed. Private seating (`private`, `private_cafe`, `private_shopfront`, `commercial_paid`, `gated_residential`, `private_mall`, or private-seating text markers) is rejected at validation and filtered out of inventory listings.

Key fields:
- `id`: Stable string identifier.
- `ward`: Municipal ward label.
- `corridorName`: Walking corridor name.
- `landmark`: Public footpath / transit / civic landmark description.
- `jurisdiction`: Responsible municipal body (defaults to `Unknown / Unverified jurisdiction` when absent).
- `ownershipType`: Public ownership category.
- `seatingCondition`: `good | fair | damaged | missing | unknown`.
- `shadeStatus`: `full_shade | partial_shade | unshaded | unknown`.
- `stepFreeApproach`: `step_free | partial_barrier | not_step_free | unknown`.
- `officialSourceLabel` & `officialSourceUrl`: Validated `http://` / `https://` source URL or explicitly labelled `Unverified — no official source recorded`.
- `verificationDate`: `YYYY-MM-DD` date or `null` (`Unverified — no verification date recorded`).
- `confidenceLevel`: `high | medium | low | unverified` derived deterministically from official source presence, verification freshness (`<= 90` days vs stale `> 90` days), and field completeness.

### Defect Report Record
- `id`, `restPointId`, `ward`, `corridorName`
- `category`: `broken_seating | missing_support | shade_loss | approach_blocked | waterlogging_hazard | sharp_hazard | seating_removed`
- `severity`: `low | medium | high`
- `observedCondition`, `observedShade`, `observedStepFree`
- `description`: Sanitized plain text without personal data.
- `status`: `reported_unverified` (never claims official inspection or fabricated repair SLAs).

## Privacy & Non-Fabrication Safeguards
- **Personal Data Minimization**: No personal names, phone numbers, email addresses, Aadhaar numbers, PANs, or home addresses are collected. `detectSensitivePII` rejects submissions containing Aadhaar, PAN, phone, email, or bank/account patterns.
- **Correction & Deletion**: Locally stored user observations and defect reports are saved under `civic_bench_inventory_user_data_v1` (registered in `src/services/privacyConsentService.js` and `docs/DATA_RETENTION.md`). Users can edit/correct individual records, delete individual records, or purge all locally stored observations and reports in one click.
- **Ward-Level Exports**: CSV and JSON ward summaries aggregate anonymized public infrastructure counts only and apply CSV formula-injection neutralization (`=`, `+`, `-`, `@`, tab, CR).
- **No Fabricated Claims**: Built-in entries are clearly marked as sample synthetic data; unknown/unverified fields are explicitly labelled; no fees, deadlines, helpline numbers, or legal mandates are fabricated.

## Verification Steps
1. **Automated Unit & UI Tests**:
   ```bash
   npx vitest run src/services/benchRestPointService.test.js src/pages/BenchRestPointInventoryWorkspace.test.jsx
   ```
2. **Contract, Privacy & Route Integrity Checks**:
   ```bash
   npx vitest run src/utils/diagnostics.test.js src/services/privacyConsentService.test.js
   npm run lint:security
   npm run build
   ```
3. **Manual Verification Checklist**:
   - Visit `/bench-inventory` and confirm the transparency/sample-data notice and public-only scope banner are visible.
   - Verify filters (ward, search query, condition, shade, step-free, confidence) and test the empty state + Reset filters action.
   - Toggle between Cards view and Accessible table view using keyboard navigation (`Tab`, `Enter`, `Space`) and inspect focus outlines.
   - Submit a private seating entry (e.g., `"Private shopfront seating"`) and confirm it is rejected with an inline error alert.
   - Submit a valid public corridor observation and a defect report; confirm both appear under **My locally stored observations & defect reports**; correct an entry, delete an entry, and test **Delete all my local reports and observations**.
   - Click **Export ward summary (CSV)** and **Export ward summary (JSON)** and verify anonymized ward counts appear in the preview and downloaded file.
