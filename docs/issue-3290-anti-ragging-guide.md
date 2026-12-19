# Anti-Ragging Complaint Confidentiality and University Escalation Guide (`#3290`)

## Overview
- **Issue**: #3290 (`[NSOC26][level2][feature] Anti-Ragging Complaint Confidentiality and University Escalation Guide`)
- **Domain**: `higher-education-safety`
- **Service Module**: `src/services/issue3290AntiRaggingGuideService.js`
- **Test Suite**: `src/services/issue3290AntiRaggingGuideService.test.js`

## Official Sources & Source Dates
- **National Anti-Ragging Portal & 24x7 Helpline**: `https://www.antiragging.in` | Toll-Free: `1800-180-5522` | Email: `helpline@antiragging.in` (last verified `2026-12-16`)
- **UGC Regulations on Curbing the Menace of Ragging in Higher Educational Institutions, 2009**: `https://www.ugc.gov.in` (Gazette Notification `F.1-16/2007(CPP-II)`, published `2009-07-04`, last verified `2026-12-16`)
- **UGC Third Amendment Regulations, 2016**: `https://www.ugc.gov.in` (published `2016-06-29`, last verified `2026-12-16`)
- **UGC e-Samadhaan Portal**: `https://samadhaan.ugc.ac.in` (last verified `2026-12-16`)
- **Emergency Response Support System (ERSS - 112)**: `https://112.gov.in` / `112` (last verified `2026-12-16`)

## Key Capabilities & Safeguards
1. **Immediate Safety vs. Institutional Complaint Processing**: `classifySituationRoute` separates active physical danger, medical emergencies, or unlawful confinement (`112`, safe location, urgent medical/MLC care) from formal UGC/institutional Anti-Ragging Committee processing.
2. **Reporting Channels & Confidentiality Options**: Documents UGC 24x7 Helpline, institutional Anti-Ragging Committee/Squad/Proctor, UGC e-Samadhaan escalation, and local police (`112`), along with identity-protected, parent/family third-party, and anonymous inspection-tip options.
3. **Institutional Responsibilities & Family Follow-Up**: Summarizes mandatory Anti-Ragging Committee/Squad duties, 24-hour FIR requirement for cognizable incidents, Regulation 9 penalties, and 5-step student/family follow-up and escalation actions.
4. **Private Incident-Preparation Checklist (No Public Allegations)**: `createPrivateIncidentPreparationChecklist` and `exportPrivateChecklistSummary` operate strictly locally (`localOnly: true`, `publishesAllegations: false`), block named accused/victim fields (`publicPostingBlocked`), and redact Aadhaar, PAN, phone numbers, emails, bank accounts, and OTP/password tokens.
5. **Retaliation & Confidentiality Safeguards**: Explicitly documents non-retaliation protections, prohibition of coerced compromise/withdrawal, identity sealing, and interim safety separation with regulation dates and `evaluateSourceFreshness`.

## Verification
```bash
npx vitest run src/services/issue3290AntiRaggingGuideService.test.js
```
