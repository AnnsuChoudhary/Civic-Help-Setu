# Municipal House-Number Assignment and Official Address-Correction Service Navigator (#3197)

Route: `/learn/workspaces/municipal-house-number-address-correction`. Definition: `src/data/recordWorkspaces/municipal-house-number-address-correction.js`. Tests: `src/data/recordWorkspaceTests/municipal-house-number-address-correction.test.jsx`.

## Purpose and scope
Residents often need an official municipal door or house number for utility connections, emergency access, or property records, or need to resolve duplicate, misspelled, or missing addresses after ward delimitation. Existing ward-boundary lookup and property-tax calculation tools do not explain how municipal door-number assignment works or how it differs from property-tax IDs and postal PINs.

This workspace provides a local-body-specific guide and private record organizer for:
1. Identifying the responsible municipal wing (Revenue/Assessment, Town Planning, Cantonment Board, or Gram Panchayat) and official application route (`municipalPortal`, `municipal_ward_counter`, `joint_property_assessment`, or State ULB portal).
2. Distinguishing **Municipal House / Door Numbers**, **Property Identifiers** (`PTIN` / `UPIC` / Assessment / Khata / Survey No.), and **Postal Addresses** (`India Post` PIN / delivery locality).
3. Preparing a supporting records checklist **without uploading identity documents** (Aadhaar, PAN, Voter ID, Passport, or phone numbers).
4. Tracking user-held application/diary references, field-inspection memos, explicit status transitions, and SLA timelines.
5. Avoiding public residential address disclosure or private home geolocation.

## Domain schema and records
- **Local-body & ward rule (`localBodyRule`)**: local body name, body type (`municipal_corp`, `municipality`, `cantonment`, `gram_panchayat`, `development_handoff`), State/UT, ward name/number, LGD code, responsible department, official application route, circular reference, `validFrom` / `validTo` boundary dates, official URL, and online `checkedOn` date. Supports side-by-side comparison.
- **Municipal house-number record (`houseNumberRecord`)**: `recordKey`, local body, ward, municipal `houseNumber`, `streetName`, adjacent numbers, postal locality, 6-digit India Post `pinCode`, `propertyIdKind` & `propertyIdentifier`, `numberingStatus` (`assigned_verified`, `provisional`, `missing_unassigned`, `duplicate_conflict`, `renumbered_delimitation`, `street_mismatch`, `unverified`), `issuingDepartment`, `sourceRef`, `assignedOn`, `validUntil`, `checkedOn`, and `privateNote` (excluded from packets). Supports side-by-side comparison.
- **Application & inspection tracker (`addressApplication`)**: `recordKey`, `requestKind` (`new_assignment`, `street_correction`, `duplicate_resolution`, `ward_reassignment`, `missing_register_entry`), `applicationRef`, `inspectionRef`, `departmentName`, `submissionRoute`, `previousStatus` & `currentStatus` validated against `ALLOWED_APPLICATION_TRANSITIONS`, `verificationStatus` (`official_portal_verified`, `counter_receipt_held`, `unverified_oral`, `conflicting_status`), `submittedOn`, `inspectionScheduledOn`, `inspectionCompletedOn`, `expectedSlaDays`, `decisionOrderDate`, `outcomeRef`, `checkedOn`, and `privateNote`. Supports side-by-side comparison.
- **Street-naming or delimitation notice (`streetNoticeExtract`)**: `docLabel`, `noticeKind`, `publicationDate`, `effectiveDate`, `expiryDate`, `page`, `verbatimText`, `confidence` (`exact`, `typed`, `summary`), `reviewed` (`yes`/`no`), and `checkedOn`.

## What the domain engine checks
- **Ward boundary changes (`wardBoundaryChangeFindings`)**: resolves which ward boundary applies on a date (`wardOnDate`), detects boundary transitions, overlapping/undated boundaries, expired boundaries, and records dated outside active ward periods.
- **Address normalization & duplicate numbering (`normalizeAddressText`, `normalizeHouseNumber`, `detectDuplicateNumbering`)**: normalizes street abbreviations (`Rd.`, `St.`, `Ln.`, `Sec.`, `Col.`, `No.`) and door-number prefixes (`H.No.`, `Door No.`) while preserving sub-divisions (`/A`, `/1`, `-B`). Flags duplicate normalized house numbers on the same street across distinct property IDs or keys, parent-vs-sub-unit ambiguity (`14` vs `14/A`), and conflicting entries under the same `recordKey`.
- **Identifier separation & lifecycle (`addressDistinctionAndLifecycleFindings`)**: flags records carrying only a property tax / survey ID or postal PIN without an assigned municipal door number, validates 6-digit Indian PIN codes, separates unverified secondary notes from municipal registers, flags inverted/expired dates, and checks 180-day online freshness (`FRESH_DAYS`).
- **Application transitions & SLA tracking (`applicationTrackingFindings`)**: enforces `ALLOWED_APPLICATION_TRANSITIONS`, requires diary/inspection/allotment references at corresponding stages, detects conflicting portal/receipt status and inverted dates, and computes elapsed days against `expectedSlaDays`.
- **Privacy & non-geolocation (`detectSensitiveHomeExposure`, `buildPrivacySafeSummary`)**: blocks Aadhaar, PAN, phone, email, and IFSC at field parsing; flags Voter ID/Passport/Driving Licence/OTP/password references and home latitude/longitude coordinates (`6..38 N, 68..98 E`); strips EXIF/GPS metadata from optional photos in memory; omits `privateNote` from exported packets; and provides a redacted ward-level public summary.

## Configuration, fixtures, and limitations
- **Fixtures**: All records in `ws.example` and tests are clearly marked synthetic fixtures (`Example Municipal Corporation (Test Fixture)`, `PTIN-FIXTURE-401`, `FIXTURE-LGD-*`) and must never be treated as verified public records.
- **Local-only storage**: Persistence is `device` (browser `localStorage`, off by default). No residential address submission or private location is transmitted or published to any server.
- **Limitations**: State-specific municipal bylaws, application fees, and ward boundary maps vary across Urban Local Bodies and Gram Panchayats and are not fetched live. A qualified municipal official or legal-aid clinic has not reviewed this workspace.

## Sources (checked 2026-12-23)
- Local Government Directory (`https://lgdirectory.gov.in/`): official ULB, panchayat, and ward codes and delimitation directories.
- Ministry of Housing and Urban Affairs (`https://mohua.gov.in/`): urban local body property and GIS addressing frameworks.
- Department of Posts (`https://www.indiapost.gov.in/`): official PIN code directory and postal delivery standards.
- India Code (`https://indiacode.gov.in/`): Central and State Municipal and Panchayati Raj Acts.
- CPGRAMS (`https://pgportal.gov.in/`): public grievance escalation portal.

## Verification & manual QA steps
### Automated tests
```bash
npx vitest run \
  src/data/recordWorkspaceTests/allWorkspaces.test.js \
  src/data/recordWorkspaceTests/municipal-house-number-address-correction.test.jsx \
  src/services/recordWorkspaceService.test.js \
  src/pages/RecordWorkspacePage.test.jsx
```

### Manual QA (Desktop, Mobile, and Assistive Technology)
1. **Desktop & Mobile Responsive Check**: Open `/learn/workspaces/municipal-house-number-address-correction` at `1280px` desktop and `375px` mobile widths. Verify zero horizontal overflow, readable wrapped checklists, and clean rendering of the 3-question route navigator.
2. **Keyboard & Screen Reader**: Navigate using `Tab`, `Shift+Tab`, `Space`, and `Enter` through the routing radio groups, checklist checkboxes, "Add" record forms, `role="alert"` error summary, and `aria-live="polite"` findings region.
3. **Privacy & Printable Checklist**: Confirm entering a phone number, Aadhaar, or home lat/lng coordinate triggers a rejection or privacy warning, load the invented example, verify the printable/downloadable packet (`Show printable packet` / `Download packet (.txt)`) excludes `privateNote`, and confirm "Erase everything on this page" clears state.
