# Bank Locker Nomination, Death-Claim and Access Rights Explainer (`#3273`)

## Overview
- **Issue**: #3273 (`[NSOC26][level2][feature] Bank Locker Nomination, Death-Claim and Access Rights Explainer`)
- **Domain**: `banking-safe-deposit-locker-access-rights`
- **Regulator & Statute**: Reserve Bank of India (RBI) & Banking Regulation Act, 1949 (Sections 45ZC–45ZF)
- **Service Module**: `src/services/issue3273BankLockerAccessRightsService.js`
- **Test Suite**: `src/services/issue3273BankLockerAccessRightsService.test.js`

## Effective-Dated RBI Directions & Statutory Frameworks
- **Banking Regulation Act, 1949 (Sections 45ZC–45ZF) & Banking Companies (Nomination) Rules, 1985** (effective `1985-03-29`): Statutory nomination framework for safe custody articles (`45ZC`) and safety lockers (`45ZE`), providing valid bank discharge upon delivery while preserving civil inheritance rights (`45ZF`/`45ZD`).
- **RBI Safe Deposit Locker / Safe Custody Article Facility — Revised Instructions** (`RBI/2021-22/86`, `DOR.LEG.REC/40/09.07.005/2021-22`, issued `2021-08-18`, effective `2022-01-01`): Locker agreements, deceased-hirer access and inventory rules (including non-opening of sealed packets for nominee/survivor claims), break-open safeguards, and `100x` prevailing annual rent bank liability cap for specified failures (fire, theft, burglary, dacoity, robbery, building collapse, or bank employee fraud; excluding natural calamities and sole customer negligence).
- **Reserve Bank - Integrated Ombudsman Scheme, 2021 (RB-IOS 2021)** (`CEP.PD.No.S1205/13.01.001/2021-22`, effective `2021-11-12`): Free escalation via `https://cms.rbi.org.in` or toll-free `14448` after `30` calendar days of unresolved bank complaint.
- **RBI Extension of Timeline for Revised Locker Agreements** (`RBI/2022-23/168`, issued `2023-01-23`, final deadline `2023-12-31`): Phased extension for existing locker agreement renewals (`50%` by `2023-06-30`, `75%` by `2023-09-30`, `100%` by `2023-12-31`).
- **Reserve Bank of India (Settlement of Claims in respect of Deceased Customers of Banks) Directions, 2025** (`RBI/2025-26/82`, `DoR.MCS.REC.50/01.01.003/2025-26`, issued `2025-09-26`, mandatory compliance `2026-03-31`): Standardised deceased-claim forms, `15`-calendar-day settlement/opening turnaround time, `INR 5,000/day` bank-caused delay compensation for locker/safe-custody claims, and formal Inventory of Contents (`Annex I-F`) in the presence of claimant(s), `2` independent witnesses (not current or former bank employees), Vault Custodian, and a second non-locker bank employee.
- **Banking Laws (Amendment) Act, 2025 & Banking Companies (Nomination) Rules, 2025** (effective `2025-11-01`): Expands Section `45ZE` (safety lockers) and `45ZC` (safe custody) to allow up to `4` nominees strictly on a **successive** basis.

## Implemented Capabilities & Guardrails
1. **Contents Custody vs. Legal Ownership (`CONTENTS_VS_OWNERSHIP_PRINCIPLES`, `TITLE_DISPUTE_DISCLAIMER`)**:
   - Explicitly separates bank vault custody and statutory discharge (`45ZE`) from beneficial legal ownership, warning that a nominee acts as trustee for legal heirs and that nomination/survivorship **never resolves title disputes**.
   - Confirms DICGC deposit insurance does **not** cover safe deposit locker contents (`NON_INSURANCE_AND_LIABILITY_NOTICE`).
2. **Nomination & Survivorship Limits (`NOMINATION_SURVIVORSHIP_LIMITS`, `SURVIVORSHIP_CLAUSE_MATRIX`, `evaluateLockerAccessScenario`)**:
   - Explains successive-only multi-nominee limits (`up to 4`), survivorship precedence (`Either or Survivor`, `Anyone or Survivor`, `Former or Survivor`), and `"Jointly"` (no survivorship) restrictions.
   - Prevents banks from demanding Succession Certificate/Probate when valid nomination or survivorship applies without court restraint.
3. **Inventory, Safe Access & Liability/Delay Calculator (`INVENTORY_AND_SAFE_ACCESS_STEPS`, `calculateLockerLiabilityAndDelayBounds`)**:
   - Details 5-step vault opening, 2-independent-non-employee-witnesses rule, sealed-packet protection, break-open video safeguards, `100x` rent cap, and `INR 5,000/day` delay compensation beyond `15` days.
4. **Bank-Visit Checklist, 4-Tier Official Complaint Route & Privacy Protection**:
   - Stage-filtered checklist (`getBankVisitChecklist`), local-only storage (`createLocalLockerChecklist`) with strict PII rejection/redaction, XSS-safe printable HTML (`buildPrintableLockerVisitChecklistHtml`), and 4-tier escalation (`Branch Manager -> PNO -> RBI CMS 14448 -> Civil Court for title disputes`).

## Verification
```bash
npx vitest run src/services/issue3273BankLockerAccessRightsService.test.js
npm run lint
npm run lint:security
npm run build
```
