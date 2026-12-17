# Road Accident Victim Cashless Treatment Scheme Eligibility Explainer (`#3366`)

## Overview
- **Issue**: `#3366` — `[NSOC26][level2][feature] Road Accident Victim Cashless Treatment Scheme Eligibility Explainer`
- **Service Module**: `src/services/issue3366RoadAccidentCashlessTreatmentService.js`
- **Test Suite**: `src/services/issue3366RoadAccidentCashlessTreatmentService.test.js`

## Current MoRTH Scheme Notifications
1. **`S.O. 2015(E)` (May 5, 2025)**: Principal statutory notification under Section 162 read with Section 215(4) of the Motor Vehicles Act, 1988, rolling out the pan-India *Cashless Treatment of Road Accident Victims Scheme, 2025* effective **May 5, 2025** (`https://egazette.gov.in`, `https://morth.nic.in`).
2. **`S.O. 2489(E)` (June 4, 2025)**: Detailed Operational Guidelines & Standard Operating Procedures (SOPs) defining eDAR–TMS 2.0 integration, 24h/48h stabilization windows, police authentication, State Health Agency (SHA) claim verification, State Road Safety Council oversight, and Motor Vehicle Accident Fund (MVAF) settlement.
3. **`S.O. 952(E)` (February 19, 2026)**: Amendment notification formally naming and operationalizing the scheme as the **PM-RAHAT (Prime Minister – Road Accident Victims’ Hospitalisation and Assured Treatment) Scheme** (`https://egazette.gov.in`, `https://pib.gov.in`).
4. **Section 134A MV Act (Good Samaritan Rules)**: Statutory protection ensuring bystanders (*Rah-Veers*) who assist road-accident victims face no civil/criminal liability, police detention, or hospital billing demands (`https://indiacode.nic.in`).

## Jurisdiction, Effective Date & Scheme Limitations
- **Jurisdiction**: Pan-India across all States and Union Territories, covering any victim injured in an accident caused by the use of a motor vehicle on **any category of road** (National Highways, State Highways, urban, district, or rural roads).
- **Effective Date**: **May 5, 2025** pan-India (following 2024 pilot rollouts), with SOPs notified June 4, 2025 and PM-RAHAT amendment notified February 19, 2026.
- **Key Limitations**:
  - **Financial Cap**: Maximum **₹1,50,000 per victim per accident**.
  - **Duration Cap**: Maximum **7 days from the date of the accident** (whichever limit is reached first).
  - **24-Hour Admission Window**: First hospitalization must occur within **24 hours** of the accident.
  - **Motor-Vehicle & eDAR Requirement**: Requires motor-vehicle road-accident nexus and police authentication on **eDAR** for full cashless package continuation beyond stabilization.
  - **Designated vs. Non-Designated Hospitals**: Full 7-day / ₹1.5 lakh cashless packages apply at **designated hospitals** (AB PM-JAY / NHA TMS 2.0 empanelled); non-designated hospitals must provide immediate emergency stabilization and assist safe transfer.
  - **Precedence & Non-Replacement**: Takes precedence over other central/state health schemes for initial trauma care (no double billing), and never replaces immediate emergency care (`112`/`108`/`1033`) or long-term MACT / hit-and-run compensation claims.

## Hospital, Police, Family & SHA/MVAF Roles (Without Replacing Emergency Care)
- **Emergency-Care-First Safeguard (`assessEmergencyFirst`)**: Halts administrative checks whenever an active emergency is indicated so `112` / `108` / `1033` and Golden Hour medical care are never delayed.
- **Designated vs. Non-Designated Hospitals**: Designated hospitals register cases on NHA **TMS 2.0**, deliver assured stabilization (up to **24h** non-life-threatening / **48h** life-threatening) without advance cash deposits, provide up to ₹1.5 lakh / 7-day cashless care, and submit discharge claims to the SHA.
- **Jurisdictional Police (`eDAR`)**: Receive automated TMS 2.0 intimations on **eDAR**, authenticate accident & victim details digitally (target within **6 hours**), and classify vehicle insurance status (insured vs. uninsured/hit-and-run) without delaying hospital stabilization for paper FIRs.
- **State Health Agency (SHA) & MVAF**: SHA verifies discharge claims on TMS 2.0 and triggers reimbursement via the **Motor Vehicle Accident Fund (MVAF)** (funded by general insurers via General Insurance Council for insured vehicles and Central Government budget for uninsured / hit-and-run cases).
- **Victim & Family**: Focus on urgent care, confirm TMS 2.0 registration with the hospital desk, note TMS/eDAR references offline, refuse unlawful advance payment demands within scheme limits, and escalate denials on **14555** or CPGRAMS.

## Family Information Checklist & Verified Helplines
- **Family Checklist (`evaluateFamilyChecklist`, `buildPrintableFamilySummaryHtml`)**: 7-item local-only readiness checklist with automatic PII redaction (Aadhaar, PAN, DL, phone, email, bank account, OTP) and XSS-safe `[FILL OFFLINE]` printable reference sheet.
- **Verified Official Helplines & Portals**:
  - **112 (ERSS)**: `https://112.gov.in` — 24x7 unified Police, Fire & Ambulance dispatch
  - **108 (NHM / State EMS)**: `https://nhm.gov.in` — Free 24x7 trauma ambulance
  - **1033 (NHAI)**: `https://nhai.gov.in` — 24x7 National Highway accident trauma & patrol
  - **14555 (NHA Helpline)**: `https://nha.gov.in` — Designated hospital verification & cashless denial grievances
  - **15100 (NALSA)**: `https://nalsa.gov.in` — Free legal aid for MACT & hit-and-run compensation
  - **MoRTH / Parivahan eDAR / eGazette / PIB / CPGRAMS**: `https://morth.nic.in`, `https://parivahan.gov.in`, `https://egazette.gov.in`, `https://pib.gov.in`, `https://pgportal.gov.in`

## Verification
```bash
npx vitest run src/services/issue3366RoadAccidentCashlessTreatmentService.test.js
npx eslint src/services/issue3366RoadAccidentCashlessTreatmentService.js src/services/issue3366RoadAccidentCashlessTreatmentService.test.js
npx eslint -c eslint.security.config.js --max-warnings 0 src/services/issue3366RoadAccidentCashlessTreatmentService.js
npm run build
```
