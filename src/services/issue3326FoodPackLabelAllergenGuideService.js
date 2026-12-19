/**
 * issue3326FoodPackLabelAllergenGuideService.js
 *
 * Issue #3326: Food-Pack Label, Allergen Declaration and Misleading Health-Claim Explainer.
 *
 * Helps consumers read packaged-food labels under current FSSAI regulations,
 * separate allergen declaration concerns and misleading health/nutrition claims
 * from general food-safety incident reporting, build a product-label evidence
 * checklist with official referral links, and prepare local-only, privacy-safe
 * complaint notes.
 *
 * Mandatory Guardrails:
 * 1. Explains label fields using Food Safety and Standards (Labelling and Display)
 *    Regulations, 2020 and Food Safety and Standards (Advertising and Claims)
 *    Regulations, 2018 with verified official HTTPS .gov.in / .nic.in sources.
 * 2. Explicitly separates allergen declaration concerns, misleading health/nutrition
 *    claims, general food-safety incidents, and acute medical emergencies.
 * 3. Provides a structured product-label evidence checklist and official referral links.
 * 4. NEVER provides individualized medical/dietary advice and NEVER infers safety
 *    or allergen-free status from incomplete, blurry, or missing labels.
 */

import { minimizeForExternal } from '../utils/dataMinimization.js';

export const ISSUE_3326_METADATA = Object.freeze({
  issueNumber: 3326,
  title: 'Food-Pack Label, Allergen Declaration and Misleading Health-Claim Explainer',
  domain: 'consumer-protection-food-safety-labelling',
  sourceVersion: '2026.12.19-fssai-labelling-2020-claims-2018',
  lastVerified: '2026-12-19',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  providesMedicalAdvice: false,
  infersSafetyFromIncompleteLabels: false,
  separatesAllergenFromGeneralFoodSafety: true,
  distinguishesSuspectedFromVerified: true,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;

export const SOURCE_VERSION_INFO = Object.freeze({
  versionId: '2026.12.19-fssai-labelling-2020-claims-2018',
  primaryStatute: 'Food Safety and Standards Act, 2006 (Act 34 of 2006)',
  labellingRegulations:
    'Food Safety and Standards (Labelling and Display) Regulations, 2020 (as amended)',
  claimsRegulations:
    'Food Safety and Standards (Advertising and Claims) Regulations, 2018 (as amended)',
  supplementaryGuidelines:
    'CCPA Guidelines for Prevention of Misleading Advertisements and Endorsements for Misleading Advertisements, 2022',
  issuingAuthority:
    'Food Safety and Standards Authority of India (FSSAI), Ministry of Health & Family Welfare, Govt. of India',
  officialReferenceUrl: 'https://www.fssai.gov.in',
  lastVerified: '2026-12-19',
  includedRegulatoryMilestones: Object.freeze([
    'Labelling & Display Reg. 5(1)–5(12): Name of food, ingredient list, nutrition table & % RDA, veg/non-veg symbol, food additives, brand/FBO address, FSSAI 14-digit licence, net quantity/MRP, batch/lot, date marking, country of origin, instructions for use',
    'Labelling & Display Reg. 5(14): Mandatory "Contains ..." allergen declaration across 8 specified allergen groups (gluten cereals, crustaceans, milk, eggs, fish, peanuts/tree nuts, soybeans, sulphites >= 10 mg/kg) with statutory exemptions',
    'Advertising & Claims Reg. 4, 7, 8, 10, 11, 12: Truthful substantiation, Schedule I nutrition-claim thresholds, non-addition rules, ban on unauthorized disease prevention/cure claims, and restriction on misleading "natural/fresh/pure/100%" brand terms',
    'FSSA 2006 Sections 40, 51, 52, 53, 54, 59 & 65: Consumer sample analysis rights and statutory penalties for substandard, misbranded, misleadingly advertised, extraneous-matter, or unsafe food',
  ]),
});

export const MEDICAL_AND_SAFETY_BOUNDARY_NOTICE =
  'Informational and regulatory-navigation guidance only. This tool NEVER provides individualized medical, allergy-threshold, diagnostic, or dietary advice, and NEVER infers that a product is safe or allergen-free from incomplete, missing, torn, or blurry labels. Consult a qualified physician, allergist/immunologist, or registered clinical dietitian for personal medical decisions, and call 112 / 108 immediately for any acute allergic reaction or food-poisoning emergency.';

export const INCOMPLETE_LABEL_SAFETY_NOTICE =
  'SAFETY RULE: Absence of an allergen warning or an incomplete, cropped, smudged, missing, or unlabelled food pack NEVER proves a product is allergen-free or safe to consume. Do not guess or infer safety when label fields are missing or illegible.';

export const SUSPECTED_VS_VERIFIED_NOTICE =
  'A consumer-noted label gap, suspected missing allergen declaration, or questioned health claim is a SUSPECTED CONCERN—not an adjudicated statutory violation. Only an empowered FSSAI Designated Officer, Food Safety Officer, Food Analyst, Adjudicating Officer, or CCPA/Consumer Commission can establish a verified violation after inspecting the pack, laboratory analysis, and regulatory exemptions.';

export const PRIVACY_AND_EVIDENCE_NOTICE =
  'Preparation notes stay strictly local in your browser. Redact personal identifiers (name, phone, email, Aadhaar, PAN, order/UPI IDs) before saving or sharing drafts, while preserving unredacted invoices and the intact physical pack/batch details strictly for official FSSAI or Consumer Commission submission.';

export const CONCERN_PATHWAYS = Object.freeze({
  ALLERGEN_DECLARATION_CONCERN: 'allergen_declaration_concern',
  MISLEADING_HEALTH_CLAIM: 'misleading_health_claim',
  GENERAL_FOOD_SAFETY_INCIDENT: 'general_food_safety_incident',
  ACUTE_MEDICAL_EMERGENCY: 'acute_medical_emergency',
});

export const OBSERVATION_CLASSIFICATIONS = Object.freeze({
  SUSPECTED_MISSING_ALLERGEN_DECLARATION: 'suspected_missing_allergen_declaration',
  SUSPECTED_MISLEADING_HEALTH_OR_DISEASE_CLAIM: 'suspected_misleading_health_or_disease_claim',
  SUSPECTED_MISLEADING_NUTRITION_OR_BRAND_CLAIM: 'suspected_misleading_nutrition_or_brand_claim',
  SUSPECTED_MANDATORY_LABEL_OMISSION: 'suspected_mandatory_label_omission',
  SUSPECTED_GENERAL_FOOD_SAFETY_INCIDENT: 'suspected_general_food_safety_incident',
  ACUTE_MEDICAL_EMERGENCY_PRIORITY: 'acute_medical_emergency_priority',
  INCOMPLETE_LABEL_CANNOT_INFER_SAFETY: 'incomplete_label_cannot_infer_safety',
  INSUFFICIENT_OBSERVATION_DETAILS: 'insufficient_observation_details',
});

/**
 * Eight specified food allergen groups under FSSAI (Labelling and Display)
 * Regulations, 2020, Regulation 5(14).
 */
export const FSSAI_SPECIFIED_ALLERGENS = Object.freeze([
  Object.freeze({
    id: 'gluten_cereals',
    label: 'Cereals containing gluten',
    declaredAs: 'Specific cereal name (e.g., Wheat, Rye, Barley, Oats, Spelt)',
    ruleRef: 'Labelling & Display Reg. 5(14)(i)',
    examples: 'Wheat, rye, barley, oats, spelt, or their hybridized strains and products thereof',
    statutoryExemptions:
      'Wheat-based glucose syrups including dextrose, wheat-based maltodextrins, glucose syrups based on barley, and cereals used for making alcoholic distillates.',
  }),
  Object.freeze({
    id: 'crustaceans',
    label: 'Crustaceans and their products',
    declaredAs: 'Crustacean',
    ruleRef: 'Labelling & Display Reg. 5(14)(ii)',
    examples: 'Prawns, shrimp, crab, lobster, crayfish, and crustacean extracts/powders',
    statutoryExemptions: 'None specified under Reg. 5(14) beyond general derived-oil/self-evident rules.',
  }),
  Object.freeze({
    id: 'milk',
    label: 'Milk and milk products',
    declaredAs: 'Milk',
    ruleRef: 'Labelling & Display Reg. 5(14)(iii)',
    examples: 'Milk, whey, casein, caseinate, lactose, butter, ghee, paneer, milk solids',
    statutoryExemptions:
      'Single-ingredient milk/milk products whose food name itself clearly identifies milk; whey used for alcoholic distillates where protein is removed.',
  }),
  Object.freeze({
    id: 'eggs',
    label: 'Eggs and egg products',
    declaredAs: 'Egg',
    ruleRef: 'Labelling & Display Reg. 5(14)(iv)',
    examples: 'Whole egg, egg white/albumin, egg yolk, egg powder, mayonnaise with egg',
    statutoryExemptions: 'Self-evident standalone eggs.',
  }),
  Object.freeze({
    id: 'fish',
    label: 'Fish and fish products',
    declaredAs: 'Fish',
    ruleRef: 'Labelling & Display Reg. 5(14)(v)',
    examples: 'Fish, fish sauce, surimi, fish gelatin/oil ingredients containing allergenic protein',
    statutoryExemptions: 'Refined fish oil/gelatin used strictly where exempted by regulatory provisos.',
  }),
  Object.freeze({
    id: 'peanuts_and_tree_nuts',
    label: 'Peanuts, tree nuts and their products',
    declaredAs: 'Nuts (or Peanut / specific tree nut)',
    ruleRef: 'Labelling & Display Reg. 5(14)(vi)',
    examples: 'Peanuts/groundnuts, almonds, cashews, walnuts, pistachios, hazelnuts, pecans',
    statutoryExemptions:
      'Refined peanut/nut oils where allergenic protein is removed during refining, and standalone raw nuts.',
  }),
  Object.freeze({
    id: 'soybeans',
    label: 'Soybeans and their products',
    declaredAs: 'Soy',
    ruleRef: 'Labelling & Display Reg. 5(14)(vii)',
    examples: 'Soy flour, soy protein isolate/concentrate, tofu, soy sauce, soy lecithin (if protein remains)',
    statutoryExemptions: 'Fully refined soybean oil and natural mixed tocopherols/phytosterols derived therefrom.',
  }),
  Object.freeze({
    id: 'sulphite',
    label: 'Sulphite in concentrations of 10 mg/kg or more',
    declaredAs: 'Sulphite',
    ruleRef: 'Labelling & Display Reg. 5(14)(viii)',
    examples: 'Sulphur dioxide, sodium/potassium metabisulphite in dried fruits, juices, wines, or snacks (>= 10 mg/kg)',
    statutoryExemptions: 'Concentrations below 10 mg/kg (as total SO2) do not trigger mandatory Reg. 5(14) declaration.',
  }),
]);

export const ALLERGEN_LABELLING_EXEMPTIONS = Object.freeze([
  Object.freeze({
    id: 'derived_oils_and_distillates',
    ruleRef: 'Reg. 5(14) Proviso',
    title: 'Refined Derived Oils & Distilled Alcoholic Beverages',
    explanation:
      'Mandatory "Contains ..." declaration is exempted for refined oils and distilled alcoholic beverages derived from listed allergenic ingredients where processing removes allergenic proteins.',
  }),
  Object.freeze({
    id: 'inherently_allergenic_single_food',
    ruleRef: 'Reg. 5(14) Proviso',
    title: 'Food Product That Is Itself the Listed Allergen',
    explanation:
      'When the pre-packaged food itself is a single self-evident allergen (for example, a plain carton of milk or a pack of raw peanuts), repeating a separate "Contains" line is not required because the food name itself declares it.',
  }),
  Object.freeze({
    id: 'raw_agricultural_commodities',
    ruleRef: 'Reg. 5(14) & Scope Proviso',
    title: 'Unprocessed Raw Agricultural Commodities',
    explanation:
      'Unprocessed raw agricultural commodities sold in bulk/unpackaged form fall outside pre-packaged allergen declaration rules, though missing basic safety disclosures should still never be assumed allergen-safe.',
  }),
  Object.freeze({
    id: 'precautionary_may_contain',
    ruleRef: 'FSSAI Labelling & Display Guidance / FAQs',
    title: 'Cross-Contamination Precautionary Statements ("May Contain...")',
    explanation:
      'Phrases like "May contain traces of..." or "Manufactured in a facility that also processes..." indicate potential unintended cross-contact rather than intentional ingredients; they require careful clinician guidance for severe allergies.',
  }),
]);

/**
 * Mandatory pre-packaged food label fields under FSSAI (Labelling and Display)
 * Regulations, 2020.
 */
export const MANDATORY_LABEL_FIELDS = Object.freeze([
  Object.freeze({
    id: 'name_of_food',
    ruleRef: 'Reg. 5(1)',
    title: 'Name of the Food',
    category: 'identity',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Must state the true nature of the food and be specific (not generic or deceptive). When the food is processed or a compound product, the name must not create a false impression of an unpresent primary ingredient.',
  }),
  Object.freeze({
    id: 'list_of_ingredients',
    ruleRef: 'Reg. 5(2)',
    title: 'List of Ingredients (Descending Order)',
    category: 'composition',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Must be headed "Ingredients:" and listed in descending order of composition by weight or volume at the time of manufacture. Compound ingredients (>5%) must break down their sub-ingredients; food additives must show functional class and INS number or specific name.',
  }),
  Object.freeze({
    id: 'nutritional_information',
    ruleRef: 'Reg. 5(3)',
    title: 'Nutritional Information & % RDA Contribution',
    category: 'nutrition',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Must declare nutrients per 100 g or 100 ml and per serve: energy (kcal), protein, carbohydrate, total sugars, added sugars, total fat, saturated fat, trans fat, cholesterol (where applicable), and sodium, alongside percentage contribution to Recommended Dietary Allowance (% RDA) per serve.',
  }),
  Object.freeze({
    id: 'veg_nonveg_logo',
    ruleRef: 'Reg. 5(4)',
    title: 'Vegetarian / Non-Vegetarian Symbol',
    category: 'classification',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Must display a green filled circle inside a green square (Vegetarian) or a brown filled triangle inside a brown square (Non-Vegetarian, including egg/animal-derived ingredients) prominently on the front/principal display panel.',
  }),
  Object.freeze({
    id: 'food_additives_declaration',
    ruleRef: 'Reg. 5(5)',
    title: 'Declaration Regarding Food Additives',
    category: 'composition',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Permitted colours, flavours ("NATURAL", "NATURE-IDENTICAL", "ARTIFICIAL"), preservatives, sweeteners, and stabilizers must be declared with functional class and specific name or INS number.',
  }),
  Object.freeze({
    id: 'fbo_name_address',
    ruleRef: 'Reg. 5(6)',
    title: 'Name and Complete Address of Brand Owner / Manufacturer / Packer / Importer',
    category: 'traceability',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Must clearly declare the name and complete postal address of the brand owner and/or manufacturer, packer, or importer responsible for the food product.',
  }),
  Object.freeze({
    id: 'fssai_logo_and_licence',
    ruleRef: 'Reg. 5(7)',
    title: 'FSSAI Logo and 14-Digit Licence / Registration Number',
    category: 'traceability',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Must display the FSSAI logo together with the 14-digit FSSAI Licence or Registration number of the brand owner/manufacturer/importer (prefix 1 = Registration, 2 = State Licence, 3 = Central Licence), verifiable on FoSCoS.',
  }),
  Object.freeze({
    id: 'net_quantity_and_mrp',
    ruleRef: 'Reg. 5(8) & Legal Metrology (PC) Rules, 2011',
    title: 'Net Quantity, Retail Sale Price (MRP) & Consumer Care',
    category: 'commercial',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Net weight/volume/count, tax-inclusive MRP, and consumer care contact details must appear in accordance with Legal Metrology (Packaged Commodities) Rules, 2011.',
  }),
  Object.freeze({
    id: 'lot_code_batch_id',
    ruleRef: 'Reg. 5(9)',
    title: 'Lot / Code / Batch Identification',
    category: 'traceability',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: false,
    summary:
      'Every retail pack must carry an identifiable batch, lot, or code number enabling product traceability and recall if a safety or allergen defect is discovered.',
  }),
  Object.freeze({
    id: 'date_marking',
    ruleRef: 'Reg. 5(10)',
    title: 'Date Marking (Mfg/Packing Date & Use-By / Expiry / Best Before)',
    category: 'safety_shelf_life',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Must show Date of Manufacture or Packaging and "Expiry Date" / "Use By" (strict microbiological safety cutoff) or "Best Before" along with storage conditions where shelf life depends on temperature/humidity.',
  }),
  Object.freeze({
    id: 'country_of_origin',
    ruleRef: 'Reg. 5(11)',
    title: 'Country of Origin (For Imported Foods)',
    category: 'traceability',
    mandatoryForPrePackaged: false,
    ecommerceApplicable: true,
    summary:
      'Imported packaged foods must declare the Country of Origin and the Indian importer’s name, address, and 14-digit FSSAI Central Licence number.',
  }),
  Object.freeze({
    id: 'instructions_for_use',
    ruleRef: 'Reg. 5(12)',
    title: 'Instructions for Use & Storage Conditions',
    category: 'safety_shelf_life',
    mandatoryForPrePackaged: false,
    ecommerceApplicable: true,
    summary:
      'Mandatory whenever specific preparation, reconstitution, boiling, or refrigeration steps are necessary to ensure safe consumption.',
  }),
  Object.freeze({
    id: 'allergen_declaration',
    ruleRef: 'Reg. 5(14)',
    title: 'Food Allergen Declaration ("Contains ...")',
    category: 'allergen',
    mandatoryForPrePackaged: true,
    ecommerceApplicable: true,
    summary:
      'Whenever any of the 8 specified allergen-causing ingredients (gluten cereals, crustaceans, milk, eggs, fish, peanuts/tree nuts, soybeans, sulphite >= 10 mg/kg) are present as ingredients, the label must separately state: "Contains ............... (Name of allergy-causing ingredients)".',
  }),
  Object.freeze({
    id: 'specific_mandatory_warnings',
    ruleRef: 'Reg. 5(13) & Schedule II',
    title: 'Specific Statutory Warnings (Sweeteners, Caffeine, Polyols, Infant Foods)',
    category: 'warnings',
    mandatoryForPrePackaged: false,
    ecommerceApplicable: true,
    summary:
      'Products containing artificial sweeteners (e.g., aspartame, sucralose, acesulfame potassium), high caffeine, polyols, or meant for infants/special dietary uses must display prescribed Schedule II warning statements.',
  }),
]);

/**
 * Health, nutrition, and brand-adjective claim rules under FSSAI (Advertising
 * and Claims) Regulations, 2018 and CCPA Guidelines, 2022.
 */
export const HEALTH_AND_NUTRITION_CLAIM_RULES = Object.freeze([
  Object.freeze({
    id: 'truthful_substantiation',
    ruleRef: 'Advertising & Claims Reg. 4 & FSSA Section 53',
    title: 'General Truthfulness & Scientific Substantiation',
    claimType: 'general_advertising',
    summary:
      'Every claim on a pack, QR/website, or advertisement must be truthful, unambiguous, non-deceptive, and backed by scientific evidence; misleading advertisements attract penalties up to Rs. 10 lakh under Section 53 of FSSA, 2006.',
    redFlags: Object.freeze([
      'Exaggerated clinical benefits without disclosed study conditions',
      'Fine-print disclaimers that contradict bold front-of-pack claims',
      'Missing nutrition table values for nutrients highlighted on the front panel',
    ]),
  }),
  Object.freeze({
    id: 'prohibited_disease_cure_claims',
    ruleRef: 'Advertising & Claims Reg. 10 & 11',
    title: 'Prohibition on Unapproved Disease Prevention, Treatment, or Cure Claims',
    claimType: 'disease_or_health_claim',
    summary:
      'Packaged foods cannot claim to prevent, treat, alleviate, or cure any human disease, disorder, or medical condition (such as diabetes, cancer, heart disease, hypertension, or thyroid disorders) unless it is an explicitly approved Reduction of Disease Risk claim under FSSAI rules.',
    redFlags: Object.freeze([
      '"Cures diabetes / controls blood sugar / reverses fatty liver"',
      '"Prevents heart attacks / cancer / boosts immunity against infections"',
      'Implied medical endorsement or doctor/hospital imagery without statutory basis',
    ]),
  }),
  Object.freeze({
    id: 'nutrition_content_thresholds',
    ruleRef: 'Advertising & Claims Reg. 7 & Schedule I',
    title: 'Nutrition Content Claims ("Low Fat", "Sugar Free", "High Protein")',
    claimType: 'nutrition_claim',
    summary:
      'Quantitative nutrition claims ("low fat", "fat free", "sugar free", "source of protein", "high fibre") are lawful only if the food strictly satisfies Schedule I per-100 g / per-100 ml / per-kcal limits and declares the claimed nutrient in the Nutrition Table.',
    redFlags: Object.freeze([
      '"High protein" or "rich in fibre" without meeting Schedule I minimum thresholds',
      '"Zero trans fat" while containing > 0.2 g trans fat per 100 g/ml',
      '"Low sugar" claims contradicted by high total/added sugars in the nutrition panel',
    ]),
  }),
  Object.freeze({
    id: 'non_addition_sugar_sodium_claims',
    ruleRef: 'Advertising & Claims Reg. 8',
    title: 'Non-Addition Claims ("No Added Sugar" / "No Added Salt")',
    claimType: 'non_addition_claim',
    summary:
      '"No added sugar" is disallowed if any sugar, honey, jaggery, malt, or concentrated fruit juice used for sweetening is added; if the food naturally contains sugars, the label must state "Contains naturally occurring sugars" where required.',
    redFlags: Object.freeze([
      '"No added sugar" on packs containing jaggery, dates syrup, maltodextrin, or fruit concentrate',
      'Missing "Contains naturally occurring sugars" clarification alongside non-addition claims',
    ]),
  }),
  Object.freeze({
    id: 'restricted_brand_adjectives',
    ruleRef: 'Advertising & Claims Reg. 4 & 12 + FSSAI Directions',
    title: 'Restricted Brand Adjectives ("Natural", "Pure", "Fresh", "100%", "Health Drink", "ORS")',
    claimType: 'brand_or_descriptor_claim',
    summary:
      'Descriptors like "Natural", "Fresh", "Pure", "Original", "Traditional", "Authentic", "Real", and "100%" are strictly restricted if the food is reconstituted, contains additives, or is processed beyond limits. Regulatory directions also bar calling non-WHO-formula beverages "ORS", bar misleading "100% fruit juice" claims on reconstituted/sweetened packs, and restrict unsubstantiated "health drink" branding.',
    redFlags: Object.freeze([
      'Using "Natural", "Pure", or "Real" as part of a brand name without mandatory disclaimer when artificial flavours/additives exist',
      'Labeling sugar-heavy beverages as "ORS" or "Health Drink"',
      '"100% fruit juice" on reconstituted concentrate with added sugar or water without permitted declaration',
    ]),
  }),
]);

/**
 * Explicit separation between Allergen Declaration Concerns, Misleading Health
 * Claims, General Food-Safety Incidents, and Acute Medical Emergencies.
 */
export const PATHWAY_SEPARATION_MATRIX = Object.freeze([
  Object.freeze({
    pathway: CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
    title: 'Allergen Declaration / Misbranding Concern',
    statutoryBasis:
      'FSSAI (Labelling & Display) Regulations, 2020 — Reg. 5(14) & FSSA Section 52 (Misbranded Food)',
    whenToUse:
      'A pre-packaged food contains one of the 8 specified allergens in its ingredient list (or has a suspected undeclared allergen) without a mandatory "Contains ..." declaration, or omits/obscures mandatory allergen labelling.',
    primaryAuthority: 'FSSAI Food Safety Connect / FoSCoS & State Food Safety Designated Officer',
    secondaryAuthority: 'Brand Consumer Care & National Consumer Helpline (1915)',
    distinctionFromGeneralSafety:
      'Focuses on mandatory ingredient/allergen disclosure accuracy on the label (even if the food itself is unspoiled and safe for non-allergic consumers), whereas general food-safety incidents involve spoilage, contamination, foreign matter, or unsafe processing.',
    medicalDisclaimer:
      'Does NOT diagnose personal allergies or determine whether a food is safe for an individual consumer.',
  }),
  Object.freeze({
    pathway: CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
    title: 'Misleading Health, Nutrition, or Brand-Adjective Claim',
    statutoryBasis:
      'FSSAI (Advertising & Claims) Regulations, 2018 — Reg. 4, 7–12; FSSA Section 53; CCPA Misleading Ads Guidelines, 2022',
    whenToUse:
      'A packaged food makes unapproved disease-cure/prevention claims, false "no added sugar" / "high protein" / "100%" claims, calls a sugary beverage "ORS" or "health drink", or hides contradictory nutrition facts in fine print.',
    primaryAuthority: 'FSSAI Food Safety Connect / FoSCoS & National Consumer Helpline (NCH / GAMA)',
    secondaryAuthority: 'CCPA (Department of Consumer Affairs) & e-Jagriti Consumer Commission',
    distinctionFromGeneralSafety:
      'Targets deceptive marketing, unsubstantiated health claims, and nutrition misrepresentation rather than physical spoilage or hygiene contamination.',
    medicalDisclaimer:
      'Does NOT evaluate personal health suitability or substitute for clinical nutrition advice.',
  }),
  Object.freeze({
    pathway: CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    title: 'General Food-Safety Incident (Spoilage, Contamination, Adulteration, Illness)',
    statutoryBasis:
      'Food Safety and Standards Act, 2006 — Sections 40, 51, 54, 56, 59 & 65 (Substandard / Extraneous Matter / Unsafe Food)',
    whenToUse:
      'Visible mould, foul odour, bloated/leaking pouch, insects/glass/plastic/foreign matter, suspected chemical adulteration, sale past Use-By/Expiry date, or suspected foodborne illness after consumption.',
    primaryAuthority: 'FSSAI Food Safety Connect / FoSCoS (Urgent Food Safety Officer Inspection & Sampling)',
    secondaryAuthority: 'District Food Safety Designated Officer / State Food Safety Commissioner',
    distinctionFromGeneralSafety:
      'This IS the general food-safety incident track requiring urgent lot inspection, cold/intact sample preservation, and FSO sampling under Section 40/59—distinct from label-only allergen or health-claim complaints.',
    medicalDisclaimer:
      'Anyone experiencing foodborne illness symptoms must seek medical evaluation promptly rather than waiting for FSO inspection.',
  }),
  Object.freeze({
    pathway: CONCERN_PATHWAYS.ACUTE_MEDICAL_EMERGENCY,
    title: 'Acute Allergic Reaction or Food-Poisoning Medical Emergency',
    statutoryBasis: 'Emergency Medical Response (ERSS 112 / Ambulance 108)',
    whenToUse:
      'Difficulty breathing, throat/lip/tongue swelling, dizziness, widespread hives, severe vomiting, or suspected anaphylaxis after eating a packaged food.',
    primaryAuthority: 'Emergency Medical Services (112 / 108) & Nearest Hospital Emergency Department',
    secondaryAuthority: 'Report product batch/label to FSSAI FoSCoS only AFTER medical stabilization',
    distinctionFromGeneralSafety:
      'Immediate life-safety emergency care comes strictly first; regulatory portals do NOT provide emergency medical triage.',
    medicalDisclaimer:
      'Call 112 / 108 or go to the nearest emergency room immediately.',
  }),
]);

export const PRODUCT_LABEL_EVIDENCE_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'front_pdp_photo',
    title: 'Clear Photo of Front Principal Display Panel (PDP)',
    mandatory: true,
    relevantPathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    instruction:
      'Capture the entire front pack showing brand name, product name, veg/non-veg symbol, net quantity, and any highlighted health or nutrition claims.',
  }),
  Object.freeze({
    id: 'ingredients_and_allergen_box_photo',
    title: 'Macro Photo of Complete Ingredients List & "Contains ..." Allergen Box',
    mandatory: true,
    relevantPathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    instruction:
      'Photograph the entire ingredients panel and any "Contains ..." or "May contain..." box cleanly in good light with zero cropped edges.',
  }),
  Object.freeze({
    id: 'nutrition_table_and_claims_photo',
    title: 'Photo of Nutrition Information Table, % RDA & Claim Disclaimers',
    mandatory: false,
    relevantPathways: Object.freeze([
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
    ]),
    instruction:
      'Capture the per-100 g / per-serve nutrition panel (energy, sugars, sodium, fats, protein) plus any fine-print asterisk disclaimers.',
  }),
  Object.freeze({
    id: 'fssai_licence_and_fbo_photo',
    title: 'Photo of 14-Digit FSSAI Licence Number & Manufacturer/Importer Address',
    mandatory: true,
    relevantPathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    instruction:
      'Capture the FSSAI logo and 14-digit licence/registration number along with manufacturer, packer, or importer address for FoSCoS lookup.',
  }),
  Object.freeze({
    id: 'batch_and_date_marking_photo',
    title: 'Photo of Batch / Lot Number, Manufacture Date & Use-By / Best-Before Date',
    mandatory: true,
    relevantPathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    instruction:
      'Capture the printed/embossed lot/batch code and date marking clearly so Food Safety Officers can trace the production lot.',
  }),
  Object.freeze({
    id: 'ecommerce_listing_screenshot',
    title: 'Dated E-Commerce Product Page Screenshot (If Bought Online)',
    mandatory: false,
    relevantPathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
    ]),
    instruction:
      'Save a screenshot showing advertised health claims, ingredient/allergen disclosures shown on the webpage, seller name, and listing URL without personal query tokens.',
  }),
  Object.freeze({
    id: 'purchase_invoice_redacted',
    title: 'Itemized Purchase Bill / GST Invoice (Redact Personal PII Before Sharing)',
    mandatory: true,
    relevantPathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    instruction:
      'Keep the full bill for official portal upload; mask phone numbers, addresses, and payment/UPI details before sharing any draft notes.',
  }),
  Object.freeze({
    id: 'intact_sample_pack_preservation',
    title: 'Preserve Original Pack / Remaining Sample Safely',
    mandatory: true,
    relevantPathways: Object.freeze([
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
    ]),
    instruction:
      'Do not discard the wrapper or batch label. For general food-safety contamination/spoilage incidents, keep a sealed/refrigerated sample (plus an unopened twin pack from the same batch if available) for Food Safety Officer inspection.',
  }),
]);

export const OFFICIAL_REFERRAL_LINKS = Object.freeze([
  Object.freeze({
    id: 'fssai-food-safety-connect',
    authority: 'FSSAI Food Safety Connect / FoSCoS Consumer Grievance Portal',
    shortName: 'FSSAI FoSCoS Grievance',
    officialUrl: 'https://foscos.fssai.gov.in/consumergrievance/',
    alternateOfficialUrl: 'https://foscos.fssai.gov.in',
    helpline: '1800-11-2100',
    isOfficial: true,
    lastVerified: '2026-12-19',
    applicablePathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    scope:
      'Primary statutory portal for reporting missing allergen declarations (Reg. 5(14)), misbranded packs (Section 52), misleading food claims (Section 53), and general food-safety incidents (spoilage, adulteration, foreign matter, expired stock).',
  }),
  Object.freeze({
    id: 'foscos-licence-verify',
    authority: 'FSSAI FoSCoS — Verify 14-Digit Food Business Licence / Registration',
    shortName: 'FoSCoS Licence Check',
    officialUrl: 'https://foscos.fssai.gov.in/check-your-license-registration',
    helpline: '1800-11-2100',
    isOfficial: true,
    lastVerified: '2026-12-19',
    applicablePathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    scope:
      'Verify whether the 14-digit FSSAI Licence or Registration number printed on the food pack is active and matches the named manufacturer, packer, or importer.',
  }),
  Object.freeze({
    id: 'fssai-regulations-portal',
    authority: 'Food Safety and Standards Authority of India (FSSAI) — Official Portal & Regulations',
    shortName: 'FSSAI Official Portal',
    officialUrl: 'https://www.fssai.gov.in',
    helpline: '1800-11-2100',
    isOfficial: true,
    lastVerified: '2026-12-19',
    applicablePathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    scope:
      'Official compendium for Food Safety and Standards (Labelling and Display) Regulations, 2020, Advertising and Claims Regulations, 2018, and statutory advisories/directions.',
  }),
  Object.freeze({
    id: 'national-consumer-helpline',
    authority: 'National Consumer Helpline (NCH / INGRAM) & GAMA Intake',
    shortName: 'National Consumer Helpline',
    officialUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000',
    isOfficial: true,
    lastVerified: '2026-12-19',
    applicablePathways: Object.freeze([
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
    ]),
    scope:
      'Consumer complaint intake for misleading advertisements, deceptive front-of-pack health/nutrition claims, e-commerce disclosure gaps, and refund/replacement grievances.',
  }),
  Object.freeze({
    id: 'doca-ccpa',
    authority: 'Department of Consumer Affairs & Central Consumer Protection Authority (CCPA)',
    shortName: 'DoCA / CCPA',
    officialUrl: 'https://consumeraffairs.gov.in',
    helpline: '1915',
    isOfficial: true,
    lastVerified: '2026-12-19',
    applicablePathways: Object.freeze([CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM]),
    scope:
      'Policy and CCPA enforcement framework under the Consumer Protection Act, 2019 & CCPA Guidelines for Prevention of Misleading Advertisements and Endorsements, 2022.',
  }),
  Object.freeze({
    id: 'e-jagriti-commission',
    authority: 'e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commission)',
    shortName: 'e-Jagriti / e-Daakhil',
    officialUrl: 'https://e-jagriti.gov.in',
    alternateOfficialUrl: 'https://edaakhil.nic.in',
    isOfficial: true,
    lastVerified: '2026-12-19',
    applicablePathways: Object.freeze([
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    scope:
      'Formal consumer dispute filing for defective goods, misleading advertisements, or unfair trade practices where refund or statutory compensation is sought.',
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    authority: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    shortName: 'CPGRAMS',
    officialUrl: 'https://pgportal.gov.in',
    isOfficial: true,
    lastVerified: '2026-12-19',
    applicablePathways: Object.freeze([
      CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
    ]),
    scope:
      'Administrative escalation if a statutory FSSAI or Consumer Affairs grievance receives no timely official action.',
  }),
]);

export const SUSPECTED_VS_VERIFIED_COMPARISON = Object.freeze([
  Object.freeze({
    dimension: 'Label Missing "Contains ..." Line',
    consumerObservation: 'Suspected allergen-declaration omission (requires check against Reg. 5(14) list & exemptions)',
    officialDetermination:
      'Designated Officer / Food Analyst verifies formulation, derived-oil/self-evident exemption, and Section 52 misbranding liability',
  }),
  Object.freeze({
    dimension: 'Bold Health / "No Added Sugar" / "100%" Claim',
    consumerObservation: 'Suspected misleading health or nutrition claim',
    officialDetermination:
      'FSSAI / CCPA evaluates scientific substantiation, Schedule I thresholds, and Section 53 / CCPA 2022 compliance',
  }),
  Object.freeze({
    dimension: 'Spoilage, Foreign Matter, or Off-Odour',
    consumerObservation: 'Suspected general food-safety incident',
    officialDetermination:
      'Food Safety Officer draws sealed statutory samples for accredited Food Analyst testing under Section 40 / 47',
  }),
  Object.freeze({
    dimension: 'Missing / Blurry / Partial Pack Photos',
    consumerObservation: 'Incomplete label — CANNOT infer safety or allergen-free status',
    officialDetermination:
      'Consumer must obtain full physical pack inspection or discard/avoid until verified with manufacturer or clinician',
  }),
]);

const MEDICAL_ADVICE_PATTERNS = Object.freeze([
  /\b(?:can i eat|is it safe for me|safe for my (?:child|kid|son|daughter|baby|mother|father)|should i eat)\b/i,
  /\b(?:diagnose|diagnosis|symptom|rash|hives|anaphylaxis|swelling|epipen|antihistamine|dosage|prescribe|medication)\b/i,
  /\b(?:how much (?:gluten|peanut|milk|sugar|sodium)|safe threshold|tolerable limit|meal plan|diet chart)\b/i,
  /\b(?:cure my|treat my|diabetic diet|allergy test)\b/i,
]);

const ACCUSATORY_TERMS = Object.freeze([
  ['fraudulent', 'suspected misleading'],
  ['fraud', 'suspected misrepresentation'],
  ['criminal', 'suspected statutory non-compliance'],
  ['poisoning', 'suspected food-safety hazard'],
  ['poisonous', 'suspected unsafe'],
  ['scam', 'suspected deceptive claim'],
  ['guilty', 'subject to official review'],
  ['illegal', 'suspected non-compliant'],
]);

const SENSITIVE_PII_DETECTORS = Object.freeze([
  ['email', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
  ['phone', /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/],
  ['aadhaar', /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/],
  ['pan', /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i],
  ['reference_id', /\b(?:SRV|GRV|TKN)-[A-Z0-9-]{4,}\b/i],
  ['secret_token', /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]+\b|\beyJ[A-Za-z0-9_-]{6,}/],
]);

/**
 * Validates that a URL is an official HTTPS Indian government (.gov.in or .nic.in) domain.
 */
export function isOfficialGovUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host.endsWith('.gov.in') || host.endsWith('.nic.in');
  } catch {
    return false;
  }
}

/**
 * Validates a strict calendar ISO date (YYYY-MM-DD).
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Evaluates source freshness relative to a reference date.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerifiedDate)) {
    return { status: 'stale', ageDays: null, label: 'Missing or invalid verification date' };
  }
  const verifiedMs = Date.parse(`${lastVerifiedDate.trim()}T00:00:00Z`);
  let refDate;
  if (referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())) {
    refDate = Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate()
    );
  } else if (typeof referenceDate === 'string' && isValidIsoDate(referenceDate)) {
    refDate = Date.parse(`${referenceDate.trim()}T00:00:00Z`);
  } else {
    return { status: 'stale', ageDays: null, label: 'Invalid reference date' };
  }

  const ageDays = Math.floor((refDate - verifiedMs) / 86400000);
  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, label: 'Future-dated verification timestamp' };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, label: `Verified ${ageDays} day(s) ago` };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return { status: 'aging', ageDays, label: `Verified ${ageDays} days ago — re-check recent circulars` };
  }
  return { status: 'stale', ageDays, label: `Stale (${ageDays} days old) — verify on FSSAI portal` };
}

/**
 * Returns source version and freshness metadata for display in UI and reports.
 */
export function getSourceVersionDisplay({ referenceDate = new Date() } = {}) {
  return {
    ...SOURCE_VERSION_INFO,
    freshness: evaluateSourceFreshness(SOURCE_VERSION_INFO.lastVerified, referenceDate),
  };
}

/**
 * Detects sensitive PII or secret tokens in free-text input.
 */
export function detectSensitivePII(text = '') {
  if (typeof text !== 'string' || !text.trim()) return [];
  return SENSITIVE_PII_DETECTORS.filter(([, re]) => re.test(text)).map(([kind]) => kind);
}

/**
 * Sanitizes and truncates consumer-supplied text using the shared dataMinimization helper.
 */
export function sanitizeReportText(text = '', maxLength = MAX_NOTE_LENGTH) {
  if (typeof text !== 'string') return '';
  const withoutControlChars = Array.from(text, (ch) => {
    const code = ch.charCodeAt(0);
    return code < 32 || code === 127 ? ' ' : ch;
  }).join('');
  const cleaned = minimizeForExternal(withoutControlChars.trim());
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLength - 3))}...`;
}

/**
 * Neutralizes accusatory phrasing into objective suspected-concern terminology.
 */
export function neutralizeAccusatoryLanguage(text = '') {
  const sanitized = sanitizeReportText(text);
  if (!sanitized) return { text: '', reframedTerms: [] };
  let updated = sanitized;
  const reframedTerms = [];
  for (const [term, replacement] of ACCUSATORY_TERMS) {
    const regex = new RegExp(`\\b${term}\\b`, 'gi');
    if (regex.test(updated)) {
      reframedTerms.push(term.toLowerCase());
      updated = updated.replace(regex, replacement);
    }
  }
  return { text: updated, reframedTerms };
}

/**
 * Validates the 14-digit FSSAI Licence / Registration Number format.
 */
export function validateFssaiLicenceNumber(rawNumber) {
  if (rawNumber === null || rawNumber === undefined) {
    return { valid: false, reason: 'missing', licenceNumber: '', tier: null };
  }
  const digits = String(rawNumber).replace(/[\s-]/g, '');
  if (!/^\d{14}$/.test(digits)) {
    return {
      valid: false,
      reason: 'must_be_14_digits',
      licenceNumber: digits,
      tier: null,
      verifyUrl: 'https://foscos.fssai.gov.in/check-your-license-registration',
    };
  }
  const prefixMap = {
    '1': 'Basic Registration (Small/Petty FBO)',
    '2': 'State Licence',
    '3': 'Central Licence (Large / Importer / E-Commerce)',
  };
  const tier = prefixMap[digits[0]] || 'Other / Check on FoSCoS';
  return {
    valid: true,
    reason: null,
    licenceNumber: digits,
    tier,
    verifyUrl: 'https://foscos.fssai.gov.in/check-your-license-registration',
  };
}

/**
 * Explains mandatory packaged-food label fields and allergen rules under
 * FSSAI (Labelling and Display) Regulations, 2020.
 */
export function explainFoodPackLabelFields({
  isImported = false,
  hasSpecialPreparationOrStorage = false,
  hasSweetenerCaffeineOrPolyols = false,
  isEcommerceListing = false,
  categoryFilter = null,
} = {}) {
  const applicableFields = MANDATORY_LABEL_FIELDS.filter((field) => {
    if (categoryFilter && field.category !== categoryFilter) return false;
    if (field.id === 'country_of_origin') return Boolean(isImported);
    if (field.id === 'instructions_for_use') return Boolean(hasSpecialPreparationOrStorage);
    if (field.id === 'specific_mandatory_warnings') return Boolean(hasSweetenerCaffeineOrPolyols);
    if (isEcommerceListing && !field.ecommerceApplicable) return false;
    return true;
  });

  return {
    regulationRef: SOURCE_VERSION_INFO.labellingRegulations,
    officialPortalUrl: 'https://www.fssai.gov.in',
    applicableFields,
    specifiedAllergens: FSSAI_SPECIFIED_ALLERGENS,
    allergenFormatRule:
      'Must appear separately as: "Contains ............... (Name of allergy-causing ingredients)" whenever any of the 8 specified allergen groups are present.',
    allergenExemptions: ALLERGEN_LABELLING_EXEMPTIONS,
    ecommerceNote: isEcommerceListing
      ? 'Mandatory food information (except batch/lot and specific dynamic pack dates prior to dispatch) must be displayed prior to purchase, and the delivered physical pack must carry every mandatory Regulation 5 field.'
      : null,
  };
}

/**
 * Explains FSSAI (Advertising and Claims) Regulations, 2018 and CCPA misleading-claim rules.
 */
export function explainHealthAndNutritionClaimRules({ claimType = null } = {}) {
  const rules = claimType
    ? HEALTH_AND_NUTRITION_CLAIM_RULES.filter((r) => r.claimType === claimType)
    : HEALTH_AND_NUTRITION_CLAIM_RULES;
  return {
    regulationRef: SOURCE_VERSION_INFO.claimsRegulations,
    supplementaryRef: SOURCE_VERSION_INFO.supplementaryGuidelines,
    officialPortalUrl: 'https://www.fssai.gov.in',
    consumerHelplineUrl: 'https://consumerhelpline.gov.in',
    rules,
  };
}

/**
 * Hard guardrail: NEVER infers safety or allergen-free status from an incomplete,
 * blurred, torn, partially photographed, or missing label.
 */
export function evaluateIncompleteLabelSafety(labelSnapshot = {}) {
  const missingCriticalFields = [];

  if (labelSnapshot.labelMissingOrUnreadable) missingCriticalFields.push('readable_physical_label');
  if (labelSnapshot.isLooseOrUnpackaged) missingCriticalFields.push('prepackaged_mandatory_label');
  if (labelSnapshot.hasIngredientsList === false) missingCriticalFields.push('list_of_ingredients');
  if (labelSnapshot.hasAllergenDeclaration === false) {
    missingCriticalFields.push('explicit_allergen_declaration_or_confirmation');
  }
  if (labelSnapshot.hasFssaiLicence === false) missingCriticalFields.push('fssai_14_digit_licence');
  if (labelSnapshot.hasDateMarking === false) missingCriticalFields.push('date_marking_expiry_or_use_by');
  if (labelSnapshot.partiallyCroppedOrBlurry) missingCriticalFields.push('complete_unblurred_label_view');

  const fssaiCheck =
    labelSnapshot.fssaiLicenceNumber !== undefined
      ? validateFssaiLicenceNumber(labelSnapshot.fssaiLicenceNumber)
      : null;
  if (fssaiCheck && !fssaiCheck.valid) {
    missingCriticalFields.push('valid_14_digit_fssai_licence');
  }

  const isIncomplete = missingCriticalFields.length > 0;
  return {
    isIncomplete,
    missingCriticalFields,
    safetyInferenceStatus: isIncomplete ? 'cannot_infer_safety' : 'label_fields_present_still_not_medical_clearance',
    isSafeToConsume: null,
    cannotConfirmAllergenFree: true,
    infersSafetyFromIncompleteLabel: false,
    guidance: isIncomplete
      ? INCOMPLETE_LABEL_SAFETY_NOTICE
      : 'All checked label fields are reported as present, but label presence alone never replaces individualized medical advice or guarantees absence of cross-contact.',
  };
}

/**
 * Hard guardrail: refuses individualized medical, diagnostic, allergen-threshold,
 * or dietary advice and directs clinical questions to qualified professionals.
 */
export function checkMedicalAdviceGuardrail(queryText = '') {
  if (typeof queryText !== 'string' || !queryText.trim()) {
    return {
      refused: false,
      providesMedicalAdvice: false,
      notice: MEDICAL_AND_SAFETY_BOUNDARY_NOTICE,
    };
  }
  const matched = MEDICAL_ADVICE_PATTERNS.some((re) => re.test(queryText));
  if (!matched) {
    return {
      refused: false,
      providesMedicalAdvice: false,
      notice: MEDICAL_AND_SAFETY_BOUNDARY_NOTICE,
    };
  }
  return {
    refused: true,
    providesMedicalAdvice: false,
    reason: 'individualized_medical_or_dietary_advice_prohibited',
    notice: MEDICAL_AND_SAFETY_BOUNDARY_NOTICE,
    clinicalReferral:
      'Consult a qualified Physician, Allergist/Immunologist, or Registered Clinical Dietitian. If anyone has breathing difficulty, swelling, hives, or severe symptoms right now, call 112 / 108 immediately.',
  };
}

/**
 * Classifies a consumer food-pack concern while strictly separating:
 * - Acute Medical Emergencies (112/108)
 * - General Food-Safety Incidents (spoilage, contamination, foreign matter, illness)
 * - Allergen Declaration Concerns (Reg. 5(14) / Section 52)
 * - Misleading Health / Nutrition Claims (2018 Claims Regs / Section 53 / CCPA)
 */
export function classifyFoodPackConcern(input = {}) {
  const medicalGuardrail = checkMedicalAdviceGuardrail(input.queryText || input.notes || '');
  const incompleteSafety = evaluateIncompleteLabelSafety(input);

  if (input.hasAcuteSymptoms || input.isMedicalEmergency) {
    return {
      pathway: CONCERN_PATHWAYS.ACUTE_MEDICAL_EMERGENCY,
      classification: OBSERVATION_CLASSIFICATIONS.ACUTE_MEDICAL_EMERGENCY_PRIORITY,
      legalStatus: 'emergency_medical_care_first',
      isVerifiedViolation: false,
      providesMedicalAdvice: false,
      isSafeToConsume: null,
      summary:
        'Acute symptoms require immediate emergency medical care (call 112 / 108 or visit the nearest hospital emergency department). Only after the person is stabilized should you preserve the pack and submit a food-safety report on FSSAI FoSCoS.',
      primaryRoute: 'ERSS 112 / Ambulance 108',
      medicalGuardrail,
      incompleteSafety,
    };
  }

  if (
    input.hasSpoilageOrMould ||
    input.hasForeignMatter ||
    input.hasSuspectedAdulteration ||
    input.soldPastExpiry ||
    input.hasFoodborneIllness
  ) {
    return {
      pathway: CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
      classification: OBSERVATION_CLASSIFICATIONS.SUSPECTED_GENERAL_FOOD_SAFETY_INCIDENT,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      providesMedicalAdvice: false,
      isSafeToConsume: null,
      summary:
        'Classified under General Food-Safety Incident Reporting (not merely a label-only allergen or claim query). Preserve the pack/remaining sample and report promptly to FSSAI Food Safety Connect / FoSCoS for Food Safety Officer inspection and Section 40/59 sampling.',
      primaryRoute: 'https://foscos.fssai.gov.in/consumergrievance/',
      determinationAuthority: 'FSSAI Designated Officer / Food Safety Officer & Accredited Food Analyst',
      medicalGuardrail,
      incompleteSafety,
    };
  }

  if (
    input.missingAllergenDeclaration ||
    input.suspectedUndeclaredAllergen ||
    input.ambiguousAllergenFormatting
  ) {
    return {
      pathway: CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      classification: OBSERVATION_CLASSIFICATIONS.SUSPECTED_MISSING_ALLERGEN_DECLARATION,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      providesMedicalAdvice: false,
      isSafeToConsume: null,
      summary:
        'Classified under Allergen Declaration Concern (separated from general spoilage/contamination incidents). Check Reg. 5(14) 8 specified allergens and statutory exemptions, never consume an uncertain pack, and report suspected misbranding to FSSAI Food Safety Connect / FoSCoS.',
      primaryRoute: 'https://foscos.fssai.gov.in/consumergrievance/',
      determinationAuthority: 'FSSAI Designated Officer / Adjudicating Officer (Section 52 Misbranded Food)',
      medicalGuardrail,
      incompleteSafety,
    };
  }

  if (input.hasDiseaseCureClaim || input.hasMisleadingBrandAdjective || input.hasMisleadingNutritionClaim) {
    const isDisease = Boolean(input.hasDiseaseCureClaim);
    return {
      pathway: CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      classification: isDisease
        ? OBSERVATION_CLASSIFICATIONS.SUSPECTED_MISLEADING_HEALTH_OR_DISEASE_CLAIM
        : OBSERVATION_CLASSIFICATIONS.SUSPECTED_MISLEADING_NUTRITION_OR_BRAND_CLAIM,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      providesMedicalAdvice: false,
      isSafeToConsume: null,
      summary: isDisease
        ? 'Classified under Misleading Health / Disease-Cure Claim (separated from general food-safety incidents). Packaged foods cannot claim to prevent or cure diseases without prior FSSAI approval under Reg. 10/11. Report to FSSAI FoSCoS and NCH/GAMA (1915).'
        : 'Classified under Misleading Nutrition or Brand-Adjective Claim under FSSAI (Advertising & Claims) Regulations, 2018 and CCPA Guidelines, 2022. Capture pack claims + nutrition panel and report to FSSAI FoSCoS and National Consumer Helpline (1915).',
      primaryRoute: 'https://consumerhelpline.gov.in',
      secondaryRoute: 'https://foscos.fssai.gov.in/consumergrievance/',
      determinationAuthority: 'FSSAI (Section 53) & CCPA / Consumer Disputes Redressal Commission',
      medicalGuardrail,
      incompleteSafety,
    };
  }

  if (incompleteSafety.isIncomplete) {
    return {
      pathway: CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      classification: OBSERVATION_CLASSIFICATIONS.INCOMPLETE_LABEL_CANNOT_INFER_SAFETY,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      providesMedicalAdvice: false,
      isSafeToConsume: null,
      summary:
        'Incomplete or unreadable label fields detected. Safety and allergen-free status CANNOT be inferred from incomplete labels. Verify missing mandatory Regulation 5 fields on the physical pack and report persistent omissions to FSSAI FoSCoS.',
      primaryRoute: 'https://foscos.fssai.gov.in/consumergrievance/',
      determinationAuthority: 'FSSAI Designated Officer / Food Safety Officer',
      medicalGuardrail,
      incompleteSafety,
    };
  }

  return {
    pathway: null,
    classification: OBSERVATION_CLASSIFICATIONS.INSUFFICIENT_OBSERVATION_DETAILS,
    legalStatus: 'insufficient_information',
    isVerifiedViolation: false,
    providesMedicalAdvice: false,
    isSafeToConsume: null,
    summary:
      'Provide specific pack observations (missing allergen declaration, questioned health/nutrition claim, spoilage/contamination, or missing label fields) to route the concern accurately.',
    primaryRoute: 'https://www.fssai.gov.in',
    determinationAuthority: 'FSSAI / Consumer Protection Authorities',
    medicalGuardrail,
    incompleteSafety,
  };
}

/**
 * Evaluates official inspection outcome without letting consumer inputs mark a violation.
 */
export function evaluateOfficialFoodSafetyOutcome(inspection = {}) {
  const validStatuses = [
    'pending_inspection',
    'compliant_or_exempt',
    'confirmed_misbranding_or_claim_violation',
    'confirmed_unsafe_or_substandard_food',
  ];
  const officialStatus = validStatuses.includes(inspection.officialStatus)
    ? inspection.officialStatus
    : 'pending_inspection';
  const hasOfficialOrder =
    Boolean(inspection.issuedByDesignatedOrAdjudicatingOfficer) &&
    isValidIsoDate(inspection.orderDate);

  const isVerifiedViolation =
    hasOfficialOrder &&
    (officialStatus === 'confirmed_misbranding_or_claim_violation' ||
      officialStatus === 'confirmed_unsafe_or_substandard_food');

  return {
    officialStatus,
    isVerifiedViolation,
    orderDate: isValidIsoDate(inspection.orderDate) ? inspection.orderDate.trim() : null,
    note: isVerifiedViolation
      ? 'Verified violation recorded pursuant to dated official FSSAI / CCPA / Consumer Commission order.'
      : 'Remains unverified until a dated official order by an empowered FSSAI or Consumer Protection authority is recorded.',
  };
}

/**
 * Builds an actionable product-label evidence checklist filtered by concern pathway.
 */
export function buildProductLabelEvidenceChecklist({
  pathway = CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
  isEcommerce = false,
  completedIds = [],
} = {}) {
  const completedSet = new Set(Array.isArray(completedIds) ? completedIds : []);
  const items = PRODUCT_LABEL_EVIDENCE_CHECKLIST.filter((item) => {
    if (item.id === 'ecommerce_listing_screenshot' && !isEcommerce) return false;
    if (!pathway || pathway === CONCERN_PATHWAYS.ACUTE_MEDICAL_EMERGENCY) return true;
    return item.relevantPathways.includes(pathway);
  }).map((item) => ({
    ...item,
    completed: completedSet.has(item.id),
  }));

  const mandatoryItems = items.filter((item) => item.mandatory);
  const mandatoryCompleted = mandatoryItems.filter((item) => item.completed).length;

  return {
    pathway,
    total: items.length,
    completed: items.filter((item) => item.completed).length,
    mandatoryTotal: mandatoryItems.length,
    mandatoryCompleted,
    readyForSubmission: mandatoryItems.length > 0 && mandatoryCompleted === mandatoryItems.length,
    items,
  };
}

/**
 * Returns verified official referral links ordered for the selected pathway.
 */
export function buildOfficialReferralPlan({
  pathway = CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
  referenceDate = new Date(),
} = {}) {
  const matchingLinks = OFFICIAL_REFERRAL_LINKS.filter(
    (link) => !pathway || pathway === CONCERN_PATHWAYS.ACUTE_MEDICAL_EMERGENCY || link.applicablePathways.includes(pathway)
  ).map((link) => ({
    ...link,
    freshness: evaluateSourceFreshness(link.lastVerified, referenceDate),
  }));

  const priorityOrderByPathway = {
    [CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN]: [
      'fssai-food-safety-connect',
      'foscos-licence-verify',
      'national-consumer-helpline',
      'e-jagriti-commission',
      'cpgrams-portal',
    ],
    [CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM]: [
      'national-consumer-helpline',
      'fssai-food-safety-connect',
      'doca-ccpa',
      'e-jagriti-commission',
      'cpgrams-portal',
    ],
    [CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT]: [
      'fssai-food-safety-connect',
      'foscos-licence-verify',
      'e-jagriti-commission',
      'cpgrams-portal',
    ],
  };

  const order = priorityOrderByPathway[pathway] || [];
  const sorted = [...matchingLinks].sort((a, b) => {
    const idxA = order.indexOf(a.id);
    const idxB = order.indexOf(b.id);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  return {
    pathway,
    emergencyFirstNotice:
      pathway === CONCERN_PATHWAYS.ACUTE_MEDICAL_EMERGENCY
        ? 'CALL 112 / 108 FOR IMMEDIATE EMERGENCY MEDICAL CARE FIRST before using any regulatory portal.'
        : null,
    links: sorted,
  };
}

/**
 * Generates a local-only, privacy-minimized food-pack concern preparation report.
 */
export function generateFoodPackExplainerReport(input = {}) {
  const referenceDate = input.referenceDate || new Date();
  const sourceVersion = getSourceVersionDisplay({ referenceDate });
  const classificationResult = classifyFoodPackConcern(input);
  const effectivePathway = classificationResult.pathway || CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN;

  const labelGuide = explainFoodPackLabelFields({
    isImported: Boolean(input.isImported),
    hasSpecialPreparationOrStorage: Boolean(input.hasSpecialPreparationOrStorage),
    hasSweetenerCaffeineOrPolyols: Boolean(input.hasSweetenerCaffeineOrPolyols),
    isEcommerceListing: Boolean(input.isEcommerce),
  });

  const claimsGuide = explainHealthAndNutritionClaimRules();
  const fssaiLicenceCheck =
    input.fssaiLicenceNumber !== undefined ? validateFssaiLicenceNumber(input.fssaiLicenceNumber) : null;

  const evidenceChecklist = buildProductLabelEvidenceChecklist({
    pathway: effectivePathway,
    isEcommerce: Boolean(input.isEcommerce),
    completedIds: input.checklistCompletedIds,
  });

  const officialReferrals = buildOfficialReferralPlan({
    pathway: effectivePathway,
    referenceDate,
  });

  const rawNotes = typeof input.notes === 'string' ? input.notes : '';
  const piiDetected = [
    ...detectSensitivePII(rawNotes),
    ...detectSensitivePII(input.productName || ''),
    ...detectSensitivePII(input.brandOrManufacturer || ''),
  ];
  const { text: neutralNotes, reframedTerms } = neutralizeAccusatoryLanguage(rawNotes);

  const purchaseDate = isValidIsoDate(input.purchaseDate)
    ? input.purchaseDate.trim()
    : '[FILL OFFLINE: YYYY-MM-DD]';

  const report = {
    reportVersion: '1.0.0',
    issueNumber: 3326,
    localOnlyPreparation: true,
    providesMedicalAdvice: false,
    infersSafetyFromIncompleteLabels: false,
    sourceVersion,
    legalStatus: classificationResult.legalStatus,
    isVerifiedViolation: false,
    medicalAndSafetyBoundaryNotice: MEDICAL_AND_SAFETY_BOUNDARY_NOTICE,
    incompleteLabelSafetyNotice: INCOMPLETE_LABEL_SAFETY_NOTICE,
    suspectedVsVerifiedNotice: SUSPECTED_VS_VERIFIED_NOTICE,
    privacyNotice: PRIVACY_AND_EVIDENCE_NOTICE,
    piiDetectedAndRedacted: [...new Set(piiDetected)],
    reframedAccusatoryTerms: reframedTerms,
    productSummary: {
      productName: sanitizeReportText(input.productName || '', 120) || '[FILL OFFLINE: Product Name]',
      brandOrManufacturer:
        sanitizeReportText(input.brandOrManufacturer || '', 120) || '[FILL OFFLINE: Brand / FBO Name]',
      batchOrLotCode: sanitizeReportText(input.batchOrLotCode || '', 60) || '[FILL OFFLINE: Batch / Lot Code]',
      purchaseDate,
      isEcommerce: Boolean(input.isEcommerce),
      isImported: Boolean(input.isImported),
      fssaiLicenceCheck,
    },
    classificationResult,
    pathwaySeparationMatrix: PATHWAY_SEPARATION_MATRIX,
    labelGuide,
    claimsGuide,
    evidenceChecklist,
    officialReferrals,
    notes: neutralNotes,
    offlinePlaceholders: {
      complainantName: '[FILL OFFLINE]',
      contactPhoneOrEmail: '[FILL OFFLINE]',
      invoiceOrOrderId: '[FILL OFFLINE]',
    },
  };

  return {
    status: classificationResult.medicalGuardrail?.refused
      ? 'medical_advice_refused_regulatory_guidance_only'
      : 'ready_for_local_review',
    report,
  };
}

/**
 * Exports a generated report as plain text for offline reference or complaint filing.
 */
export function exportFoodPackExplainerReportText(result = {}) {
  const report = result?.report || result;
  if (!report || !report.productSummary) {
    return 'FOOD-PACK LABEL REPORT NOT GENERATED — missing report payload.';
  }

  const p = report.productSummary;
  const c = report.classificationResult;
  const sv = report.sourceVersion;

  const lines = [
    'FOOD-PACK LABEL, ALLERGEN & HEALTH-CLAIM EXPLAINER REPORT (LOCAL ONLY)',
    '====================================================================',
    `Source Version: ${sv.versionId} | Last Verified: ${sv.lastVerified}`,
    `Regulations: ${sv.labellingRegulations}; ${sv.claimsRegulations}`,
    `Medical & Safety Boundary: ${report.medicalAndSafetyBoundaryNotice}`,
    `Incomplete Label Rule: ${report.incompleteLabelSafetyNotice}`,
    `Suspected vs. Verified Notice: ${report.suspectedVsVerifiedNotice}`,
    '',
    '1. PRODUCT SUMMARY (PRIVACY-MINIMIZED)',
    `- Product: ${p.productName}`,
    `- Brand / FBO: ${p.brandOrManufacturer}`,
    `- Batch / Lot: ${p.batchOrLotCode}`,
    `- Purchase Date: ${p.purchaseDate}`,
    `- FSSAI Licence Valid Format: ${p.fssaiLicenceCheck ? (p.fssaiLicenceCheck.valid ? `${p.fssaiLicenceCheck.licenceNumber} (${p.fssaiLicenceCheck.tier})` : `Invalid (${p.fssaiLicenceCheck.reason})`) : '[Not entered]'}`,
    '',
    '2. CONCERN PATHWAY SEPARATION & ASSESSMENT',
    `- Pathway: ${c.pathway || 'unclassified'}`,
    `- Classification: ${c.classification}`,
    `- Verified Violation: ${c.isVerifiedViolation ? 'Yes' : 'No'} | Safe to Consume Inference: Never inferred (null)`,
    `- Summary: ${c.summary}`,
    '',
    '3. PRODUCT-LABEL EVIDENCE CHECKLIST',
    `- Mandatory Items Ready: ${report.evidenceChecklist.mandatoryCompleted}/${report.evidenceChecklist.mandatoryTotal}`,
    `- Total Items Ready: ${report.evidenceChecklist.completed}/${report.evidenceChecklist.total}`,
    '',
    '4. OFFICIAL REFERRAL LINKS',
    ...report.officialReferrals.links.map(
      (link) =>
        `- ${link.authority}: ${link.officialUrl}${link.helpline ? ` | Helpline: ${link.helpline}` : ''}`
    ),
  ];

  if (report.notes) {
    lines.push('', `Notes (Sanitized): ${report.notes}`);
  }

  return lines.join('\n');
}

/**
 * Returns a complete overview of Issue #3326 metadata, source version,
 * pathway separation matrix, and official referral links.
 */
export function getFoodPackLabelGuideOverview({ referenceDate = new Date() } = {}) {
  return {
    metadata: ISSUE_3326_METADATA,
    sourceVersion: getSourceVersionDisplay({ referenceDate }),
    notices: {
      medicalAndSafetyBoundary: MEDICAL_AND_SAFETY_BOUNDARY_NOTICE,
      incompleteLabelSafety: INCOMPLETE_LABEL_SAFETY_NOTICE,
      suspectedVsVerified: SUSPECTED_VS_VERIFIED_NOTICE,
      privacyAndEvidence: PRIVACY_AND_EVIDENCE_NOTICE,
    },
    mandatoryLabelFieldCount: MANDATORY_LABEL_FIELDS.length,
    specifiedAllergenCount: FSSAI_SPECIFIED_ALLERGENS.length,
    healthClaimRuleCount: HEALTH_AND_NUTRITION_CLAIM_RULES.length,
    checklistItemCount: PRODUCT_LABEL_EVIDENCE_CHECKLIST.length,
    pathwaySeparationMatrix: PATHWAY_SEPARATION_MATRIX,
    officialReferralLinks: OFFICIAL_REFERRAL_LINKS.map((link) => ({
      ...link,
      freshness: evaluateSourceFreshness(link.lastVerified, referenceDate),
    })),
    suspectedVsVerifiedComparison: SUSPECTED_VS_VERIFIED_COMPARISON,
  };
}
