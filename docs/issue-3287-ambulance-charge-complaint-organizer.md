# Ambulance Service Charge Disclosure and Response-Delay Complaint Organizer (`#3287`)

## Overview
- **Issue**: #3287 (`[NSOC26][level2][feature] Ambulance Service Charge Disclosure and Response-Delay Complaint Organizer`)
- **Domain**: `healthcare-emergency-grievance`
- **Service Module**: `src/services/issue3287AmbulanceComplaintOrganizerService.js`
- **Test Suite**: `src/services/issue3287AmbulanceComplaintOrganizerService.test.js`

## Emergency Helplines (Emergency Care First)
- **112 (ERSS)**: `https://112.gov.in` — Unified 24x7 Police, Fire & Ambulance helpline across India (last verified `2026-12-16`)
- **108 (NHM / State EMS)**: `https://nhm.gov.in` — Free 24x7 emergency trauma & critical medical ambulance (last verified `2026-12-16`)
- **102 (JSSK National Ambulance Service)**: `https://nhm.gov.in` — Free 24x7 maternal & sick-newborn transport (last verified `2026-12-16`)
- **1033 (NHAI Highway Helpline)**: `https://nhai.gov.in` — 24x7 National Highway accident & trauma ambulance (last verified `2026-12-16`)

## Official Health & Consumer Grievance Channels
- **National Health Mission (NHM) & MoHFW**: `https://nhm.gov.in`, `https://mohfw.gov.in` (last verified `2026-12-16`)
- **CPGRAMS (Public Grievance Escalation)**: `https://pgportal.gov.in` (last verified `2026-12-16`)
- **National Consumer Helpline (NCH)**: `https://consumerhelpline.gov.in` | Helpline: `1915` / `1800-11-4000` (last verified `2026-12-16`)
- **e-Daakhil (Consumer Disputes Redressal Commission)**: `https://edaakhil.nic.in` (last verified `2026-12-16`)
- **State Health Authorities & State Grievance Portals**: Mapped per state/UT (`UP`, `DL`, `MH`, `KA`, `TN`, `WB`, `GJ`, `RJ`, `BR`, `KL`, `MP`, plus `NATIONAL` fallback) via `locateStateComplaintChannels`.

## Key Capabilities & Acceptance Criteria
1. **Emergency-First Safeguard (`assessEmergencyFirst`)**: Displays `112`, `108`, `102`, and `1033` prominently across outputs and halts complaint organizing whenever an active emergency is indicated so emergency care is never delayed.
2. **Public vs. Private Ambulance Distinction (`distinguishAmbulanceService`)**: Separates free/notified public emergency response (`108` / `102` / `112` / Government Hospital / NHAI `1033`) from commercial private ambulance operators, clarifying fee entitlement, charge disclosure rules, and escalation paths.
3. **Optional Local Notes & Receipt References (`organizeAmbulanceComplaintPacket`, `exportLocalComplaintSummary`)**: Treats incident notes and receipt references as strictly optional and local-only (`remoteUploadEnabled: false`), blocks raw PII/clinical/file fields, and automatically redacts Aadhaar, PAN, phone, email, bank/card numbers, and OTP/secret tokens.
4. **Charge Comparison & Response-Delay Timeline (`compareQuotedVsBilledCharges`, `buildResponseTimeline`)**: Quantifies quoted vs. billed discrepancies, itemized surcharges, improper public-service cash demands, and chronological dispatch/arrival response delays.
5. **State Health & Consumer Grievance Routing (`locateStateComplaintChannels`)**: Links to the relevant state health authority, state grievance portal, CPGRAMS, NCH (`1915`), and e-Daakhil based on jurisdiction and service category.

## Verification
```bash
npx vitest run src/services/issue3287AmbulanceComplaintOrganizerService.test.js
```
