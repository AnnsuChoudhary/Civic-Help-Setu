# National Pension System (NPS) Exit, Annuity and Grievance Route Guide (`#3276`)

## Overview
- **Issue**: #3276 (`[NSOC26][level2][feature] National Pension System Exit, Annuity and Grievance Route Guide`)
- **Domain**: `national-pension-system`
- **Regulator**: Pension Fund Regulatory and Development Authority (PFRDA)
- **Service Module**: `src/services/issue3276NpsExitAnnuityGrievanceService.js`
- **Test Suite**: `src/services/issue3276NpsExitAnnuityGrievanceService.test.js`

## Official Sources & Rule Versions
- **PFRDA Official Portal & Ombudsman (`ombudsman@pfrda.org.in`)**: `https://www.pfrda.org.in` (last verified `2026-12-16`)
- **PFRDA Pension Sahayak Unified Grievance Portal**: `https://pensionsahayak.pfrda.org.in` (last verified `2026-12-16`)
- **NPS Trust Portal & Level-2 Grievance Redressal**: `https://npstrust.org.in` | `https://npstrust.org.in/index.php/lodge-a-grievance` (last verified `2026-12-16`)
- **Central Recordkeeping Agencies (CRAs)**:
  - Protean CRA (formerly NSDL): `https://www.npscra.proteantech.in`
  - KFintech CRA: `https://nps.kfintech.com`
  - CAMS CRA: `https://www.camsnps.com`
- **Governing Rule Versions**:
  - `PFRDA (Exits and Withdrawals under the National Pension System) Regulations, 2015` (effective `2015-05-11`, Gazette G.S.R. 394(E))
  - `PFRDA (Redressal of Subscriber Grievance) Regulations, 2015` (effective `2015-01-29`)
  - `PFRDA Master Circular on Partial Withdrawal under NPS (PFRDA/2024/03/SUP-CRA/01)` (effective `2024-02-01`)
  - `PFRDA (Exits and Withdrawals under the National Pension System) (Amendment) Regulations, 2025` (`F. No. PFRDA/16/14/06/0009/2018-REG-EXIT`, effective `2025-12-16`; PIB release `2025-12-19`)

## Implemented Capabilities
1. **Separated Exit, Withdrawal & Death-Claim Pathways (`NPS_PATHWAY_GUIDES`, `resolveNpsRouteAndThresholds`)**:
   - **Normal Exit**: Non-Government slabs (`<= ₹8L` 100% lump sum; `₹8L–₹12L` up to `₹6L` lump sum + SUR/annuity; `> ₹12L` 80:20 split under 2025 Amendment) vs. Government sector (`<= ₹5L` 100% lump sum; `> ₹5L` 60:40 split under 2015 Regulations), plus deferment up to age `85`.
   - **Premature Exit**: Non-Government small corpus `<= ₹5L` (100% lump sum, 5-year All-Citizen lock-in removed) vs. `> ₹5L` (20:80 lump sum/annuity), and Government `<= ₹2.5L` vs. `> ₹2.5L` (20:80).
   - **Partial Withdrawal**: Minimum `3 years` tenure, capped at `25%` of subscriber's own contributions, permitted milestones, and up to `4` withdrawals pre-60 (`4-year` gap; `3-year` gap post-60) under the 2025 Amendment.
   - **Death Claim**: Non-Government `100%` nominee/legal-heir settlement vs. Government CCS/State family-pension or default annuity rules.
2. **CRA, POP, PFRDA, NPS Trust & ASP Roles (`INSTITUTIONAL_ROLES`, `ANNUITY_PLAN_GUIDE`)**:
   - Clear division of responsibilities, official links, and `evaluateSourceFreshness`.
3. **Document-Readiness Checklist & Grievance Escalation (`createDocumentReadinessChecklist`, `buildPrintableNpsReadinessHtml`, `GRIEVANCE_ESCALATION_SEQUENCE`)**:
   - Local-only storage (`[FILL OFFLINE]` placeholders), hard rejection of PRAN/Aadhaar/PAN/IFSC/bank/phone/email/OTP fields, XSS-safe printable HTML, and 4-tier escalation (`Level 1` POP/CRA `30-day` SLA -> `Level 2` NPS Trust -> `Level 3` PFRDA Ombudsman -> auxiliary CPGRAMS).
4. **Strict Scope Boundary (`classifyPensionQuery`, `NPS_VS_EPF_AND_GENERAL_PENSION_MATRIX`)**:
   - Explicitly separates PFRDA NPS from EPF/EPS (`epfindia.gov.in`) and general/state pensions (`SSPY`/`OPS`/`PPO`).

## Verification
```bash
npx vitest run src/services/issue3276NpsExitAnnuityGrievanceService.test.js
npm run lint
npm run lint:security
npm run build
```
