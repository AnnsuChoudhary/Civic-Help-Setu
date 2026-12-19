# Post Office Savings Deceased-Claim and Maturity Payment Preparation Guide (`#3277`)

## Overview
- **Issue**: #3277 (`[NSOC26][level2][feature] Post Office Savings Deceased-Claim and Maturity Payment Preparation Guide`)
- **Domain**: `postal-savings-deceased-claim`
- **Governing Framework**: Government Savings Promotion General Rules (GSPR), 2018 (Rule 15)
- **Service Module**: `src/services/issue3277PostOfficeSavingsDeceasedClaimService.js`
- **Test Suite**: `src/services/issue3277PostOfficeSavingsDeceasedClaimService.test.js`

## Official Sources & Contact Discovery
- **India Post Official Portal & Post Office Locator**: `https://www.indiapost.gov.in` | Toll-Free Helpline: `1800 266 6868` (08:00 AM–08:00 PM except gazetted holidays; 24x7 IVRS) (last verified `2026-12-16`).
- **National Savings Institute (NSI) — GSPR 2018 Rules & Forms**: `https://www.nsiindia.gov.in` (Form-11, Form-13, Form-14, Form-15; last verified `2026-12-16`).
- **India Post CRM / Customer Grievance Portal**: `https://crmportal.indiapost.gov.in` (last verified `2026-12-16`).
- **CPGRAMS Escalation Portal**: `https://pgportal.gov.in` (last verified `2026-12-16`).

## Acceptance Criteria Implemented
1. **Account / Instrument-Specific Nominee & Legal-Heir Pathways (`resolveClaimPath`, `POSTAL_SAVINGS_INSTRUMENTS`)**:
   - Covers `POSA`, `RD`, `TD`, `MIS`, `SCSS`, `PPF`, `NSC`, `KVP`, `SSA`, and `MSSC`, plus holding modes (`single`, `joint_a_both`, `joint_b_either_or_survivor`).
   - Distinguishes registered living nominee claims, predeceased-nominee fallback, Joint B surviving-holder continuation/maturity claims, SCSS surviving-spouse continuation, PPF mandatory closure, and SSA guardian substitution vs. holder demise.
   - Applies the GSPR 2018 Rule 15 **₹5,00,000** indemnity boundary: claims up to ₹5,00,000 without court orders (after the 6-month waiting rule where applicable) vs. mandatory civil-court Succession Certificate / Probate / Letter of Administration above ₹5,00,000.
2. **Official Forms, Post-Office Contact Discovery & Current Document Requirements (`getOfficialFormsForPath`, `discoverPostOfficeContacts`, `getDocumentRequirements`)**:
   - Catalogs `Form-11` (and legacy `SB-84` / PPF `Form G` counter references), `Form-13` (Affidavit), `Form-14` (Letter of Disclaimer), `Form-15` (Bond of Indemnity), `Form-2 / SB-7A` (Maturity Closure), and `Form-3 / SB-7B` (Premature Closure).
   - Validates 6-digit PIN format offline, explains Home Branch (`BO` -> `SO`/`HO`) discovery and sanctioning authority tiers, and lists current core, path-specific, and maturity documents.
3. **Printable Visit Checklist & Locally Saved Notes (`buildPrintableVisitChecklist`, `readSavedClaimNotes`, `saveClaimNotes`, `clearSavedClaimNotes`)**:
   - Generates structured checklists, plain-text print sheets, and XSS-escaped HTML print documents using `[FILL OFFLINE]` placeholders.
   - Persists progress and family notes strictly in browser `localStorage` with optimistic `rev` concurrency, automatic PII redaction, and hard rejection of prohibited PII fields (`aadhaar`, `pan`, `accountNumber`, `phone`, `email`, `otp`, etc.).
4. **Strict Separation from India Post Delivery Compensation (`classifyPostalQuery`, `SAVINGS_VS_DELIVERY_COMPENSATION_MATRIX`)**:
   - Separates GSPR 2018 savings deceased/maturity claims from Speed Post / Registered Post / parcel loss or damage compensation claims (`crmportal.indiapost.gov.in`, 13-character tracking numbers, 2-day damage / 30-day tracer norms).

## Verification
```bash
npx vitest run src/services/issue3277PostOfficeSavingsDeceasedClaimService.test.js
npm run lint
npm run lint:security
npm run build
```
