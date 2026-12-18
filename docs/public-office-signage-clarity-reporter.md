# Public Office Signage and Counter-Direction Clarity Reporter (Issue #3621)

Route: `/office-signage-reporter`

## Overview
The **Public Office Signage and Counter-Direction Clarity Reporter** enables residents and visitors to report missing, contradictory, unreadable, or inaccessible directional and counter signage inside public service buildings—while strictly avoiding collection of visitor case details or personal identifiers.

Key capabilities:
- Capture **building**, **floor**, **counter/zone**, and **issue category** (`missing`, `contradictory`, `unreadable`, `inaccessible`).
- Conduct structured **multilingual**, **high-contrast** (including deterministic WCAG 2.1 luminance ratio calculation), and **accessible signage** checks (`pass` / `fail` / `unknown`).
- Display **jurisdiction**, **official sources**, and **verification dates** for directory buildings (with stale-verification flags after 180 days) and explicitly label missing metadata as **Unknown** without fabricating fees, deadlines, contacts, or legal mandates.
- Route privacy-minimized reports to **Building Administration** (verified desk metadata or explicit manual desk routing when contacts are unknown) and export/copy a plain-text routing slip.
- Track correction lifecycle (`submitted`, `routed_to_admin`, `acknowledged`, `correction_in_progress`, `resolved`, `cannot_verify`) and support visitor **correction** and **deletion** (individual or full erasure) of stored records.

---

## Setup

No new environment variables, backend services, or dependencies are required.

1. Run the frontend route locally with Vite:
   ```bash
   npm run dev
   ```
2. Navigate to `/office-signage-reporter`.
3. Public building directory records are derived from `src/data/locationOffices.js` (`CIVIC_OFFICES`).
4. Visitor-created reports stay on-device in `localStorage` under the key `civicbridge_signage_clarity_reports_v1` (with an in-memory fallback if storage is blocked).

---

## Architecture & Files

| File | Responsibility |
| --- | --- |
| `src/services/signageClarityReporterService.js` | Pure domain engine: building directory normalization, WCAG contrast math, personal/case-detail detection, validation & sanitization, severity scoring, building admin routing, visitor correction, and status transitions. |
| `src/services/signageClarityReporterStorage.js` | Safe on-device `localStorage` persistence under `civicbridge_signage_clarity_reports_v1`, corrupt-JSON error handling, privacy check before write, individual deletion, and full erasure. |
| `src/pages/SignageClarityReporterPage.jsx` + `.css` | Responsive, accessible UI with loading, error/retry, empty, and validation states; building provenance & official reference cards; contrast checker; correction editor; deletion controls; and Building Admin Review Mode. |
| `src/App.jsx` | Registers lazy route `/office-signage-reporter`. |
| `src/utils/diagnostics.js` | Adds `/office-signage-reporter` to `ROUTE_PATTERNS`. |

---

## Data Model

### Building Directory Record (`buildBuildingDirectory`)
- `id`: unique building identifier (`string`)
- `name`, `officeType`, `jurisdiction`, `state`, `district`, `address`
- `adminOffice`: `{ unitName, phone, email, portalUrl, routingMethod }` (`null` for unrecorded contacts, labelled `"Unknown"` in UI)
- `officialSource`: `{ verifiedBy, verificationDate, sourceUrl, isStale, sourceKind }`
- `signageBaseline`: `{ supportedLanguages, brailleSignage, tactilePaving }` (`'present' | 'absent' | 'unknown'`)

### Signage Report Record (`createSignageReport`)
- `schemaVersion`: `1`
- `id` / `trackingCode`: anonymous `SGN-XXXXXX` code
- `buildingId`, `buildingName`, `jurisdiction`, `floor`, `counterOrZone`
- `issueType`: `'missing' | 'contradictory' | 'unreadable' | 'inaccessible'`
- `description`: sanitized factual signage note (10–400 chars, HTML stripped, personal/case details rejected)
- `signLanguageObserved`, `expectedLanguage`
- `checks`: grouped `{ multilingual, highContrast, accessible }` map of `'pass' | 'fail' | 'unknown'`
- `contrastSample`: optional `{ foregroundHex, backgroundHex, status, ratio, rating, summary }`
- `severity`: `{ priority: 'high' | 'medium' | 'low', reason, failedCount, unknownCount, dimensionsFlagged }`
- `routing`: `{ buildingId, buildingName, jurisdiction, targetUnit, contactEmail, contactPhone, portalUrl, routingMode, verificationDate, officialSourceUrl, isSourceStale, visitorDataIncluded: false, disclaimer }`
- `status`: `'submitted' | 'routed_to_admin' | 'acknowledged' | 'correction_in_progress' | 'resolved' | 'cannot_verify'`
- `correctionVerificationDate`: `YYYY-MM-DD` (set when marked `resolved`)
- `history`: chronological list of `{ at, status, actorRole, note }`

---

## Privacy & Data Minimization Guardrails
- `detectPersonalOrCaseDetails` and `validateSignageReport` actively reject emails, phone numbers, 12-digit Aadhaar-like numbers, PAN numbers, case/application/token IDs, and personal case narratives across both visitor inputs and admin status notes.
- Storage writes re-run the privacy check (`saveSignageReports`) before writing to `localStorage`.
- Visitors can edit/correct any stored report or delete individual records / all stored records from the browser at any time.

---

## Automated Tests

Run the automated test suite for this feature:
```bash
npx vitest run src/services/signageClarityReporterService.test.js src/services/signageClarityReporterStorage.test.js src/pages/SignageClarityReporterPage.test.jsx
```

---

## Manual Verification Steps

1. **Open the page**: Start `npm run dev` and visit `/office-signage-reporter`.
2. **Verify provenance & unknown labelling**:
   - Select **District Magistrate Office - South Delhi** and confirm Jurisdiction, Verified By, Verification Date, and Official Source URL render.
   - Select **UIDAI Aadhaar Seva Kendra (ASK) - Connaught Place** or **Other unlisted public building** and verify missing verification dates or contacts are explicitly labelled **Unknown**.
3. **Verify privacy & validation**:
   - Enter an application ID (e.g. `SRV-123456`) or phone number in the description and submit; confirm submission is blocked with a validation summary and inline error explaining personal/case details are not allowed.
4. **Verify checks & contrast calculator**:
   - Toggle multilingual, high-contrast, and accessible checks (`Pass` / `Fail` / `Unknown`).
   - Enter `#94A3B8` (text) and `#FFFFFF` (background) in the Optional Colour Contrast Check and confirm it reports `< 4.5:1` (`Low contrast`). Change text colour to `#111827` and confirm `High contrast (AAA >= 7:1)`.
5. **Submit, route, correct, and delete**:
   - Submit a valid factual report (no personal/case details). Confirm a `SGN-...` report appears in **Stored Reports & Correction Tracker** with Building Administration routing details.
   - Click **Copy Routing Slip** or **Download (.txt)** and confirm `Visitor Case Details Collected: None`.
   - Click **Correct Report**, edit the counter/description, and click **Save Correction**; verify the change persists after refreshing the page.
   - Toggle **Building Admin Review Mode**, advance status to `Acknowledged` / `Corrected & Verified` with a factual note, and verify the status history updates.
   - Test **Delete** on a single report and **Delete All My Stored Records**; refresh the page and confirm the records are gone.
6. **Responsive & keyboard check**:
   - Resize viewport to mobile (`375px`) and verify the layout stacks into a single column without horizontal overflow, and all controls are reachable via `Tab` with visible focus outlines.
