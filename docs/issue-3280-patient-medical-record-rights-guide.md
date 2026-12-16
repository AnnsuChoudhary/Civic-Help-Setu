# Patient Medical-Record Access, Copy and Correction Rights Guide (`#3280`)

## Overview
- **Issue**: #3280 (`[NSOC26][level2][feature] Patient Medical-Record Access, Copy and Correction Rights Guide`)
- **Domain**: `healthcare-patient-medical-record-rights`
- **Service Module**: `src/services/issue3280PatientMedicalRecordRightsService.js`
- **Test Suite**: `src/services/issue3280PatientMedicalRecordRightsService.test.js`

## Applicable Official Guidance & Portals
- **National Medical Commission (NMC — IMC Ethics Regulations, 2002)**: `https://www.nmc.org.in` (Rule 1.3.1: 3-year indoor record retention; Rule 1.3.2 & Appendix 3: 72-hour copy supply; Rule 7.14: medical confidentiality; last verified `2026-12-16`)
- **NHRC / MoHFW Charter of Patients’ Rights**: `https://nhrc.nic.in` | Helpline: `14433` (Right to Records and Reports & Right to Confidentiality; last verified `2026-12-16`)
- **MoHFW & Clinical Establishments Act, 2010**: `https://mohfw.gov.in` / `https://www.clinicalestablishments.gov.in` | Helplines: `1075` / `104` (last verified `2026-12-16`)
- **MeitY — Digital Personal Data Protection (DPDP) Act, 2023**: `https://www.meity.gov.in` (Sections 11, 12 & 13: Right to Access, Correction, Completion, Updating & Grievance Redressal; last verified `2026-12-16`)
- **Ayushman Bharat Digital Mission (ABDM / ABHA — Voluntary Consent)**: `https://abdm.gov.in` / `https://abha.abdm.gov.in` | Helpline: `14477` (last verified `2026-12-16`)
- **RTI Online (Government / Public Hospital Records Only)**: `https://rtionline.gov.in` (own record access when routine MRD channels fail; third-party health records remain protected under Section 8(1)(j); last verified `2026-12-16`)
- **CPGRAMS & National Consumer Helpline (Secondary Escalation)**: `https://pgportal.gov.in` / `https://consumerhelpline.gov.in` | Helpline: `1915` (last verified `2026-12-16`)

## Acceptance Criteria Implemented
1. **Patient / Representative Request Preparation & Identity Safeguards (`prepareRequesterIdentityGuide`)**: Covers self-requests, patient-authorized representatives, parents/legal guardians (minors or incapacitated patients), and legal heirs of deceased patients with minimum-necessary masked ID verification, scoped authorization letters, credential hygiene, and dated MRD receipts.
2. **Separation of Record Questions & Clinical-Establishment Complaints (`classifyRecordQuestion`, `evaluateFactualCorrectionScope`)**: Separately classifies **Access & Copy**, **Retention & Archival**, **Factual Correction** (dated addendum/erratum preserving audit trail vs. non-overwritable clinical opinion disputes), and **Disclosure & Confidentiality**, and cleanly distinguishes all of them from **Clinical-Establishment Complaint Workflows**.
3. **Hospital-Level Request Checklist & Official Guidance (`buildHospitalRequestChecklist`, `locateOfficialGuidanceAndDesks`)**: Provides a plain-language, screen-reader-cued hospital MRD checklist filtered by question type and requester role, alongside state-specific and `NATIONAL` escalation desks.
4. **Zero Public Uploads & Local-Only Notes (`inspectRecordPrivacyBoundaries`, `redactSensitiveMedicalAndPii`, `createLocalOnlyRecordNote`, `exportLocalOnlyGuidePacket`)**: Never uploads or exposes medical records publicly (`localOnlyNotes: true`, `remoteUploadEnabled: false`, `publicExposureAllowed: false`), blocks raw record attachments and PHI/PII fields, redacts accidental sensitive data in scratch notes, and generates offline `[FILL OFFLINE]` letter templates.

## Verification
```bash
npx vitest run src/services/issue3280PatientMedicalRecordRightsService.test.js
```
