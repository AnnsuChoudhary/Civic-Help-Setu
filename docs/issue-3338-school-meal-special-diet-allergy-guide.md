# School Meal Special-Diet and Food-Allergy Accommodation Request Guide (`#3338`)

## Overview
- **Issue**: `#3338` — `[NSOC26][level2][feature] School Meal Special-Diet and Food-Allergy Accommodation Request Guide`
- **Domain**: `school-meal-dietary-accommodation`
- **Service Module**: [`src/services/issue3338SchoolMealSpecialDietAllergyGuideService.js`](../src/services/issue3338SchoolMealSpecialDietAllergyGuideService.js)
- **Test Suite**: [`src/services/issue3338SchoolMealSpecialDietAllergyGuideService.test.js`](../src/services/issue3338SchoolMealSpecialDietAllergyGuideService.test.js)

## Official Sources & Scheme Guidance
- **PM POSHAN (Pradhan Mantri Poshan Shakti Nirman)**: `https://pmposhan.education.gov.in` (published `2021-09-29`, last verified `2026-12-18`) — covers Balvatika and Classes I–VIII hot cooked meals, nutritional norms, School Management Committee (SMC) oversight, Social Audits, and Food Security Allowance provisions.
- **Department of School Education & Literacy (RTE Act, 2009 — SMC Framework)**: `https://dsel.education.gov.in` (published `2009-08-27`, last verified `2026-12-18`).
- **FSSAI Eat Right School & Safe Food and Balanced Diets for Children in School Regulations, 2020**: `https://eatrightindia.gov.in/eatrightschool` / `https://www.fssai.gov.in` | Helpline: `1800-11-2100` (published `2020-09-04`, last verified `2026-12-18`).
- **FSSAI Food Safety Connect / FoSCoS**: `https://foscos.fssai.gov.in` (published `2020-06-01`, last verified `2026-12-18`) — food-safety, spoilage, and hygiene violation complaints.
- **Samagra Shiksha (Inclusive Education & RPwD Reasonable Accommodation)**: `https://samagra.education.gov.in` (published `2021-04-01`, last verified `2026-12-18`).
- **NCPCR e-Baal Nidan & Childline `1098` / ERSS `112`**: `https://ebaalnidan.nic.in` (published `2022-01-01`, last verified `2026-12-18`).
- **CPGRAMS**: `https://pgportal.gov.in` (published `2020-01-01`, last verified `2026-12-18`).

## Acceptance Criteria Coverage
1. **School/Department Contacts & Official Scheme Guidance**:
   - `SCHOOL_AND_DEPARTMENT_CONTACTS`, `STATE_PROGRAMME_GUIDANCE`, and `locateSchoolMealContacts()` walk parents through the 5-tier escalation chain (Class Teacher & Headmaster/Principal -> School Management Committee -> Block Education Officer -> District Education Officer / PM POSHAN Nodal Officer -> State Directorate / NCPCR e-Baal Nidan / CPGRAMS) across government PM POSHAN, government-aided, residential/central, and private/unaided school contexts.
2. **Privacy-Safe Request Checklist (No Medical Record Uploads)**:
   - `buildPrivacySafeAccommodationChecklist()`, `draftPrivacySafeSchoolRequestOutline()`, and `exportPrivacySafeChecklistSummary()` operate strictly locally (`localOnly: true`, `requiresMedicalRecordUpload: false`, `collectsMedicalRecords: false`), reject medical file upload fields and child/parent PII fields, redact Aadhaar/PAN/phone/email/bank/OTP tokens, and guide parents to show clinician notes offline in person.
3. **Pathway Separation (Accommodation vs. Social Audit vs. Food Safety vs. Emergency)**:
   - `PATHWAY_DISTINCTION_GUIDES` and `classifySchoolMealConcern()` explicitly separate individual Special-Diet/Allergy Accommodation Requests from collective Meal-Delivery Social Audits, FSSAI/Food Safety Officer Food-Safety Complaints, and Acute Allergic Reaction Emergencies (`112` / `108`).
4. **Medical Dietary Advice Boundary**:
   - `MEDICAL_ADVICE_BOUNDARY_NOTICE` and `inspectPrivacyAndClinicalBoundaries()` enforce `providesMedicalDietaryAdvice: false`, refuse diagnostic, allergen-threshold, medication-dosage, or replacement-diet requests, and direct all clinical decisions to a qualified healthcare professional (Paediatrician, Allergist/Immunologist, Treating Physician, or Registered Clinical Dietitian).

## Verification
```bash
npx vitest run src/services/issue3338SchoolMealSpecialDietAllergyGuideService.test.js
npx eslint src/services/issue3338SchoolMealSpecialDietAllergyGuideService.js src/services/issue3338SchoolMealSpecialDietAllergyGuideService.test.js
npm run lint:security
npm run build
```
