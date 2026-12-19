# Education-Loan Closure, No-Dues Certificate and Collateral Release Planner (`#3278`)

## Overview
- **Issue**: #3278 (`[NSOC26][level2][feature] Education-Loan Closure, No-Dues Certificate and Collateral Release Planner`)
- **Domain**: `banking-education-loan-closure`
- **Service Module**: `src/services/issue3278EducationLoanClosureService.js`
- **Test Suite**: `src/services/issue3278EducationLoanClosureService.test.js`

## Official Sources & Regulatory References
- **RBI Directions on Release of Movable / Immovable Property Documents (`RBI/2023-24/60 DoR.MCS.REC.38/01.01.001/2023-24`)**: `https://www.rbi.org.in` (published `2023-09-13`, effective `2023-12-01`, last verified `2026-12-16`) — mandates return of original property documents and registry charge removal within **30 days** of full repayment/settlement, with **₹5,000/day** delay compensation for lender-attributable delays.
- **RBI Integrated Ombudsman Scheme, 2021 (RB-IOS) & CMS Portal**: `https://cms.rbi.org.in` | Helpline: `14448` (last verified `2026-12-16`).
- **Indian Banks’ Association (IBA) Model Education Loan Scheme**: `https://www.iba.org.in` (last verified `2026-12-16`).
- **CERSAI Security Interest Registry**: `https://www.cersai.org.in` (last verified `2026-12-16`).

## Key Capabilities & Boundaries
1. **Lender-Neutral Closure Checklist & Bank-Specific Source-Link Slot**:
   - `buildLenderNeutralClosureChecklist` covers pre-closure payoff & accrued-interest reconciliation, closure submission & NACH/ECS cancellation, zero-balance statement, No-Dues Certificate (NDC/NOC), security/collateral release (`unsecured`, `immovable_property`, `movable_financial_security`), and credit-bureau closure checks.
   - `createBankSourceLinkSlot` provides a structured slot for attaching and validating an official `https://` lending-bank portal URL (rejecting `http://`, localhost/private hosts, embedded credentials, and prohibited PII fields).
2. **Statement, NOC, and Pledged Document Request Guides**:
   - `getDocumentRequestGuides` details what to request, where to apply, and how to document handover for the final zero-balance statement, NDC/NOC, original title deeds / FD / LIC / NSC release, CERSAI charge satisfaction, and registered mortgage reconveyance.
3. **Follow-Up Letter Templates & Reminder Milestones**:
   - `generateClosureFollowUpLetter` generates local-only templates (`initial_closure_noc_and_docs`, `day_15_reminder`, `day_30_statutory_notice`, `pno_ombudsman_escalation`) using `[FILL OFFLINE]` placeholders and automatic PII redaction.
   - `buildClosureReminderMilestones` computes deterministic `T+0`, `T+7`, `T+15`, `T+30`, `T+45`, and `T+60` milestones from `repaymentDate`, flagging RBI 30-day statutory breaches.
4. **Strict Separation from Loan Eligibility & Subsidy Discovery**:
   - `classifyLoanWorkflowTopic` and `CLOSURE_VS_ELIGIBILITY_SUBSIDY_DISTINCTIONS` explicitly separate post-repayment loan closure from new loan eligibility/sanction discovery (e.g., PM-Vidyalaxmi) and interest-subsidy discovery (e.g., CSIS).

## Verification
```bash
npx vitest run src/services/issue3278EducationLoanClosureService.test.js
```
