# Biomedical-waste treatment facility authorization and public inspection-order explorer (#3200)

Route: `/learn/workspaces/biomedical-waste-facility-explorer`. Definition: `src/data/recordWorkspaces/biomedical-waste-facility-explorer.js`. Tests: `src/data/recordWorkspaceTests/biomedical-waste-facility-explorer.test.jsx`.

## Purpose and scope
General industrial pollution consent explorers cover Consent to Establish and Consent to Operate under the Water and Air Acts, not biomedical-waste treatment authorizations or Schedule-I colour-coded categories. This workspace lets residents and healthcare institutions index public State Pollution Control Board (SPCB) or Pollution Control Committee (PCC) biomedical-waste treatment facility records while preserving exact source wording and effective dates.

## Records
- **Treatment facility**: unique `facilityKey`, printed facility name, facility type (`cbwtf`, `captive`, `other`), SPCB/PCC name, district, and SPCB facility ID/site code. Same-name facilities are kept apart by `facilityKey`, district, and SPCB ID.
- **SPCB authorization version**: linked by `facilityKey`, authorization status (`granted`, `renewed`, `amended`, `suspended`, `refused`, `unverified`, `unavailable`), authorization number, version label, issue date, validity start and end dates, Schedule-I waste categories (`Yellow`, `Red`, `White`, `Blue`), exact copied source wording, page/schedule reference, extraction confidence (`exact`, `ocr`, `summary`), second-person OCR review check, and online check date.
- **Inspection, corrective, closure, or stay order**: linked by `facilityKey` (and optionally `linkedAuthNumber` / `targetOrderRef`), order kind (`inspection`, `showCause`, `corrective`, `closure`, `revocation`, `stay`, `appealDecision`), order/case reference, issuing authority (`spcb`, `cpcb`, `appellate`, `ngt`, `court`, `facility`), order date, effective date, stay-until date, compliance deadline, exact operative wording, OCR verification, and online check date.
- **Record correction request**: structured path for reporting wrong facility identity, merged same-name facilities, outdated authorizations, missing orders, or unreadable OCR scans to the SPCB/PCC, CPCB, PIO (RTI Act, 2005), or Appellate Authority, with a private note excluded from exported packets.

## What it works out
- **Facility identity**: keeps same-name facilities separate and flags conflicting districts or SPCB IDs entered under one `facilityKey`, as well as unlinked records.
- **Renewals, validity, and category changes**: orders authorization versions chronologically, checks validity end dates and renewal date gaps, refuses to guess when dates are missing, and highlights changes across Yellow, Red, White, and Blue permitted categories.
- **Linked orders and stays**: links inspection, show-cause, and closure directions to corrective actions, revocations, appeal/tribunal stays, and final appeal orders; flags expired stay-until dates and missing underlying orders without hiding the original direction wording.
- **Paper authorization vs. actual performance**: explicitly separates paper authorization validity from actual day-to-day operating performance and flags active authorizations alongside open inspection/closure orders.
- **OCR and stale records**: notes OCR extracts until checked by a second person, flags unreadable fields as gaps, notes personal summaries ("the original SPCB document decides"), and flags online records checked more than 180 days ago.
- **Privacy and sensitive operational records**: blocks personal identifiers (Aadhaar, PAN, phone, email, IFSC) at input, flags patient identifiers or hospital waste manifest / barcode log references if typed, excludes private notes from packets, and strips hidden EXIF/location metadata from attached photos.

## Sources (checked 2026-12-19)
- Ministry of Environment, Forest and Climate Change (`https://moef.gov.in/`): Bio-Medical Waste Management Rules, 2016 and Schedule-I categories.
- India Code (`https://indiacode.gov.in/`): Environment (Protection) Act, 1986.
- National Green Tribunal (`https://greentribunal.gov.in/`): appeals and stay orders on SPCB directions.

## Limits
The workspace does not read PDFs or perform OCR itself, does not certify facility compliance or operating performance, and has not been reviewed by a qualified environmental or legal practitioner. State-specific SPCB portal formats vary.
