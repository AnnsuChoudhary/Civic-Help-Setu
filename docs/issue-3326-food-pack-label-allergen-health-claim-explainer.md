# Food-Pack Label, Allergen Declaration and Misleading Health-Claim Explainer (`#3326`)

## Overview
- **Issue**: `#3326` — `[NSOC26][level2][feature] Food-Pack Label, Allergen Declaration and Misleading Health-Claim Explainer`
- **Domain**: `consumer-protection-food-safety-labelling`
- **Source Version**: `2026.12.19-fssai-labelling-2020-claims-2018` (`Food Safety and Standards Act, 2006`; `FSSAI (Labelling and Display) Regulations, 2020`; `FSSAI (Advertising and Claims) Regulations, 2018`, last verified `2026-12-19`)
- **Service Module**: [`src/services/issue3326FoodPackLabelAllergenGuideService.js`](../src/services/issue3326FoodPackLabelAllergenGuideService.js)
- **Test Suite**: [`src/services/issue3326FoodPackLabelAllergenGuideService.test.js`](../src/services/issue3326FoodPackLabelAllergenGuideService.test.js)

## Official Sources & Referral Links
All official links use verified HTTPS `.gov.in` / `.nic.in` endpoints with explicit `lastVerified` (`2026-12-19`) and freshness checks:
- **FSSAI Food Safety Connect / FoSCoS Consumer Grievance Portal**: `https://foscos.fssai.gov.in/consumergrievance/` (alternate: `https://foscos.fssai.gov.in`) | Helpline: `1800-11-2100`
- **FSSAI FoSCoS Licence / Registration Verification**: `https://foscos.fssai.gov.in/check-your-license-registration`
- **FSSAI Official Website & Regulations Compendium**: `https://www.fssai.gov.in` | Helpline: `1800-11-2100`
- **National Consumer Helpline (NCH / INGRAM) & GAMA Intake**: `https://consumerhelpline.gov.in` | Helpline: `1915` / `1800-11-4000`
- **Department of Consumer Affairs & Central Consumer Protection Authority (CCPA)**: `https://consumeraffairs.gov.in`
- **e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commission)**: `https://e-jagriti.gov.in` / `https://edaakhil.nic.in`
- **CPGRAMS Escalation Portal**: `https://pgportal.gov.in`

## Acceptance Criteria Coverage
1. **Explain Label Fields Using Current FSSAI Regulations and Official Sources**:
   - `MANDATORY_LABEL_FIELDS`, `FSSAI_SPECIFIED_ALLERGENS`, `ALLERGEN_LABELLING_EXEMPTIONS`, `explainFoodPackLabelFields()`, and `validateFssaiLicenceNumber()` explain Regulation 5 pre-packaged label fields (name of food, descending ingredient list, nutrition table & `% RDA`, veg/non-veg logo, food additives, brand/FBO address, 14-digit FSSAI licence number, net quantity/MRP, lot/batch code, date marking, country of origin for imports, instructions for use, Schedule II warnings, and Regulation 5(14) `"Contains ..."` declarations across the 8 specified allergen groups plus statutory exemptions).
   - `HEALTH_AND_NUTRITION_CLAIM_RULES` and `explainHealthAndNutritionClaimRules()` cover truthfulness/substantiation (Reg. 4 & Section 53), Schedule I nutrition-claim thresholds (Reg. 7), non-addition claims (Reg. 8), prohibited disease-prevention/cure claims (Reg. 10 & 11), and restricted brand adjectives such as `"Natural"`, `"Pure"`, `"Fresh"`, `"100%"`, `"ORS"`, and `"Health Drink"` (Reg. 4 & 12 + CCPA Guidelines, 2022).
2. **Separate Allergen Declaration Concerns from General Food-Safety Incident Reporting**:
   - `CONCERN_PATHWAYS`, `PATHWAY_SEPARATION_MATRIX`, and `classifyFoodPackConcern()` explicitly separate:
     1. **Allergen Declaration / Misbranding Concerns** (Reg. 5(14) / Section 52),
     2. **Misleading Health, Nutrition, or Brand-Adjective Claims** (2018 Claims Regs / Section 53 / CCPA 2022),
     3. **General Food-Safety Incidents** (spoilage, mould, foreign matter, suspected adulteration, expired sales, foodborne illness under Sections 40/51/54/56/59), and
     4. **Acute Medical Emergencies** (`112` / `108` immediate medical care first).
   - `SUSPECTED_VS_VERIFIED_COMPARISON` and `evaluateOfficialFoodSafetyOutcome()` enforce that consumer observations remain suspected discrepancies (`isVerifiedViolation: false`) until adjudicated by an empowered FSSAI or Consumer Protection authority.
3. **Provide a Product-Label Evidence Checklist and Official Referral Links**:
   - `PRODUCT_LABEL_EVIDENCE_CHECKLIST` and `buildProductLabelEvidenceChecklist()` guide capture of the front Principal Display Panel, ingredients & `"Contains ..."` allergen box, nutrition panel & disclaimers, 14-digit FSSAI licence/FBO address, batch/lot & date markings, dated e-commerce screenshots, redacted purchase bills, and safe pack/sample preservation.
   - `OFFICIAL_REFERRAL_LINKS` and `buildOfficialReferralPlan()` rank official `.gov.in` / `.nic.in` portals for each concern pathway.
4. **Do Not Provide Individualized Medical Advice or Infer Safety from Incomplete Labels**:
   - `MEDICAL_AND_SAFETY_BOUNDARY_NOTICE`, `INCOMPLETE_LABEL_SAFETY_NOTICE`, `checkMedicalAdviceGuardrail()`, and `evaluateIncompleteLabelSafety()` enforce `providesMedicalAdvice: false`, `infersSafetyFromIncompleteLabels: false`, and `isSafeToConsume: null`, refusing clinical/dietary advice requests and prohibiting any inference of safety or allergen-free status from missing, blurry, cropped, or unlabelled products.

## Verification
```bash
npx vitest run src/services/issue3326FoodPackLabelAllergenGuideService.test.js
npx eslint src/services/issue3326FoodPackLabelAllergenGuideService.js src/services/issue3326FoodPackLabelAllergenGuideService.test.js
npm run lint:security
npm run contracts:check
npm run build
```
