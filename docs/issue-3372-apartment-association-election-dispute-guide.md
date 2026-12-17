# Apartment Association Election and Managing-Committee Dispute Procedure Guide (`#3372`)

## Overview
- **Issue**: #3372 (`[NSOC26][level2][feature] Apartment Association Election and Managing-Committee Dispute Procedure Guide`)
- **Domain**: `apartment-association-election-disputes`
- **Service Module**: `src/services/issue3372ApartmentAssociationElectionDisputeService.js`
- **Test Suite**: `src/services/issue3372ApartmentAssociationElectionDisputeService.test.js`

## Implemented Capabilities
1. **Jurisdiction & Legal Structure Gate Before Showing Procedure (`identifyGovernanceFramework`, `getElectionProcedureGuide`, `LEGAL_STRUCTURE_DESCRIPTIONS`)**:
   - Identifies both **State/UT jurisdiction** (Maharashtra, Delhi, Karnataka, Uttar Pradesh, Haryana, Tamil Nadu, West Bengal, Other Indian State/UT) and **legal structure** (`apartment_ownership_aoa`, `societies_registration_rwa`, `cooperative_housing_society`, `rera_allottee_association`, or `unregistered_or_unknown`) **before** unlocking procedural guidance (`procedureUnlocked: false` until verified).
   - Explains which registration documents (Deed of Apartment/Declaration, Societies Registration Certificate/MoA, Cooperative Registration Certificate/Bye-Laws, or RERA Allottee transition records) establish the applicable regime.
2. **Authoritative Election Stages (`buildElectionStages`, `ELECTION_STAGE_KEYS`)**:
   - **Stage 1 — Election Notice & Returning Officer Appointment (`notice`)**: Clear days' notice, agenda/schedule, service modes, and Returning Officer appointment under the governing Act/Rules/Bye-Laws.
   - **Stage 2 — Provisional & Final Voter List (`voter_list`)**: Ownership/membership cut-off, co-owner authorization (one vote per apartment or undivided share weightage), proxy rules, provisional display, objection window, and defaulter-notice safeguards.
   - **Stage 3 — Nominations, Quorum & Polling (`quorum_and_polling`)**: Written nomination scrutiny, initial and adjourned quorum thresholds under registered Bye-Laws, polling/counting transparency, and signed Result Sheet/Minutes.
   - **Stage 4 — Objections & Statutory Dispute Route (`objection_and_dispute`)**: Contemporaneous written objections to the Returning Officer with dated receipts, followed by statutory escalation to the competent forum (Competent Authority under State Apartment Acts, District Registrar/Prescribed Authority under Societies Acts, SCEA/Cooperative Court under Cooperative Acts, State RERA, or Civil Court).
3. **Neutral Record Checklist & Verified Competent Authority Links (`NEUTRAL_RECORD_CHECKLIST`, `getCompetentAuthorityLinks`, `OFFICIAL_SOURCES`)**:
   - Provides a non-partisan, evidentiary record checklist useful equally for objecting members/candidates and Returning Officers/Managing Committees.
   - Links strictly to verified `.gov.in` / `.nic.in` portals (`indiacode.nic.in`, `services.india.gov.in`, `sahakarayukta.maharashtra.gov.in`, `mahasahakar.maharashtra.gov.in`, `maharera.mahaonline.gov.in`, `rcs.delhi.gov.in`, `rera.delhi.gov.in`, `sahakara.karnataka.gov.in`, `rera.karnataka.gov.in`, `jansunwai.up.gov.in`, `saralharyana.gov.in`, `haryanarera.gov.in`, `www.rera.tn.gov.in`, `cooperation.wb.gov.in`, `ecourts.gov.in`, `nalsa.gov.in`).
   - Supports local-only checklist progress and redacted status-note tracking (`localStorage`) plus XSS-safe printable HTML with `[FILL OFFLINE]` placeholders.
4. **No Unilateral Election Invalidation Without an Official Decision (`evaluateElectionDisputeScenario`, `NON_INVALIDATION_DISCLAIMER`, `ELECTION_VALIDITY_STATUSES`)**:
   - Never declares an election invalid solely from member allegations or procedural objections; requires an official written decision from a competent statutory authority or court (`hasOfficialDecision`, valid `decisionAuthorityType`, and non-empty `officialOrderReference`).

## Verification
```bash
npx vitest run src/services/issue3372ApartmentAssociationElectionDisputeService.test.js
npm run lint
npm run lint:security
npm run build
```
