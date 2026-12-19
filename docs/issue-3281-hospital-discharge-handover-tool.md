# Hospital Discharge-Summary Delay and Document-Handover Preparation Tool (`#3281`)

## Overview
- **Issue**: #3281 (`[NSOC26][level2][feature] Hospital Discharge-Summary Delay and Document-Handover Preparation Tool`)
- **Domain**: `healthcare-patient-rights-discharge-handover`
- **Service Module**: `src/services/issue3281HospitalDischargeHandoverService.js`
- **Test Suite**: `src/services/issue3281HospitalDischargeHandoverService.test.js`

## Verified Patient-Rights & Official Escalation Links
- **NHRC / MoHFW Charter of Patients’ Rights**: `https://nhrc.nic.in` | Helpline: `14433` (last verified `2026-12-16`)
- **Ministry of Health & Family Welfare (MoHFW) & Clinical Establishments Act, 2010**: `https://mohfw.gov.in` / `https://www.clinicalestablishments.gov.in` | Helplines: `1075` / `104` (last verified `2026-12-16`)
- **National Medical Commission (NMC — IMC Ethics Rule 1.3.2: 72h Discharge / 24h Emergency Record Supply)**: `https://www.nmc.org.in` (last verified `2026-12-16`)
- **Ayushman Bharat Digital Mission (ABDM / ABHA — Voluntary Consent-Based Sharing)**: `https://abdm.gov.in` / `https://abha.abdm.gov.in` (last verified `2026-12-16`)
- **Ayushman Bharat PM-JAY Discharge & Beneficiary Desk**: `https://pmjay.gov.in` | Helpline: `14555` (last verified `2026-12-16`)
- **IRDAI Bima Bharosa (Insurance / TPA Cashless Delay)**: `https://bimabharosa.irdai.gov.in` | Helpline: `155255` (last verified `2026-12-16`)
- **National Consumer Helpline (NCH) & e-Daakhil**: `https://consumerhelpline.gov.in` / `https://edaakhil.nic.in` | Helpline: `1915` (last verified `2026-12-16`)
- **CPGRAMS (Public Grievance Escalation)**: `https://pgportal.gov.in` (last verified `2026-12-16`)

## Key Capabilities & Acceptance Criteria
1. **Discharge Document Checklist (`buildDischargeDocumentChecklist`)**: Provides a local-only, plain-language checklist covering the signed discharge summary, lab/pathology/imaging reports, signed discharge prescription, specialist referral/follow-up notes, operative/implant stickers, itemized bills/receipts, TPA/PM-JAY claim kits, and MLC/vital-event slips with care-context filtering (`all`, `general_inpatient`, `surgical_or_implant`, `insured_or_pmjay`, `emergency_or_mlc`).
2. **Structured Request Note & Escalation Contact Checklist (`buildDischargeDocumentRequestNote`, `locateDischargeEscalationContacts`)**: Generates a formal, privacy-safe written handover request note with `[FILL OFFLINE]` placeholders and maps an ordered escalation ladder from Ward Sister/DMO -> Discharge Desk/MRD/PRO -> Medical Superintendent/GRO -> District CMO / Clinical Establishments Authority / State Medical Council / PM-JAY / IRDAI / NCH / NHRC / CPGRAMS across major Indian states with a `NATIONAL` fallback.
3. **Clinical Discharge Decision vs. Administrative Document Delay (`distinguishClinicalVsAdministrativeDelay`)**: Separates doctor-owned medical clearance decisions from post-clearance administrative typing, MRD, billing, or TPA delays, flags unlawful patient detention or bill-linked record withholding, and refuses clinical-advice queries (`createsClinicalAdvice: false`).
4. **Health Information Protection (`inspectClinicalAndPrivacyBoundaries`, `redactSensitiveHealthAndPII`)**: Operates strictly locally in memory (`localOnly: true`, `remoteUploadEnabled: false`), blocks sensitive health/PII fields (`patientName`, `uhid`, `mrn`, `diagnosis`, `labValues`, `medications`, `aadhaar`, etc.), and redacts accidental PII/PHI/credentials in optional local notes.

## Verification
```bash
npx vitest run src/services/issue3281HospitalDischargeHandoverService.test.js
```
