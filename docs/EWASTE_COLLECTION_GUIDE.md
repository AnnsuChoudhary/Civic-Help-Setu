# Public E-Waste Collection Point Verification and Safe Handover Guide (#3602)

Route: `/ewaste-collection`

## Files
- Data: `src/data/ewasteCollectionPoints.js`
- Service & Validation: `src/services/ewasteCollectionService.js`
- Page & Styles: `src/pages/EwasteCollectionGuidePage.jsx`, `src/pages/EwasteCollectionGuidePage.css`
- Route Registration: `src/App.jsx` (`/ewaste-collection`)
- Tests: `src/services/ewasteCollectionService.test.js`, `src/pages/EwasteCollectionGuidePage.test.jsx`

## Data Sources & Authorisation Evidence Rules
- **Authorised Directory Sources**: Directory entries link to official Indian regulatory and producer take-back portals (`.gov.in` / `.nic.in`), including the Central Pollution Control Board (`https://cpcb.nic.in/e-waste/`), state Pollution Control Boards (DPCC, MPCB, KSPCB, TNPCB), MeitY EPR guidance (`https://www.meity.gov.in/`), and CPGRAMS (`https://pgportal.gov.in/`).
- **Mandatory Display Fields**: Every directory card renders its source (`sourceName` and `sourceUrl`) and formatted `lastChecked` date alongside its freshness classification (`fresh` ≤ 90 days, `aging` 91–180 days, `stale` > 180 days).
- **No Authorisation Without Evidence**: `validateCollectionPoint` and `buildCollectionDirectory` refuse to mark any collection point as authorised unless it has:
  1. A valid `https://` official `.gov.in` or `.nic.in` `sourceUrl` and `sourceName`.
  2. A concrete `evidenceReference` (≥ 6 chars) and `evidenceType` with `evidenceVerified === true`.
  3. A valid, non-future `lastChecked` calendar date (`YYYY-MM-DD`).
  Any entry lacking any of these—even if `claimedAuthorised: true`—is downgraded to `unverified` (`Unverified — No Evidence`), and its missing evidence reasons are shown explicitly.

## Privacy Boundaries
- **No Device Content Upload**: The guide contains zero `<input type="file">` controls and rejects any programmatic payload containing `files`, `fileData`, or `deviceContents`. Data wiping and backup steps happen strictly on the resident's own device.
- **No Sensitive Personal Identifiers**: `containsSensitiveIdentifier` blocks Aadhaar-like 12-digit numbers, PAN, phone numbers, email addresses, 10+ digit IMEI/serial numbers, and secret tokens in both the optional handover receipt record and the unverified dumping / misleading claim report builder.
- **Local / In-Memory State**:
  - Handover receipt records and unverified dumping / misleading claim report drafts remain in browser memory only and are never transmitted to any server.
  - The handover checklist reuses `src/components/Checklist.jsx` (`checklistId="ewaste-handover-checklist"`), which stores only ticked item labels locally under `civicbridge_checklists` (guarded by `src/services/checklistStorage.js`).

## Failure States & Recovery
- **Malformed Directory Records**: Records missing required structural fields (`id`, `name`, `optionType`, `city`) are placed in `rejected` and counted non-blockingly in the UI without crashing the directory.
- **Missing Evidence / Unverified Entries**: Entries without verified official source evidence are isolated into `unverified` and clearly labeled as lacking verified authorisation evidence.
- **Stale or Invalid `lastChecked` Dates**: Records older than 180 days trigger a non-blocking re-check notice; future-dated or invalid dates fail verification and prevent authorised classification.
- **Empty Search / Filter Results**: Displays a clear `role="status"` message with a one-click **Reset filters** action.
- **Validation & PII Rejection**: Receipt and report forms validate inputs client-side, announce errors via `role="alert"`, and refuse sensitive identifiers before generating summaries.
- **Clipboard Unavailable**: If `navigator.clipboard.writeText` is missing or rejects, the UI keeps the read-only summary textarea visible and announces a manual copy fallback via `role="status"`.

## Verification
Run the unit, page, accessibility, and lint checks:
```bash
npx vitest run src/services/ewasteCollectionService.test.js src/pages/EwasteCollectionGuidePage.test.jsx
npm run lint
npm run lint:security
npm run build
```
