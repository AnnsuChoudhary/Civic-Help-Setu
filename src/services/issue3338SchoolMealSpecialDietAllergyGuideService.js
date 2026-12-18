/**
 * issue3338SchoolMealSpecialDietAllergyGuideService.js
 *
 * Issue #3338: School Meal Special-Diet and Food-Allergy Accommodation Request Guide.
 *
 * Helps parents and guardians understand how to raise a documented accommodation
 * request when a child has a medically advised dietary restriction or food-allergy
 * concern in a school meal programme (such as PM POSHAN / Mid-Day Meal or other
 * school meal services).
 *
 * Mandatory guardrails:
 * 1. Explains relevant school/department contacts (Class Teacher, Headmaster/Principal,
 *    School Management Committee (SMC), Block Education Officer (BEO), District
 *    Education Officer (DEO), State Nodal Authority, and national escalation portals)
 *    alongside official scheme guidance (PM POSHAN, RTE Act SMC framework, FSSAI
 *    Safe Food & Balanced Diets for Children in School Regulations, 2020, and NCPCR).
 * 2. Provides a strictly local, privacy-safe request checklist and offline letter
 *    outline that NEVER requires uploading medical records, prescriptions, lab
 *    reports, or child/parent PII.
 * 3. Explicitly distinguishes individual Special-Diet & Allergy Accommodation
 *    Requests from Meal-Delivery Social Audits and Food-Safety Complaints.
 * 4. Strictly avoids giving medical, diagnostic, or dietary/nutritional advice and
 *    directs all clinical decisions to a qualified healthcare professional.
 */

export const ISSUE_3338_METADATA = Object.freeze({
  issueNumber: 3338,
  title: 'School Meal Special-Diet and Food-Allergy Accommodation Request Guide',
  domain: 'school-meal-dietary-accommodation',
  lastVerified: '2026-12-18',
  localOnlyPreparation: true,
  requiresMedicalRecordUpload: false,
  collectsMedicalRecords: false,
  collectsChildFullIdentity: false,
  collectsSensitivePII: false,
  providesMedicalDietaryAdvice: false,
  diagnosesAllergies: false,
  prescribesReplacementDiets: false,
  directsClinicalDecisionsToQualifiedProfessional: true,
  distinguishesAccommodationAuditAndFoodSafety: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const AGING_SOURCE_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;

export const MEDICAL_ADVICE_BOUNDARY_NOTICE =
  'Administrative and procedural guidance only. This tool NEVER provides medical, diagnostic, allergen-threshold, emergency medication, or dietary/nutritional advice, and does NOT prescribe replacement foods or meal plans. Direct all clinical dietary decisions, allergy testing, safe ingredient lists, and emergency action plans exclusively to a qualified healthcare professional (Paediatrician, Allergist/Immunologist, Treating Physician, or Registered Clinical Dietitian).';

export const NO_MEDICAL_UPLOAD_PRIVACY_NOTICE =
  'Privacy-First Policy: Do NOT upload medical records, doctor prescriptions, diagnostic reports, or a child’s full name, date of birth, Aadhaar, student ID, or parent phone/email here. Keep clinical documents offline and show only the minimum necessary written dietary instruction in person to the School Headmaster/Principal, School Health Nurse, or SMC as required by school procedures.';

export const PATHWAY_TYPES = Object.freeze({
  SPECIAL_DIET_ACCOMMODATION: 'special_diet_accommodation',
  MEAL_DELIVERY_SOCIAL_AUDIT: 'meal_delivery_social_audit',
  FOOD_SAFETY_COMPLAINT: 'food_safety_complaint',
  ALLERGY_EMERGENCY_FIRST_RESPONSE: 'allergy_emergency_first_response',
});

export const SCHOOL_PROGRAMME_TYPES = Object.freeze({
  GOVERNMENT_PM_POSHAN: 'government_pm_poshan',
  GOVERNMENT_AIDED_PM_POSHAN: 'government_aided_pm_poshan',
  RESIDENTIAL_OR_CENTRAL_SCHOOL: 'residential_or_central_school',
  PRIVATE_OR_UNAIDED_SCHOOL: 'private_or_unaided_school',
});

export const OFFICIAL_SCHEME_AND_REGULATORY_SOURCES = Object.freeze([
  {
    id: 'pm-poshan-portal',
    title: 'Pradhan Mantri Poshan Shakti Nirman (PM POSHAN) — Official Portal & Guidelines',
    authority: 'Department of School Education & Literacy (DoSE&L), Ministry of Education, Govt. of India',
    url: 'https://pmposhan.education.gov.in',
    helpline: 'Check State PM POSHAN Toll-Free Helpline / State Education Portal',
    regulationRef: 'PM POSHAN Scheme Guidelines (formerly Mid-Day Meal Scheme) — Balvatika & Classes I–VIII',
    publishedDate: '2021-09-29',
    lastVerified: '2026-12-18',
    isOfficial: true,
    relevantPathways: Object.freeze([
      PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION,
      PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT,
    ]),
    scope:
      'Covers hot cooked meals in Government and Government-aided schools (Balvatika and Classes I–VIII), nutritional norms, School Management Committee (SMC) oversight, Social Audits, and Food Security Allowance provisions where cooked meals cannot be provided.',
    accommodationNote:
      'Central PM POSHAN norms define standard group nutritional benchmarks for mass feeding rather than individualized medical menus. Individual medical dietary or allergy accommodations require documented coordination with the School Headmaster/SMC and escalation to BEO/DEO where local flexi-arrangements, separate handling, or Food Security Allowance / home-meal coordination rules apply.',
  },
  {
    id: 'moe-dsel-rte-smc',
    title: 'Department of School Education & Literacy — RTE Act & School Management Committee (SMC) Framework',
    authority: 'Ministry of Education, Government of India',
    url: 'https://dsel.education.gov.in',
    regulationRef: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009 (Section 21 — SMC)',
    publishedDate: '2009-08-27',
    lastVerified: '2026-12-18',
    isOfficial: true,
    relevantPathways: Object.freeze([
      PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION,
      PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT,
    ]),
    scope:
      'Establishes the School Management Committee (SMC) with parent representation to monitor school functioning, midday meal quality, inclusion, and child safety at the school level.',
    accommodationNote:
      'Parents can submit a written accommodation request to the Headmaster and place the operational safety need (without publishing medical records) before the SMC for kitchen/serving coordination.',
  },
  {
    id: 'fssai-eat-right-school',
    title: 'FSSAI Eat Right School & Safe Food and Balanced Diets for Children in School Regulations, 2020',
    authority: 'Food Safety and Standards Authority of India (FSSAI), MoHFW, Govt. of India',
    url: 'https://eatrightindia.gov.in/eatrightschool',
    alternateUrl: 'https://www.fssai.gov.in',
    helpline: '1800-11-2100 (FSSAI Helpline)',
    regulationRef: 'Food Safety and Standards (Safe food and balanced diets for children in school) Regulations, 2020',
    publishedDate: '2020-09-04',
    lastVerified: '2026-12-18',
    isOfficial: true,
    relevantPathways: Object.freeze([
      PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION,
      PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT,
    ]),
    scope:
      'Governs safe, hygienic, and wholesome food on school campuses, school canteen/kitchen hygiene compliance, and food safety accountability across government and private schools.',
    accommodationNote:
      'Supports school kitchen hygiene, ingredient transparency, and avoiding cross-contamination; acute food adulteration or spoilage complaints route to FSSAI / Food Safety Officers rather than individual accommodation workflows.',
  },
  {
    id: 'fssai-food-safety-connect',
    title: 'FSSAI Food Safety Connect / FoSCoS Consumer Grievance Portal',
    authority: 'Food Safety and Standards Authority of India (FSSAI)',
    url: 'https://foscos.fssai.gov.in',
    helpline: '1800-11-2100',
    regulationRef: 'Food Safety and Standards Act, 2006 — Consumer Complaint & Inspection Channel',
    publishedDate: '2020-06-01',
    lastVerified: '2026-12-18',
    isOfficial: true,
    relevantPathways: Object.freeze([PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT]),
    scope:
      'Official channel for reporting unhygienic school kitchen/canteen conditions, stale/contaminated/adulterated food, foreign objects, or suspected foodborne illness.',
    accommodationNote:
      'Use for food-safety violations and contamination complaints, not for routine individualized medical-diet accommodation requests.',
  },
  {
    id: 'samagra-shiksha-inclusive',
    title: 'Samagra Shiksha — Inclusive Education & Child Welfare Framework',
    authority: 'Ministry of Education, Government of India',
    url: 'https://samagra.education.gov.in',
    regulationRef: 'Samagra Shiksha Guidelines & RPwD Act, 2016 Reasonable Accommodation Principles',
    publishedDate: '2021-04-01',
    lastVerified: '2026-12-18',
    isOfficial: true,
    relevantPathways: Object.freeze([PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION]),
    scope:
      'Supports inclusive school participation and non-discrimination for children with special health or disability-linked support needs in coordination with District Education Authorities.',
    accommodationNote:
      'Relevant when a child’s chronic health condition or disability requires documented reasonable accommodation during school meal hours without stigma or exclusion.',
  },
  {
    id: 'ncpcr-ebaalnidan',
    title: 'NCPCR e-Baal Nidan & Childline 1098 (Child Rights Escalation)',
    authority: 'National Commission for Protection of Child Rights (NCPCR), Govt. of India',
    url: 'https://ebaalnidan.nic.in',
    helpline: '1098 (Childline) / 112 (Emergency Response Support System)',
    regulationRef: 'CPCR Act, 2005 & RTE Entitlement Protection',
    publishedDate: '2022-01-01',
    lastVerified: '2026-12-18',
    isOfficial: true,
    relevantPathways: Object.freeze([
      PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION,
      PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT,
      PATHWAY_TYPES.ALLERGY_EMERGENCY_FIRST_RESPONSE,
    ]),
    scope:
      'Escalation channel if a school arbitrarily excludes a child, denies reasonable meal-hour safety, or fails to act on serious child health/safety risks after school/district notices; call 112/108 immediately in acute medical emergencies.',
    accommodationNote:
      'Use only for escalation after school/BEO/DEO steps or for serious rights/safety neglect; acute anaphylaxis requires immediate 112/108 emergency medical care first.',
  },
  {
    id: 'cpgrams-portal',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'Department of Administrative Reforms & Public Grievances (DARPG), Govt. of India',
    url: 'https://pgportal.gov.in',
    regulationRef: 'National Public Grievance Escalation Framework',
    publishedDate: '2020-01-01',
    lastVerified: '2026-12-18',
    isOfficial: true,
    relevantPathways: Object.freeze([
      PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION,
      PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT,
    ]),
    scope:
      'Formal administrative grievance escalation when School, Block (BEO), and District (DEO) authorities fail to respond to a documented request or audit/grievance matter.',
    accommodationNote:
      'Reference only your dated application receipt or grievance reference number; avoid attaching raw medical records to public grievance text.',
  },
]);

export const PATHWAY_DISTINCTION_GUIDES = Object.freeze([
  {
    pathway: PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION,
    title: '1. Individual Special-Diet & Food-Allergy Accommodation Request',
    purpose:
      'Secures documented, child-specific operational safeguards (allergen avoidance, cross-contamination precautions, safe seating/supervision, permitted home-packed meal arrangement, or Food Security Allowance eligibility review) based on a qualified doctor’s written guidance.',
    whoInitiates: 'Parent or legal guardian of the affected child (supported by a qualified clinician’s written school-facing note).',
    primaryContacts: Object.freeze([
      'Class Teacher & Meal-Hour Supervisor',
      'Headmaster / Principal',
      'School Management Committee (SMC)',
      'Block Education Officer (BEO) / District Education Officer (DEO) if school-level resolution is unclear or refused',
    ]),
    doesNotRequireOnlineMedicalUpload: true,
    neverConflateWith:
      'Not a systemic scheme-delivery audit and not a food-safety violation report—even if the kitchen generally serves hygienic meals, a child with a documented allergy still needs individual avoidance and emergency-awareness steps.',
  },
  {
    pathway: PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT,
    title: '2. Meal-Delivery Social Audit (Programme Accountability & Entitlement Oversight)',
    purpose:
      'Evaluates whether a school meal programme as a whole delivers mandated meal days, prescribed nutritional quantities, transparent menu boards, clean water/utensils, timely grain/fund flows, and cook-cum-helper payments.',
    whoInitiates: 'Community members, parents collectively, SMC, Gram Sabha / Ward Sabha, or designated Social Audit Units under PM POSHAN Social Audit rules.',
    primaryContacts: Object.freeze([
      'School Management Committee (SMC) & Gram Sabha / Ward Sabha',
      'State Social Audit Unit (SAU) / District PM POSHAN Monitoring Cell',
      'BEO / DEO / District Grievance Redressal Officer (under NFSA / PM POSHAN)',
    ]),
    doesNotRequireOnlineMedicalUpload: true,
    neverConflateWith:
      'Social audits review collective programme implementation and public registers—they do NOT evaluate or disclose an individual child’s medical diagnosis or allergy status.',
  },
  {
    pathway: PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT,
    title: '3. Food-Safety, Hygiene, Contamination, or Spoilage Complaint',
    purpose:
      'Reports unsafe food handling, stale/spoiled/adulterated ingredients, pests/foreign matter in meals, unsafe drinking water, or acute illness after eating school meals.',
    whoInitiates: 'Any parent, teacher, student representative, cook-cum-helper, or citizen observing unsafe food or hygiene failure.',
    primaryContacts: Object.freeze([
      'Emergency 112 / Ambulance 108 & nearest Government Hospital (if any child shows illness/symptoms)',
      'Headmaster / Principal & District Education Officer (DEO) for immediate suspension of suspected batch and sample preservation',
      'District Food Safety Officer & FSSAI Food Safety Connect (https://foscos.fssai.gov.in / 1800-11-2100)',
    ]),
    doesNotRequireOnlineMedicalUpload: true,
    neverConflateWith:
      'A food-safety complaint addresses contaminated or unhygienic food affecting everyone; an allergy accommodation request addresses a child’s medically advised restriction against an otherwise normal ingredient (e.g., milk, wheat, egg, peanuts).',
  },
  {
    pathway: PATHWAY_TYPES.ALLERGY_EMERGENCY_FIRST_RESPONSE,
    title: '4. Acute Allergic Reaction / Anaphylaxis Emergency',
    purpose:
      'Immediate life-safety response if a child is currently experiencing severe allergic symptoms (breathing difficulty, facial/throat swelling, collapse, severe hives).',
    whoInitiates: 'Any school staff member, parent, or bystander present.',
    primaryContacts: Object.freeze([
      'Emergency Response Support System: 112',
      'Medical Ambulance: 108 / 102',
      'Nearest Hospital / PHC Emergency + Parent/Guardian Emergency Contact',
    ]),
    doesNotRequireOnlineMedicalUpload: true,
    neverConflateWith:
      'Do NOT wait for SMC meetings, BEO approvals, or online portals during an active medical reaction—call 112/108 and seek immediate clinical care first.',
  },
]);

export const SCHOOL_AND_DEPARTMENT_CONTACTS = Object.freeze([
  {
    tier: 'school_classroom_and_head',
    order: 1,
    roleTitle: 'Class Teacher, Meal Supervisor & Headmaster / Principal',
    whenToContact: 'First point of contact for every documented special-diet or allergy accommodation request.',
    whatToShareOffline:
      'Written parent request letter + concise clinician-signed food-avoidance & emergency-recognition note shown in person (keep original records with family; provide only school-necessary operational copy if school policy asks).',
    expectedAction:
      'Acknowledge request in writing/diary, brief classroom & meal-serving staff on avoided foods, prevent peer food-swapping pressure, and confirm safe lunch-hour protocol.',
  },
  {
    tier: 'school_management_committee',
    order: 2,
    roleTitle: 'School Management Committee (SMC) & Kitchen / NGO Liaison',
    whenToContact:
      'When kitchen-level process adjustments are needed (separate utensils, checking spice/oil/fortification/supplement ingredients, or centralized kitchen menu verification).',
    whatToShareOffline:
      'Functional dietary avoidance list only (e.g., "exclude dairy/egg/groundnut"); do NOT circulate detailed clinical history or sensitive family PII in general committee minutes.',
    expectedAction:
      'Coordinate with Cook-cum-Helpers or centralized meal supplier on ingredient disclosure, allergen isolation, or safe alternative arrangement permitted by school/state orders.',
  },
  {
    tier: 'block_education_officer',
    order: 3,
    roleTitle: 'Block Education Officer (BEO) / Block PM POSHAN Nodal Desk',
    whenToContact:
      'If the school is unsure whether state PM POSHAN guidelines permit menu substitution, separate ration/Food Security Allowance, or home-packed meal exceptions, or if no action occurs within 5–7 working days.',
    whatToShareOffline:
      'Copy of dated school request acknowledgement + functional accommodation question (avoid uploading full medical files).',
    expectedAction:
      'Issue written administrative clarification under state PM POSHAN circulars and guide the Headmaster on compliant operational steps.',
  },
  {
    tier: 'district_education_and_nodal',
    order: 4,
    roleTitle: 'District Education Officer (DEO) / District PM POSHAN Nodal Officer / CWSN Coordinator',
    whenToContact:
      'If the request requires district-level flexi-fund approval, centralized NGO kitchen directive, CWSN reasonable accommodation review, or escalation after BEO inaction.',
    whatToShareOffline:
      'Dated school and BEO reference details + confirmation that a qualified clinician has advised the restriction (show medical certificate in person only if verification is mandated).',
    expectedAction:
      'Direct school/centralized kitchen compliance, review Food Security Allowance or alternate arrangement eligibility, and prevent exclusion of the child during meal hours.',
  },
  {
    tier: 'state_and_national_escalation',
    order: 5,
    roleTitle: 'State Education / PM POSHAN Directorate, SCPCR / NCPCR (e-Baal Nidan), or CPGRAMS',
    whenToContact:
      'Only if school, BEO, and DEO fail to respond or if a child faces discrimination, forced consumption, or denial of reasonable safety accommodation.',
    whatToShareOffline:
      'Chronology of dated receipts/docket numbers and administrative inaction summary—never attach unredacted Aadhaar or full hospital files publicly.',
    expectedAction:
      'Formal administrative grievance redressal via State Education Portal, https://ebaalnidan.nic.in, or https://pgportal.gov.in.',
  },
]);

export const STATE_PROGRAMME_GUIDANCE = Object.freeze({
  NATIONAL: Object.freeze({
    stateCode: 'NATIONAL',
    stateName: 'All India (PM POSHAN / DoSE&L / FSSAI Default Guidance)',
    pmPoshanPortal: 'https://pmposhan.education.gov.in',
    educationPortal: 'https://dsel.education.gov.in',
    fssaiPortal: 'https://eatrightindia.gov.in/eatrightschool',
    foodSafetyComplaintPortal: 'https://foscos.fssai.gov.in',
    grievancePortal: 'https://pgportal.gov.in',
    childRightsPortal: 'https://ebaalnidan.nic.in',
    helplines: Object.freeze(['112 (Emergency)', '108 (Ambulance)', '1098 (Childline)', '1800-11-2100 (FSSAI)']),
    localContactChain:
      'Class Teacher & Headmaster/Principal -> School Management Committee (SMC) -> Block Education Officer (BEO) -> District Education Officer (DEO) / District PM POSHAN Nodal Officer',
    officialGuidanceNote:
      'Under central PM POSHAN guidelines, standardized meal norms apply to all participating government/aided schools. Because centralized guidelines do not prescribe custom clinical menus for every allergy, state circulars and DEO/BEO orders govern whether a school adapts local ingredients, arranges separate serving, allows safe home-packed food during meal hours, or processes Food Security Allowance where cooked meals are medically unsuitable.',
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh (UP Mid-Day Meal Authority / Basic Shiksha)',
    pmPoshanPortal: 'https://upmdm.org',
    educationPortal: 'https://basiceducation.up.gov.in',
    fssaiPortal: 'https://eatrightindia.gov.in/eatrightschool',
    foodSafetyComplaintPortal: 'https://foscos.fssai.gov.in',
    grievancePortal: 'https://pgportal.gov.in',
    childRightsPortal: 'https://ebaalnidan.nic.in',
    helplines: Object.freeze(['112 (Emergency)', '108 (Ambulance)', '1098 (Childline)', '1800-11-2100 (FSSAI)']),
    localContactChain:
      'Headmaster & SMC -> Block Education Officer (BEO / Khand Shiksha Adhikari) -> Basic Shiksha Adhikari (BSA) / District Magistrate PM POSHAN Cell',
    officialGuidanceNote:
      'Route school meal operational requests through the Headmaster/SMC and Khand Shiksha Adhikari (BEO) to the District Basic Shiksha Adhikari (BSA).',
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra (School Education & Sports Department — PM POSHAN)',
    pmPoshanPortal: 'https://education.maharashtra.gov.in',
    educationPortal: 'https://education.maharashtra.gov.in',
    fssaiPortal: 'https://eatrightindia.gov.in/eatrightschool',
    foodSafetyComplaintPortal: 'https://foscos.fssai.gov.in',
    grievancePortal: 'https://pgportal.gov.in',
    childRightsPortal: 'https://ebaalnidan.nic.in',
    helplines: Object.freeze(['112 (Emergency)', '108 (Ambulance)', '1098 (Childline)', '1800-11-2100 (FSSAI)']),
    localContactChain:
      'Headmaster & SMC -> Kendra Pramukh / Block Education Officer (Ghat Shikshanadhikari) -> Education Officer (Primary/Secondary), Zilla Parishad / Municipal Education Dept',
    officialGuidanceNote:
      'Submit written accommodation requests to the Headmaster and SMC; escalate resource or centralized-kitchen coordination to the Block Education Officer and Zilla Parishad / Municipal Education Officer.',
  }),
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (Directorate of Education — PM POSHAN / Mid-Day Meal)',
    pmPoshanPortal: 'https://www.edudel.nic.in',
    educationPortal: 'https://www.edudel.nic.in',
    fssaiPortal: 'https://eatrightindia.gov.in/eatrightschool',
    foodSafetyComplaintPortal: 'https://foscos.fssai.gov.in',
    grievancePortal: 'https://pgportal.gov.in',
    childRightsPortal: 'https://ebaalnidan.nic.in',
    helplines: Object.freeze(['112 (Emergency)', '108 (Ambulance)', '1098 (Childline)', '1800-11-2100 (FSSAI)']),
    localContactChain:
      'Head of School (HoS) & SMC -> Deputy Director of Education (DDE Zone / District) -> Directorate of Education Mid-Day Meal Branch',
    officialGuidanceNote:
      'Delhi government/aided schools often use centralized NGO kitchens; notify the Head of School and SMC in writing and coordinate ingredient/exemption verification through the Zonal DDE.',
  }),
});

export const SENSITIVE_PII_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  {
    name: 'credential',
    regex: /\b(?:otp|pin|password|passcode)\s*[:=]?\s*[A-Za-z0-9@#_-]{3,20}\b/gi,
    replacement: '[REDACTED-CREDENTIAL]',
  },
]);

const MEDICAL_UPLOAD_FORBIDDEN_FIELDS = Object.freeze([
  'medicalRecordFile',
  'medicalRecordUpload',
  'medicalCertificateUpload',
  'prescriptionFile',
  'prescriptionAttachment',
  'labReportFile',
  'diagnosticReport',
  'dischargeSummaryFile',
  'uploadedDocument',
  'attachmentBase64',
  'medicalFileUrl',
]);

const CHILD_IDENTITY_AND_PII_FIELDS = Object.freeze([
  'childName',
  'studentName',
  'childDob',
  'dateOfBirth',
  'aadhaar',
  'aadhaarNumber',
  'studentId',
  'rollNumber',
  'admissionNumber',
  'parentName',
  'guardianName',
  'parentPhone',
  'parentEmail',
  'homeAddress',
  'medicalRecordNumber',
]);

const CLINICAL_ADVICE_REQUEST_FIELDS = Object.freeze([
  'diagnoseAllergy',
  'recommendDiet',
  'prescribeMealPlan',
  'replacementFoods',
  'safeAllergenThreshold',
  'medicationDosage',
  'epinephrineDose',
  'clinicalAdviceQuery',
]);

const CLINICAL_ADVICE_TEXT_PATTERNS = Object.freeze([
  /\b(?:what|which)\s+(?:foods?|diet|milk|formula|substitute|alternatives?)\s+(?:should|can)\s+(?:my|the)\s+child\s+eat\b/i,
  /\b(?:diagnose|confirm)\s+(?:if|whether)?\s*(?:my|the)?\s*child\s+(?:has|is)\s+(?:allergic|allergy|celiac|intolerant)\b/i,
  /\b(?:prescribe|recommend|give)\s+(?:a\s+)?(?:special\s+)?(?:diet|meal\s+plan|diet\s+chart|menu)\b/i,
  /\b(?:dosage|dose)\s+of\s+(?:epinephrine|adrenaline|antihistamine|cetirizine|inhaler|medicine)\b/i,
  /\bhow\s+much\s+(?:allergen|peanut|milk|gluten|egg)\s+is\s+safe\b/i,
]);

/**
 * Checks whether a string contains sensitive PII (Aadhaar, PAN, phone, email,
 * bank account, or OTP/password tokens).
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_PII_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

/**
 * Redacts sensitive PII tokens from free-form text and enforces max length.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim().slice(0, MAX_NOTE_LENGTH);
}

/**
 * Evaluates freshness of an official source verification date against a reference date.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate || typeof lastVerifiedDate !== 'string') {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const parsed = new Date(lastVerifiedDate);
  if (Number.isNaN(parsed.getTime())) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(ref.getTime())) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const ageDays = Math.floor((ref.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { state: 'future-dated', ageDays, needsReview: true };
  }
  if (ageDays <= MAX_SOURCE_AGE_DAYS) {
    return { state: 'fresh', ageDays, needsReview: false };
  }
  if (ageDays <= AGING_SOURCE_AGE_DAYS) {
    return { state: 'aging', ageDays, needsReview: false };
  }
  return { state: 'stale', ageDays, needsReview: true };
}

/**
 * Inspects request options for forbidden medical-record uploads, child/parent PII
 * fields, or clinical-advice requests. Never stores uploaded files or PII.
 */
export function inspectPrivacyAndClinicalBoundaries(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};

  const blockedMedicalUploadFields = MEDICAL_UPLOAD_FORBIDDEN_FIELDS.filter((field) => {
    const val = safeOptions[field];
    return val !== undefined && val !== null && val !== '' && val !== false;
  });

  const blockedIdentityFields = CHILD_IDENTITY_AND_PII_FIELDS.filter((field) => {
    const val = safeOptions[field];
    return val !== undefined && val !== null && val !== '' && val !== false;
  });

  const flaggedClinicalFields = CLINICAL_ADVICE_REQUEST_FIELDS.filter((field) => {
    const val = safeOptions[field];
    return val !== undefined && val !== null && val !== '' && val !== false;
  });

  const noteText =
    typeof safeOptions.proceduralNotes === 'string'
      ? safeOptions.proceduralNotes
      : typeof safeOptions.question === 'string'
        ? safeOptions.question
        : '';

  const textRequestsClinicalAdvice = CLINICAL_ADVICE_TEXT_PATTERNS.some((pattern) => pattern.test(noteText));
  const clinicalAdviceRequested = flaggedClinicalFields.length > 0 || textRequestsClinicalAdvice;

  return {
    medicalUploadBlocked: blockedMedicalUploadFields.length > 0,
    blockedMedicalUploadFields,
    identityFieldsBlocked: blockedIdentityFields.length > 0,
    blockedIdentityFields,
    clinicalAdviceRequested,
    clinicalAdviceRefused: clinicalAdviceRequested,
    flaggedClinicalFields,
    directedToQualifiedProfessional: true,
    requiresMedicalRecordUpload: false,
    providesMedicalDietaryAdvice: false,
  };
}

/**
 * Distinguishes individual Special-Diet / Food-Allergy Accommodation Requests from
 * Meal-Delivery Social Audits, Food-Safety Complaints, and Acute Allergy Emergencies.
 */
export function classifySchoolMealConcern(input = {}) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const isEmergency = Boolean(
    safeInput.activeAllergicReaction ||
      safeInput.anaphylaxisSymptoms ||
      safeInput.breathingDifficulty ||
      safeInput.acuteIllnessInSchool
  );
  const hasFoodSafetyIssue = Boolean(
    safeInput.suspectedContamination ||
      safeInput.spoiledOrStaleFood ||
      safeInput.adulterationOrForeignObject ||
      safeInput.unhygienicKitchen ||
      safeInput.foodPoisoningIncident
  );
  const hasSocialAuditIssue = Boolean(
    safeInput.irregularMealDelivery ||
      safeInput.missingMenuOrRationNorms ||
      safeInput.socialAuditReview ||
      safeInput.fundOrStockTransparency ||
      safeInput.collectiveCommunityComplaint
  );
  const hasAccommodationNeed = Boolean(
    safeInput.medicallyAdvisedRestriction ||
      safeInput.foodAllergyConcern ||
      safeInput.individualMealAccommodation ||
      safeInput.needsSafeHomeMealPermission ||
      (!isEmergency && !hasFoodSafetyIssue && !hasSocialAuditIssue)
  );

  const secondaryPathways = [];
  let primaryPathway = PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION;

  if (isEmergency) {
    primaryPathway = PATHWAY_TYPES.ALLERGY_EMERGENCY_FIRST_RESPONSE;
    if (hasAccommodationNeed) secondaryPathways.push(PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION);
    if (hasFoodSafetyIssue) secondaryPathways.push(PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT);
  } else if (hasFoodSafetyIssue && !hasAccommodationNeed && !hasSocialAuditIssue) {
    primaryPathway = PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT;
  } else if (hasSocialAuditIssue && !hasAccommodationNeed && !hasFoodSafetyIssue) {
    primaryPathway = PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT;
  } else if (hasAccommodationNeed) {
    primaryPathway = PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION;
    if (hasFoodSafetyIssue) secondaryPathways.push(PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT);
    if (hasSocialAuditIssue) secondaryPathways.push(PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT);
  } else if (hasFoodSafetyIssue) {
    primaryPathway = PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT;
    if (hasSocialAuditIssue) secondaryPathways.push(PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT);
  }

  const matchedGuide = PATHWAY_DISTINCTION_GUIDES.find((g) => g.pathway === primaryPathway);

  return {
    issueNumber: 3338,
    primaryPathway,
    primaryGuide: matchedGuide,
    secondaryPathways,
    conflationDetected: secondaryPathways.length > 0,
    conflationGuidance:
      secondaryPathways.length > 0
        ? 'Multiple distinct concerns detected. Raise an individual medical-diet accommodation request with the Headmaster/SMC separately from any community PM POSHAN social audit or FSSAI food-safety violation complaint so neither track delays the other.'
        : 'Single clear pathway identified.',
    requiresImmediateMedicalAttention: isEmergency,
    providesMedicalDietaryAdvice: false,
    clinicalBoundaryNotice: MEDICAL_ADVICE_BOUNDARY_NOTICE,
  };
}

/**
 * Resolves official school/department contacts and scheme guidance for a given
 * school meal programme type and optional state code (falling back to All-India
 * PM POSHAN / DoSE&L / FSSAI guidance).
 */
export function locateSchoolMealContacts(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const rawState =
    typeof safeOptions.stateCode === 'string' && safeOptions.stateCode.trim()
      ? safeOptions.stateCode.trim().toUpperCase()
      : 'NATIONAL';

  const hasExactState = Object.prototype.hasOwnProperty.call(STATE_PROGRAMME_GUIDANCE, rawState);
  const stateGuidance = hasExactState
    ? STATE_PROGRAMME_GUIDANCE[rawState]
    : STATE_PROGRAMME_GUIDANCE.NATIONAL;

  const rawProgramme =
    typeof safeOptions.schoolProgrammeType === 'string' && safeOptions.schoolProgrammeType.trim()
      ? safeOptions.schoolProgrammeType.trim().toLowerCase()
      : SCHOOL_PROGRAMME_TYPES.GOVERNMENT_PM_POSHAN;

  const validProgrammes = Object.values(SCHOOL_PROGRAMME_TYPES);
  const resolvedProgrammeType = validProgrammes.includes(rawProgramme)
    ? rawProgramme
    : SCHOOL_PROGRAMME_TYPES.GOVERNMENT_PM_POSHAN;

  let programmeSpecificGuidance;
  if (resolvedProgrammeType === SCHOOL_PROGRAMME_TYPES.PRIVATE_OR_UNAIDED_SCHOOL) {
    programmeSpecificGuidance =
      'Private/unaided schools are not under PM POSHAN feeding, but school canteens and meal providers remain governed by FSSAI Safe Food and Balanced Diets for Children in School Regulations, 2020 and school safety/inclusion duties. Address requests to the Class Teacher, Principal, School Health Clinic/Nurse, and Parent-Teacher Association (PTA); escalate unresolved food-safety issues to FSSAI or child-rights issues to SCPCR/NCPCR.';
  } else if (resolvedProgrammeType === SCHOOL_PROGRAMME_TYPES.RESIDENTIAL_OR_CENTRAL_SCHOOL) {
    programmeSpecificGuidance =
      'Residential/Central schools (e.g., KVS/NVS/Eklavya/State residential hostels) maintain an internal mess committee and hostel warden/nurse alongside Principal and Regional Office oversight. Submit the parent request and offline clinician note to the Principal, Hostel Warden, and Mess Committee.';
  } else {
    programmeSpecificGuidance = stateGuidance.officialGuidanceNote;
  }

  return {
    issueNumber: 3338,
    requestedStateCode: rawState,
    resolvedStateCode: stateGuidance.stateCode,
    usedNationalFallback: !hasExactState,
    schoolProgrammeType: resolvedProgrammeType,
    stateGuidance,
    programmeSpecificGuidance,
    escalationLadder: SCHOOL_AND_DEPARTMENT_CONTACTS,
    officialSources: OFFICIAL_SCHEME_AND_REGULATORY_SOURCES,
    providesMedicalDietaryAdvice: false,
    directsClinicalDecisionsToQualifiedProfessional: true,
    clinicalBoundaryNotice: MEDICAL_ADVICE_BOUNDARY_NOTICE,
  };
}

/**
 * Builds a strictly local, privacy-safe request preparation checklist that
 * never requires uploading medical records, prescriptions, or personal PII.
 */
export function buildPrivacySafeAccommodationChecklist(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const boundaries = inspectPrivacyAndClinicalBoundaries(safeOptions);

  const rawNotes = typeof safeOptions.proceduralNotes === 'string' ? safeOptions.proceduralNotes : '';
  const notesContainedPII = containsSensitivePII(rawNotes);
  const sanitizedProceduralNotes = redactSensitiveText(rawNotes);

  const hasCentralizedKitchen = Boolean(safeOptions.usesCentralizedKitchen);
  const severeAllergyRisk = Boolean(safeOptions.severeAllergyOrAnaphylaxisHistory);

  const items = [
    {
      id: 'chk-clinician-written-note',
      order: 1,
      category: 'clinical_handoff_offline',
      title: 'Obtain a concise school-facing note from a qualified doctor (kept offline)',
      instruction:
        'Ask your Paediatrician, Treating Physician, or Allergist for a signed note stating only the foods/ingredients to avoid and warning signs/emergency steps for school staff. Do NOT upload this record to websites.',
      requiresOnlineUpload: false,
      mandatory: true,
      completed: false,
    },
    {
      id: 'chk-privacy-minimization',
      order: 2,
      category: 'privacy_minimization',
      title: 'Share minimum necessary details without uploading medical files',
      instruction:
        'Carry the doctor’s note to show in person to the Headmaster/Principal or School Nurse. Do not post full diagnostic history, lab reports, Aadhaar, or phone numbers in public forums or unverified portals.',
      requiresOnlineUpload: false,
      mandatory: true,
      completed: false,
    },
    {
      id: 'chk-written-school-request',
      order: 3,
      category: 'documented_school_request',
      title: 'Submit a dated written accommodation request to Headmaster/Principal & SMC',
      instruction:
        'Hand over a brief dated request asking for kitchen/classroom allergen precautions, non-exclusion during meal hours, and written acknowledgement (keep a stamped copy or school diary entry).',
      requiresOnlineUpload: false,
      mandatory: true,
      completed: false,
    },
    {
      id: 'chk-kitchen-and-meal-options',
      order: 4,
      category: 'operational_safeguards',
      title: hasCentralizedKitchen
        ? 'Verify centralized NGO/SHG kitchen ingredient list & alternative arrangements'
        : 'Confirm school kitchen allergen isolation, home-meal permission, or Food Security Allowance rules',
      instruction: hasCentralizedKitchen
        ? 'Ask the Headmaster and SMC to obtain the centralized kitchen’s daily ingredient/fortification list and confirm whether safe separation, home-packed meals, or BEO/DEO-approved Food Security Allowance applies.'
        : 'Discuss with Headmaster/SMC and Cook-cum-Helpers whether cross-contamination can be prevented, whether bringing a clinician-approved home meal is permitted, or whether BEO/DEO Food Security Allowance rules apply.',
      requiresOnlineUpload: false,
      mandatory: true,
      completed: false,
    },
    {
      id: 'chk-emergency-protocol-verification',
      order: 5,
      category: 'safety_preparedness',
      title: severeAllergyRisk
        ? 'Verify school emergency response & parent-provided clinician action plan'
        : 'Verify classroom supervision and accidental-exposure parent contact protocol',
      instruction: severeAllergyRisk
        ? 'Confirm with the Principal and School Nurse/First-Aid in-charge where the doctor’s offline emergency action plan is kept and confirm immediate protocol to call 112/108 and guardian if symptoms occur.'
        : 'Confirm class teacher awareness to prevent food swapping and confirm immediate guardian contact if accidental ingestion occurs.',
      requiresOnlineUpload: false,
      mandatory: true,
      completed: false,
    },
    {
      id: 'chk-escalation-tracking',
      order: 6,
      category: 'department_escalation',
      title: 'Record only dated acknowledgement reference for BEO/DEO follow-up if unresolved',
      instruction:
        'Note the application date and school diary/receipt number for follow-up with the Block Education Officer (BEO) or District Education Officer (DEO) if no response arrives within 5–7 working days.',
      requiresOnlineUpload: false,
      mandatory: false,
      completed: false,
    },
  ];

  return {
    issueNumber: 3338,
    localOnly: true,
    remoteUploadEnabled: false,
    requiresMedicalRecordUpload: false,
    collectsMedicalRecords: false,
    collectsChildFullIdentity: false,
    medicalUploadBlocked: boundaries.medicalUploadBlocked,
    blockedMedicalUploadFields: boundaries.blockedMedicalUploadFields,
    identityFieldsBlocked: boundaries.identityFieldsBlocked,
    blockedIdentityFields: boundaries.blockedIdentityFields,
    clinicalAdviceRefused: boundaries.clinicalAdviceRefused,
    flaggedClinicalFields: boundaries.flaggedClinicalFields,
    providesMedicalDietaryAdvice: false,
    notesContainedPII,
    sanitizedProceduralNotes,
    items,
    privacyNotice: NO_MEDICAL_UPLOAD_PRIVACY_NOTICE,
    clinicalBoundaryNotice: MEDICAL_ADVICE_BOUNDARY_NOTICE,
  };
}

/**
 * Generates an offline, placeholder-based school accommodation request outline
 * that parents can print or copy manually without entering child identity,
 * raw medical records, or PII into the software tool.
 */
export function draftPrivacySafeSchoolRequestOutline(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const boundaries = inspectPrivacyAndClinicalBoundaries(safeOptions);

  const rawProgramme =
    typeof safeOptions.schoolProgrammeType === 'string' && safeOptions.schoolProgrammeType.trim()
      ? safeOptions.schoolProgrammeType.trim().toLowerCase()
      : SCHOOL_PROGRAMME_TYPES.GOVERNMENT_PM_POSHAN;

  const isPmPoshan =
    rawProgramme === SCHOOL_PROGRAMME_TYPES.GOVERNMENT_PM_POSHAN ||
    rawProgramme === SCHOOL_PROGRAMME_TYPES.GOVERNMENT_AIDED_PM_POSHAN;

  const requestedOperationalOptions = [
    'Brief class teacher and meal-serving staff on avoided ingredients to prevent accidental serving or peer food-swapping.',
    'Confirm whether safe ingredient isolation is feasible or permit the child to eat a doctor-approved home-packed meal during school meal hours without stigma or separation.',
  ];

  if (isPmPoshan) {
    requestedOperationalOptions.push(
      'Where a cooked PM POSHAN meal cannot safely accommodate the medically advised restriction, clarify eligibility for applicable state BEO/DEO Food Security Allowance or dry-ration guidance.'
    );
  }

  return {
    issueNumber: 3338,
    localOnly: true,
    requiresMedicalRecordUpload: false,
    providesMedicalDietaryAdvice: false,
    medicalUploadBlocked: boundaries.medicalUploadBlocked,
    identityFieldsBlocked: boundaries.identityFieldsBlocked,
    clinicalAdviceRefused: boundaries.clinicalAdviceRefused,
    subjectLine:
      'Request for Documented School-Meal Dietary / Food-Allergy Safety Accommodation (Offline Clinician Note Available for Verification)',
    recipientRoles: Object.freeze(['Headmaster / Principal', 'School Management Committee (SMC)', 'Class Teacher']),
    placeholdersToFillOffline: Object.freeze([
      '[Date]',
      '[School Name & UDISE/Block Name]',
      '[Child Name — fill offline only on printed/handwritten letter]',
      '[Class & Section — fill offline only]',
      '[General Ingredient/Allergen Category advised by doctor, e.g., groundnut/dairy/wheat — fill offline]',
      '[Guardian Signature & Contact — fill offline]',
    ]),
    bodyParagraphs: Object.freeze([
      'Respected Headmaster/Principal and School Management Committee Members,',
      'I am writing to place on record a medically advised dietary restriction / food-allergy safety request for my child enrolled in [Class & Section — fill offline], under the guidance of our treating qualified medical practitioner.',
      'In accordance with child health-data privacy, a concise signed note from our qualified doctor specifying the restricted ingredients and emergency contact steps is available for in-person inspection at the school office rather than electronic upload.',
      'We request the school’s written acknowledgement and operational coordination on the following safety measures:',
      ...requestedOperationalOptions.map((item, idx) => `${idx + 1}. ${item}`),
      'Kindly confirm the designated school staff contact for meal-hour safety and record this request in the school acknowledgement register. Should block/district clarification be needed, please advise so we may follow up with the BEO/DEO.',
    ]),
    privacyNotice: NO_MEDICAL_UPLOAD_PRIVACY_NOTICE,
    clinicalBoundaryNotice: MEDICAL_ADVICE_BOUNDARY_NOTICE,
  };
}

/**
 * Exports a local, privacy-safe summary of a prepared checklist without any
 * uploaded medical records or personal identifiers.
 */
export function exportPrivacySafeChecklistSummary(checklist) {
  if (!checklist || typeof checklist !== 'object' || !Array.isArray(checklist.items)) {
    throw new Error('A valid checklist object with items array is required.');
  }

  const completedCount = checklist.items.filter((item) => Boolean(item.completed)).length;
  const mandatoryItems = checklist.items.filter((item) => Boolean(item.mandatory));
  const mandatoryCompletedCount = mandatoryItems.filter((item) => Boolean(item.completed)).length;

  return {
    issueNumber: 3338,
    localOnly: true,
    remoteUploadEnabled: false,
    requiresMedicalRecordUpload: false,
    collectsMedicalRecords: false,
    providesMedicalDietaryAdvice: false,
    totalItems: checklist.items.length,
    completedCount,
    mandatoryTotal: mandatoryItems.length,
    mandatoryCompletedCount,
    readyForSchoolSubmission: mandatoryCompletedCount === mandatoryItems.length,
    sanitizedProceduralNotes: redactSensitiveText(checklist.sanitizedProceduralNotes || ''),
    privacyNotice: NO_MEDICAL_UPLOAD_PRIVACY_NOTICE,
    clinicalBoundaryNotice: MEDICAL_ADVICE_BOUNDARY_NOTICE,
  };
}

/**
 * Returns the complete overview of the School Meal Special-Diet and Food-Allergy
 * Accommodation Request Guide including source freshness evaluation.
 */
export function getSchoolMealAccommodationOverview(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const referenceDate = safeOptions.referenceDate || new Date();

  const officialSources = OFFICIAL_SCHEME_AND_REGULATORY_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  const pathwayGuides = safeOptions.pathway
    ? PATHWAY_DISTINCTION_GUIDES.filter((guide) => guide.pathway === safeOptions.pathway)
    : PATHWAY_DISTINCTION_GUIDES;

  return {
    metadata: ISSUE_3338_METADATA,
    clinicalBoundaryNotice: MEDICAL_ADVICE_BOUNDARY_NOTICE,
    privacyNotice: NO_MEDICAL_UPLOAD_PRIVACY_NOTICE,
    officialSources,
    pathwayGuides,
    schoolAndDepartmentContacts: SCHOOL_AND_DEPARTMENT_CONTACTS,
    supportedStates: Object.keys(STATE_PROGRAMME_GUIDANCE),
    defaultChecklist: buildPrivacySafeAccommodationChecklist(safeOptions),
  };
}
