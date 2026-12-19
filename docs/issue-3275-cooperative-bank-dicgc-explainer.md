# Cooperative-Bank Depositor Protection and DICGC Coverage Explainer (`#3275`)

## Overview
- **Issue**: #3275 (`[NSOC26][level2][feature] Cooperative-Bank Depositor Protection and DICGC Coverage Explainer`)
- **Domain**: `cooperative-banking-depositor-protection`
- **Regulators**: Deposit Insurance and Credit Guarantee Corporation (DICGC) & Reserve Bank of India (RBI)
- **Service Module**: `src/services/issue3275CooperativeBankDicgcService.js`
- **Test Suite**: `src/services/issue3275CooperativeBankDicgcService.test.js`

## Official Sources & Governing Rules
- **DICGC Official Portal & List of Insured Banks**: `https://www.dicgc.org.in` (last verified `2026-12-16`)
- **RBI Official Portal & AID / Licence Press Releases**: `https://www.rbi.org.in` (last verified `2026-12-16`)
- **RBI Complaint Management System (CMS) / Integrated Ombudsman (RB-IOS 2021)**: `https://cms.rbi.org.in` | Toll-Free: `14448` (last verified `2026-12-16`)
- **Central Registrar of Cooperative Societies (CRCS)**: `https://crcs.gov.in` (last verified `2026-12-16`)
- **Governing Statutory Versions**:
  - `DICGC Act, 1961` (Sections 2, 16, 17, 18, 21)
  - `DICGC Deposit Insurance Limit Enhancement` (effective `2020-02-04`: `INR 5,00,000` cap per depositor per insured bank in the same right and same capacity, covering principal + accrued interest)
  - `DICGC (Amendment) Act, 2021` (Section 18A, effective `2021-09-01`: `90-day` interim payment timeline under RBI All-Inclusive Directions — `45 days` bank verified list submission + `45 days` DICGC processing/payout)
  - `Reserve Bank - Integrated Ombudsman Scheme, 2021` (effective `2021-11-12`: covers Scheduled UCBs, Non-Scheduled UCBs with deposits `>= INR 50 crore`, StCBs, and DCCBs)

## Implemented Capabilities
1. **Insured-Bank Verification Guide (`buildInsuredBankVerificationGuide`, `COOPERATIVE_BANK_ELIGIBILITY_GUIDE`)**:
   - Explains how to verify cooperative banks (UCBs, StCBs, DCCBs) on the official DICGC List of Insured Banks and RBI Press Releases without fabricating live bank registration status.
   - Explicitly flags uninsured entities such as Primary Agricultural Credit Societies (PACS), cooperative credit/thrift societies, NBFCs, and chit funds.
2. **Broad Scope, Capacities & Product Limits Evaluator (`evaluateDicgcCoverage`, `DEPOSIT_PRODUCT_COVERAGE_MATRIX`, `CAPACITY_HOLDING_RULES`)**:
   - Models the `INR 5,00,000` statutory cap across Savings, FD, RD, and Current deposits in the same right & capacity across branches, applies loan/advance set-offs, and keeps distinct capacities separate.
   - Excludes cooperative share capital, safe-deposit lockers, PACS/NBFC deposits, inter-bank deposits, government deposits, and outside-India deposits.
   - Enforces non-guarantee disclaimers (`NON_GUARANTEE_DISCLAIMER`, `PRODUCT_LIMITATIONS_NOTICE`).
3. **Closure / AID / Liquidation vs. Ordinary Service Complaint Routing (`classifyDepositorScenario`, `SCENARIO_COMPARISON_MATRIX`, `CLAIM_PROCESS_PHASES`)**:
   - Separates Section 18A AID interim claims (`90-day` timeline) and Liquidator claims from ordinary live-bank service deficiencies (routed to Bank PNO -> RBI Ombudsman / CEPD after `30 days`) and cooperative governance/share disputes (routed to RCS/CRCS).
4. **Official-Source Checklist, Escalation Contacts & Privacy Guardrails**:
   - Provides `OFFICIAL_SOURCE_CHECKLIST_ITEMS`, `ESCALATION_CONTACTS` (including DICGC Claims `022-2302 8230 / 8225` / `dicgc@rbi.org.in` and DICGC Complaint Redressal Cell `022-2302 8236` / `dicgc.complaints@rbi.org.in`), local-only checklist storage with strict PII blocking/redaction, and XSS-safe printable HTML.

## Verification
```bash
npx vitest run src/services/issue3275CooperativeBankDicgcService.test.js
npm run lint
npm run lint:security
npm run build
```
