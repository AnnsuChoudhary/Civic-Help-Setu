# Organ and Tissue Donation Registration and Family-Conversation Guide (`#3283`)

## Overview
- **Issue**: #3283 (`[NSOC26][level2][feature] Organ and Tissue Donation Registration and Family-Conversation Guide`)
- **Domain**: `public-health-organ-tissue-donation-navigation`
- **Service Module**: `src/services/issue3283OrganDonationGuideService.js`
- **Test Suite**: `src/services/issue3283OrganDonationGuideService.test.js`

## Official NOTTO & State Authorization Resources
- **NOTTO (National Organ and Tissue Transplant Organisation, MoHFW)**: `https://notto.mohfw.gov.in` | 24x7 Toll-Free Helpline: `1800-11-4770` (last verified `2026-12-16`)
- **NOTTO–ABDM Online Organ & Tissue Donation Pledge Portal**: `https://notto.abdm.gov.in` (official Form 7 voluntary pledge registration, last verified `2026-12-16`)
- **Ministry of Health & Family Welfare (MoHFW — THOTA 1994, Amended 2011 & Rules 2014)**: `https://mohfw.gov.in` | Helpline: `1800-11-4770` / `1075` (last verified `2026-12-16`)
- **State & Regional Authorization Bodies (SOTTO / ROTTO)** via `locateNottoAndStateResources`:
  - Tamil Nadu (`TRANSTAN`): `https://transtan.tn.gov.in`
  - Karnataka (`JEEVASARTHAKATHE`): `https://jeevasarthakathe.karnataka.gov.in`
  - Telangana & Andhra Pradesh (`Jeevandan`): `https://jeevandan.gov.in`
  - Kerala (`K-SOTTO / Mrithasanjeevani`): `https://ksotto.kerala.gov.in`
  - Gujarat (`SOTTO Gujarat`): `https://sotto.nic.in`
  - Uttar Pradesh (`SOTTO UP`): `https://sottoupdoha.in`
  - Maharashtra (`ZTCC Mumbai / ROTTO West & SOTTO Maharashtra`): `https://www.ztccmumbai.org`
  - Delhi (`NOTTO / ROTTO North`), West Bengal (`ROTTO East / SOTTO WB`), and `NATIONAL` fallback (`https://notto.mohfw.gov.in`)

## Key Capabilities & Acceptance Criteria
1. **Pledging vs. Medical Authorization (`explainPledgeVsAuthorization`, `DONOR_CARD_LIMITATIONS`, `PLEDGE_VS_AUTHORIZATION_COMPARISON`)**: Clearly distinguishes a voluntary NOTTO/SOTTO Form 7 pledge or physical donor card (non-binding expression of personal intent) from statutory clinical certification (including independent brain-stem death board certification for solid organs), clinical viability assessment, and near-relative written authorization (Form 8) under THOTA at the relevant time.
2. **Authorized Hospital Coordination (`HOSPITAL_COORDINATION_STAGES`)**: Documents the four-stage ethical hospital pathway—independent life-saving ICU care first, statutory death / brain-stem death certification, grief-sensitive Hospital Transplant Coordinator counselling and Form 8 consent, and transparent SOTTO/ROTTO/NOTTO allocation with dignified body handover.
3. **Accessible Family Discussion Checklist (`buildAccessibleFamilyChecklist`, `exportAccessibleFamilyGuideSummary`)**: Provides a plain-language, screen-reader-structured, local-only (`localOnly: true`, `remoteUploadEnabled: false`) family conversation checklist with topic filtering and plain-text export.
4. **No Medical Eligibility Promises & Zero Sensitive Health Data Collection (`inspectPrivacyAndEligibilityBoundaries`, `redactSensitiveText`)**: Refuses prompts requesting medical eligibility predictions (`makesMedicalEligibilityPromises: false`), blocks sensitive health and personal identity fields (`collectsSensitiveHealthDetails: false`, `collectsSensitivePII: false`), and redacts accidental PII or health disclosures in local notes.

## Verification
```bash
npx vitest run src/services/issue3283OrganDonationGuideService.test.js
```
