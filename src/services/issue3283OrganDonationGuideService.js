/**
 * issue3283OrganDonationGuideService.js
 *
 * Issue #3283: Organ and Tissue Donation Registration and Family-Conversation Guide.
 *
 * Explains official Indian organ and tissue donation registration (NOTTO / ROTTO /
 * SOTTO), donor-card limitations, the distinction between pledging and medical
 * authorization at the relevant time under THOTA, authorized hospital coordination,
 * and an accessible, local-only family discussion checklist.
 *
 * Strict Boundaries:
 * - Never makes medical eligibility promises or pre-screens donor suitability.
 * - Never collects, stores, or transmits sensitive health details or personal PII.
 * - Operates strictly locally in memory with no external submission.
 */

export const ISSUE_3283_METADATA = Object.freeze({
  issueNumber: 3283,
  title: 'Organ and Tissue Donation Registration and Family-Conversation Guide',
  domain: 'public-health-organ-tissue-donation-navigation',
  lastVerified: '2026-12-16',
  localOnlyPreparation: true,
  makesMedicalEligibilityPromises: false,
  collectsSensitiveHealthDetails: false,
  collectsSensitivePII: false,
  pledgeIsBindingMedicalConsent: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const MEDICAL_ELIGIBILITY_BOUNDARY_NOTICE =
  'Informational guidance only. This guide never promises, estimates, or decides medical eligibility to donate organs or tissues. Actual clinical suitability is evaluated exclusively at the relevant time by authorized treating clinicians, statutory medical boards, and registered transplant retrieval teams.';

export const SENSITIVE_HEALTH_PRIVACY_NOTICE =
  'Do NOT enter medical diagnoses, chronic conditions, medications, blood group, lab reports, infectious-disease status, or personal identifiers (full name, date of birth, Aadhaar, ABHA ID, phone number, email, residential address, or pledge card ID). All family-conversation preparation stays strictly local on your device.';

export const PLEDGE_VS_AUTHORIZATION_NOTICE =
  'Signing an official NOTTO/SOTTO organ donation pledge or carrying a donor card records your personal wish—it is NOT a standalone medical authorization and does NOT guarantee donation. Under the Transplantation of Human Organs and Tissues Act (THOTA), deceased donation at the relevant time requires clinical certification (including brain-stem death certification by an authorized medical board for solid organs), clinical viability assessment, and written consent from the near relative or person in lawful possession of the body.';

export const DONATION_STAGES = Object.freeze({
  OFFICIAL_REGISTRATION_PLEDGE: 'official_registration_pledge',
  DONOR_CARD_AND_PLEDGE_LIMITS: 'donor_card_and_pledge_limits',
  FAMILY_CONVERSATION: 'family_conversation',
  HOSPITAL_COORDINATION_AND_AUTHORIZATION: 'hospital_coordination_and_authorization',
});

export const CONVERSATION_TOPICS = Object.freeze({
  SHARING_INTENT_WITH_NEXT_OF_KIN: 'sharing_intent_with_next_of_kin',
  ORGANS_VS_TISSUES_CLARITY: 'organs_vs_tissues_clarity',
  LOCATING_PLEDGE_ACKNOWLEDGMENT: 'locating_pledge_acknowledgment',
  HOSPITAL_COORDINATOR_EXPECTATIONS: 'hospital_coordinator_expectations',
  RESPECTING_CULTURAL_AND_FAMILY_CONCERNS: 'respecting_cultural_and_family_concerns',
});

export const HOSPITAL_ROLES = Object.freeze({
  TREATING_ICU_PHYSICIAN: 'treating_icu_physician',
  BRAIN_STEM_DEATH_BOARD: 'brain_stem_death_board',
  HOSPITAL_TRANSPLANT_COORDINATOR: 'hospital_transplant_coordinator',
  SOTTO_ROTTO_NOTTO_ALLOCATION: 'sotto_rotto_notto_allocation',
});

export const OFFICIAL_DONATION_RESOURCES = Object.freeze([
  {
    id: 'notto-apex-portal',
    title: 'NOTTO — National Organ and Tissue Transplant Organisation',
    authority: 'Ministry of Health & Family Welfare (MoHFW), Govt. of India',
    url: 'https://notto.mohfw.gov.in',
    helpline: '1800-11-4770 (24x7 Toll-Free National Organ Donation Helpline)',
    regulationRef: 'National Organ Transplant Programme (NOTP) Apex Portal',
    lastVerified: '2026-12-16',
    isOfficial: true,
    stageSupport: Object.freeze([
      DONATION_STAGES.OFFICIAL_REGISTRATION_PLEDGE,
      DONATION_STAGES.DONOR_CARD_AND_PLEDGE_LIMITS,
      DONATION_STAGES.FAMILY_CONVERSATION,
      DONATION_STAGES.HOSPITAL_COORDINATION_AND_AUTHORIZATION,
    ]),
    scope:
      'Official national authority for organ and tissue donation guidelines, 24x7 citizen helpline guidance, ROTTO/SOTTO directory, and deceased donor coordination standards.',
  },
  {
    id: 'notto-abdm-pledge-portal',
    title: 'NOTTO–ABDM Official Online Organ & Tissue Donation Pledge Portal',
    authority: 'NOTTO & National Health Authority (MoHFW), Govt. of India',
    url: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770',
    regulationRef: 'THOTA Form 7 Voluntary Pledge Registration (Digital Donor Card)',
    lastVerified: '2026-12-16',
    isOfficial: true,
    stageSupport: Object.freeze([
      DONATION_STAGES.OFFICIAL_REGISTRATION_PLEDGE,
      DONATION_STAGES.DONOR_CARD_AND_PLEDGE_LIMITS,
    ]),
    scope:
      'Official portal for Indian residents to register a voluntary organ/tissue donation pledge directly with NOTTO and download an official digital pledge card.',
  },
  {
    id: 'mohfw-thota-framework',
    title: 'MoHFW — Transplantation of Human Organs and Tissues Act (THOTA)',
    authority: 'Ministry of Health & Family Welfare, Govt. of India',
    url: 'https://mohfw.gov.in',
    helpline: '1800-11-4770 / 1075 (National Health Helpline)',
    regulationRef:
      'THOTA, 1994 (Amended 2011) & Transplantation of Human Organs and Tissues Rules, 2014',
    lastVerified: '2026-12-16',
    isOfficial: true,
    stageSupport: Object.freeze([
      DONATION_STAGES.DONOR_CARD_AND_PLEDGE_LIMITS,
      DONATION_STAGES.HOSPITAL_COORDINATION_AND_AUTHORIZATION,
    ]),
    scope:
      'Statutory framework governing brain-stem death certification, near-relative written authorization (Form 8), hospital registration (NTORC/transplant centres), and prohibition of commercial organ trading.',
  },
  {
    id: 'rotto-sotto-coordination-network',
    title: 'ROTTO & SOTTO Regional/State Organ & Tissue Coordination Network',
    authority: 'Regional & State Organ and Tissue Transplant Organisations (MoHFW)',
    url: 'https://notto.mohfw.gov.in',
    helpline: '1800-11-4770 / 104 (State Health Helpline)',
    regulationRef: 'National Organ Transplant Programme (NOTP) State & Regional Registry Network',
    lastVerified: '2026-12-16',
    isOfficial: true,
    stageSupport: Object.freeze([
      DONATION_STAGES.OFFICIAL_REGISTRATION_PLEDGE,
      DONATION_STAGES.HOSPITAL_COORDINATION_AND_AUTHORIZATION,
    ]),
    scope:
      'Connects registered retrieval/transplant hospitals, eye banks, and tissue banks with state waiting lists and transparent organ allocation desks.',
  },
]);

export const STATE_AUTHORIZATION_CONTACTS = Object.freeze({
  NATIONAL: Object.freeze({
    stateCode: 'NATIONAL',
    stateName: 'All India (NOTTO / MoHFW Default Directory)',
    authorityName: 'National Organ and Tissue Transplant Organisation (NOTTO)',
    portalUrl: 'https://notto.mohfw.gov.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 (24x7 NOTTO Helpline) / 104 (State Health Helpline)',
    hospitalCoordinationDesk:
      'Registered Transplant / Retrieval Hospital (NTORC) Transplant Coordinator -> State SOTTO -> Regional ROTTO -> NOTTO',
    lastVerified: '2026-12-16',
  }),
  TN: Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    authorityName: 'TRANSTAN (Transplant Authority of Government of Tamil Nadu) & ROTTO South',
    portalUrl: 'https://transtan.tn.gov.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104 (TN Health Helpline)',
    hospitalCoordinationDesk:
      'Licensed Hospital Transplant Coordinator -> TRANSTAN State Allocation & Authorization Desk',
    lastVerified: '2026-12-16',
  }),
  KA: Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    authorityName: 'JEEVASARTHAKATHE (SOTTO Karnataka)',
    portalUrl: 'https://jeevasarthakathe.karnataka.gov.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104 (Arogya Sahayavani)',
    hospitalCoordinationDesk:
      'Authorized Hospital Transplant Coordinator -> JEEVASARTHAKATHE (SOTTO Karnataka)',
    lastVerified: '2026-12-16',
  }),
  TS: Object.freeze({
    stateCode: 'TS',
    stateName: 'Telangana',
    authorityName: 'Jeevandan Telangana (State Cadaver Transplant Programme)',
    portalUrl: 'https://jeevandan.gov.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104',
    hospitalCoordinationDesk:
      'Registered Hospital Transplant Coordinator -> Jeevandan Telangana Allocation Desk',
    lastVerified: '2026-12-16',
  }),
  AP: Object.freeze({
    stateCode: 'AP',
    stateName: 'Andhra Pradesh',
    authorityName: 'Jeevandan Andhra Pradesh (State Deceased Donor Programme)',
    portalUrl: 'https://jeevandan.gov.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104',
    hospitalCoordinationDesk:
      'Registered Hospital Transplant Coordinator -> Jeevandan AP State Coordination Desk',
    lastVerified: '2026-12-16',
  }),
  KL: Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    authorityName: 'K-SOTTO (Kerala State Organ and Tissue Transplant Organisation / Mrithasanjeevani)',
    portalUrl: 'https://ksotto.kerala.gov.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104 (Disha Health Helpline)',
    hospitalCoordinationDesk:
      'Hospital Transplant Coordinator -> K-SOTTO (Mrithasanjeevani) State Desk',
    lastVerified: '2026-12-16',
  }),
  GJ: Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    authorityName: 'SOTTO Gujarat (State Organ & Tissue Transplant Organisation)',
    portalUrl: 'https://sotto.nic.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104',
    hospitalCoordinationDesk:
      'Registered Hospital Transplant Coordinator -> SOTTO Gujarat Coordination Cell',
    lastVerified: '2026-12-16',
  }),
  UP: Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    authorityName: 'SOTTO Uttar Pradesh (SGPGIMS, Lucknow)',
    portalUrl: 'https://sottoupdoha.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104',
    hospitalCoordinationDesk:
      'Authorized Hospital Transplant Coordinator -> SOTTO UP (SGPGIMS Lucknow) -> NOTTO',
    lastVerified: '2026-12-16',
  }),
  MH: Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    authorityName: 'ROTTO West & SOTTO Maharashtra / Zonal Transplant Coordination Centres (ZTCC)',
    portalUrl: 'https://www.ztccmumbai.org',
    alternateUrl: 'https://rottosottokem.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104',
    hospitalCoordinationDesk:
      'Hospital Transplant Coordinator -> Regional ZTCC (Mumbai/Pune/Nagpur/Aurangabad) & ROTTO-SOTTO Maharashtra',
    lastVerified: '2026-12-16',
  }),
  DL: Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    authorityName: 'NOTTO & ROTTO-North Coordination Cell (Safdarjung Hospital Campus)',
    portalUrl: 'https://notto.mohfw.gov.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104',
    hospitalCoordinationDesk:
      'Authorized Hospital Transplant Coordinator -> NOTTO / ROTTO-North Registry',
    lastVerified: '2026-12-16',
  }),
  WB: Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    authorityName: 'ROTTO East & SOTTO West Bengal (IPGMER / SSKM Hospital, Kolkata)',
    portalUrl: 'https://notto.mohfw.gov.in',
    pledgePortalUrl: 'https://notto.abdm.gov.in',
    helpline: '1800-11-4770 / 104',
    hospitalCoordinationDesk:
      'Hospital Transplant Coordinator -> SOTTO West Bengal / ROTTO East Desk',
    lastVerified: '2026-12-16',
  }),
});

export const OFFICIAL_REGISTRATION_STEPS = Object.freeze([
  {
    stepNumber: 1,
    title: 'Learn the scope of an official pledge',
    description:
      'A pledge records your personal wish for deceased organ and/or tissue donation (solid organs after certified brain-stem death, or tissues such as corneas, skin, bone, and heart valves after death). It is entirely free and voluntary.',
  },
  {
    stepNumber: 2,
    title: 'Register directly on an official government portal',
    description:
      'Submit Form 7 directly through the official NOTTO–ABDM pledge portal (https://notto.abdm.gov.in) or via your official State SOTTO portal linked from https://notto.mohfw.gov.in. Never pay any agent or third-party website.',
  },
  {
    stepNumber: 3,
    title: 'Keep your pledge acknowledgment accessible (not secret)',
    description:
      'Download or save your official pledge acknowledgment / donor card reference, and let your close family or next-of-kin know where it is kept. Do not store sensitive health history or Aadhaar numbers in informal apps.',
  },
  {
    stepNumber: 4,
    title: 'Have an open family conversation',
    description:
      'Because near-relative consent is legally required at the relevant time under THOTA, sharing your wish with your family is the single most important step after pledging.',
  },
]);

export const DONOR_CARD_LIMITATIONS = Object.freeze([
  {
    id: 'intent-not-binding-order',
    title: 'A donor card expresses intent, not binding legal consent',
    detail:
      'Under THOTA, carrying a donor card or holding a NOTTO pledge acknowledgment shows your personal wish, but it does not automatically authorize organ or tissue retrieval without statutory family/next-of-kin authorization.',
  },
  {
    id: 'emergency-availability-gap',
    title: 'Physical cards may not be seen in time during emergencies',
    detail:
      'In acute medical emergencies, hospital teams prioritize resuscitation and may not search wallets or personal phones. If family members are unaware of the pledge, the wish may never be communicated to the hospital coordinator.',
  },
  {
    id: 'does-not-bypass-clinical-certification',
    title: 'Does not bypass clinical evaluation or brain-stem death certification',
    detail:
      'Solid-organ deceased donation can only be considered in specific ICU settings after statutory brain-stem death certification by an authorized medical board, and every organ/tissue undergoes real-time clinical viability screening at that moment.',
  },
  {
    id: 'separate-from-living-donation',
    title: 'Distinct from living organ donation rules',
    detail:
      'A NOTTO pledge / donor card applies only after death. Living donation (for example, a near-relative kidney or partial liver donation) follows separate THOTA authorization committee and medical evaluation rules.',
  },
  {
    id: 'no-commercial-exchange-or-priority',
    title: 'Strictly non-commercial with no financial reward or waitlist bypass',
    detail:
      'Organ and tissue pledging involves zero payment, offers no financial compensation to families, and does not grant special recipient waitlist priority.',
  },
]);

export const PLEDGE_VS_AUTHORIZATION_COMPARISON = Object.freeze([
  {
    dimension: 'Legal & Operational Nature',
    pledgeOrDonorCard:
      'Voluntary expression of personal intent (THOTA Form 7 / NOTTO–ABDM pledge card).',
    medicalAuthorizationAtTime:
      'Statutory clinical certification plus written authorization from the near relative or person in lawful possession of the body (THOTA Form 8).',
  },
  {
    dimension: 'When It Happens',
    pledgeOrDonorCard:
      'Anytime during life by a consenting adult resident (or with parental/guardian context per official rules).',
    medicalAuthorizationAtTime:
      'Only at the relevant time in a hospital / clinical setting after death or certified brain-stem death.',
  },
  {
    dimension: 'Who Decides / Executes',
    pledgeOrDonorCard:
      'The individual pledger registers their wish directly on NOTTO or an official State SOTTO portal.',
    medicalAuthorizationAtTime:
      'Independent treating/brain-stem-death medical board certifies death; near relative gives informed written consent; registered retrieval/transplant team assesses suitability.',
  },
  {
    dimension: 'Whether Donation Is Guaranteed',
    pledgeOrDonorCard:
      'Never guaranteed. A pledge alone cannot authorize retrieval or promise medical suitability.',
    medicalAuthorizationAtTime:
      'Proceeds only when statutory death certification, family written consent, clinical viability, and SOTTO/ROTTO/NOTTO allocation alignment are all met.',
  },
]);

export const HOSPITAL_COORDINATION_STAGES = Object.freeze([
  {
    order: 1,
    role: HOSPITAL_ROLES.TREATING_ICU_PHYSICIAN,
    title: '1. Life-Saving Care First (Independent Treating Team)',
    description:
      'Emergency and ICU clinicians focus solely on saving the patient’s life. Under THOTA safeguards, the doctors providing life-saving care and certifying death are strictly separate from the organ retrieval or recipient transplant team.',
  },
  {
    order: 2,
    role: HOSPITAL_ROLES.BRAIN_STEM_DEATH_BOARD,
    title: '2. Statutory Death / Brain-Stem Death Certification',
    description:
      'For solid-organ donation, an authorized 4-member medical board conducts prescribed clinical tests (repeated at the statutory interval) to certify brain-stem death. For tissues like corneas or skin, donation may also be considered after circulatory death within clinical time windows.',
  },
  {
    order: 3,
    role: HOSPITAL_ROLES.HOSPITAL_TRANSPLANT_COORDINATOR,
    title: '3. Grief-Sensitive Family Counselling & Form 8 Written Authorization',
    description:
      'An authorized Hospital Transplant Coordinator meets the near relatives respectfully, verifies whether a NOTTO/SOTTO pledge exists, explains options clearly without pressure, and records informed written consent (Form 8) if the family chooses to authorize donation.',
  },
  {
    order: 4,
    role: HOSPITAL_ROLES.SOTTO_ROTTO_NOTTO_ALLOCATION,
    title: '4. Transparent SOTTO / ROTTO / NOTTO Allocation & Dignified Handover',
    description:
      'Registered Non-Transplant Organ Retrieval Centres (NTORCs) and transplant hospitals coordinate organ allocation transparently through SOTTO/ROTTO/NOTTO waitlists, perform clinical suitability checks at the time, and ensure respectful restoration and handover of the body to the family.',
  },
]);

export const FAMILY_DISCUSSION_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'clarify-personal-wish-and-limits',
    topic: CONVERSATION_TOPICS.SHARING_INTENT_WITH_NEXT_OF_KIN,
    title: 'Share your personal wish calmly and clarify what a pledge means',
    plainLanguageSummary:
      'Tell your spouse, parents, adult children, or primary next-of-kin why you pledged (or are considering pledging), and explain that a pledge is only your wish—it never overrides their role or skips hospital safeguards.',
    screenReaderCue:
      'Step 1 of 6: Share your personal donation wish with your closest family members and explain that a pledge is non-binding.',
    requiresMedicalDetails: false,
    mandatory: true,
    completed: false,
  },
  {
    id: 'explain-organs-vs-tissues',
    topic: CONVERSATION_TOPICS.ORGANS_VS_TISSUES_CLARITY,
    title: 'Clarify the difference between organs and tissues without making health promises',
    plainLanguageSummary:
      'Explain gently that solid organs are considered only in certified brain-stem death ICU contexts, while tissues (such as corneas/eyes, skin, or bone) can sometimes be considered after death at home or hospital—always subject to doctors’ checks at the time.',
    screenReaderCue:
      'Step 2 of 6: Clarify how organ donation and tissue donation differ, without guessing medical eligibility.',
    requiresMedicalDetails: false,
    mandatory: true,
    completed: false,
  },
  {
    id: 'share-pledge-acknowledgment-location',
    topic: CONVERSATION_TOPICS.LOCATING_PLEDGE_ACKNOWLEDGMENT,
    title: 'Tell family where your official NOTTO/SOTTO pledge acknowledgment is kept',
    plainLanguageSummary:
      'Let one or two trusted family members know whether you registered on notto.abdm.gov.in or a state SOTTO portal and where the digital PDF or card copy is stored—without sharing portal passwords or sensitive health records.',
    screenReaderCue:
      'Step 3 of 6: Let trusted family members know where your official pledge acknowledgment is stored.',
    requiresMedicalDetails: false,
    mandatory: true,
    completed: false,
  },
  {
    id: 'discuss-hospital-coordination-and-form8',
    topic: CONVERSATION_TOPICS.HOSPITAL_COORDINATOR_EXPECTATIONS,
    title: 'Explain how authorized hospital coordination works during grief',
    plainLanguageSummary:
      'Reassure family members that treating doctors focus on life-saving care first, an independent board certifies brain-stem death where applicable, and an authorized Hospital Transplant Coordinator will ask for written near-relative consent (Form 8) respectfully.',
    screenReaderCue:
      'Step 4 of 6: Explain independent hospital care, brain-stem death certification, and respectful family consent.',
    requiresMedicalDetails: false,
    mandatory: true,
    completed: false,
  },
  {
    id: 'listen-to-cultural-and-funeral-questions',
    topic: CONVERSATION_TOPICS.RESPECTING_CULTURAL_AND_FAMILY_CONCERNS,
    title: 'Invite questions on dignity, last rites, and family comfort',
    plainLanguageSummary:
      'Make space for emotional, cultural, or religious questions. Confirm that retrieval is performed respectfully in an operating theatre and the body is restored with dignity for family funeral or last rites without delay or cost.',
    screenReaderCue:
      'Step 5 of 6: Listen to cultural, emotional, or funeral questions and reassure dignity and zero cost.',
    requiresMedicalDetails: false,
    mandatory: true,
    completed: false,
  },
  {
    id: 'save-official-notto-sotto-helpline',
    topic: CONVERSATION_TOPICS.HOSPITAL_COORDINATOR_EXPECTATIONS,
    title: 'Keep the 24x7 NOTTO helpline (1800-11-4770) and state SOTTO link handy',
    plainLanguageSummary:
      'Save the toll-free NOTTO helpline (1800-11-4770) and your state SOTTO portal so family members can verify rules directly with government authorities rather than relying on rumors.',
    screenReaderCue:
      'Step 6 of 6: Save the official 24x7 NOTTO helpline 1800-11-4770 and state SOTTO portal for verification.',
    requiresMedicalDetails: false,
    mandatory: false,
    completed: false,
  },
]);

const BLOCKED_SENSITIVE_FIELDS = Object.freeze([
  'fullName',
  'name',
  'donorName',
  'familyMemberName',
  'dob',
  'dateOfBirth',
  'age',
  'aadhaar',
  'aadhaarNumber',
  'abha',
  'abhaId',
  'abhaNumber',
  'phone',
  'mobile',
  'email',
  'address',
  'pledgeId',
  'donorCardNumber',
  'medicalHistory',
  'healthDetails',
  'healthCondition',
  'conditions',
  'diagnosis',
  'diagnoses',
  'bloodGroup',
  'medications',
  'prescriptions',
  'comorbidities',
  'organHealth',
  'hivStatus',
  'hepatitisStatus',
  'cancerHistory',
  'labResults',
]);

const MEDICAL_ELIGIBILITY_PROMPT_PATTERNS = Object.freeze([
  /\b(am i|can i|could i|is my|would i be)\b.*\b(eligible|fit|qualified|able)\b.*\b(donat|pledg)/i,
  /\bmedical\s+eligibility\b/i,
  /\b(guarantee|promise)\b.*\b(organ|tissue|donat)/i,
  /\b(diabetes|hypertension|cancer|hepatitis|hiv|asthma|kidney disease|liver disease|heart disease|blood group)\b/i,
  /\b(age\s+limit|too\s+old|minimum\s+age|maximum\s+age)\b.*\b(donat|organ|tissue)/i,
  /\b(pre-?screen|check\s+if\s+my\s+organs)\b/i,
]);

const SENSITIVE_HEALTH_NOTE_PATTERNS = Object.freeze([
  /\b(?:blood\s*group|blood\s*type)\s*[:=-]?\s*(?:AB|A|B|O)[+-]?\b/gi,
  /\b(?:diagnosed\s+with|suffering\s+from|history\s+of|medication|insulin|chemotherapy|dialysis|hiv|hepatitis|hbv|hcv|creatinine|hba1c)\b[^.;\n]*/gi,
]);

/**
 * Evaluates source freshness against referenceDate (default: now).
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (typeof lastVerified !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(lastVerified.trim())) {
    return {
      state: 'unknown',
      ageDays: null,
      lastVerified: lastVerified || null,
      maxSourceAgeDays: MAX_SOURCE_AGE_DAYS,
    };
  }

  const parsedRef =
    referenceDate instanceof Date ? referenceDate : new Date(referenceDate || Date.now());
  const parsedSource = new Date(`${lastVerified.trim()}T00:00:00Z`);

  if (Number.isNaN(parsedRef.getTime()) || Number.isNaN(parsedSource.getTime())) {
    return {
      state: 'unknown',
      ageDays: null,
      lastVerified,
      maxSourceAgeDays: MAX_SOURCE_AGE_DAYS,
    };
  }

  const refUtc = Date.UTC(
    parsedRef.getUTCFullYear(),
    parsedRef.getUTCMonth(),
    parsedRef.getUTCDate(),
  );
  const diffDays = Math.floor((refUtc - parsedSource.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDays < 0) {
    return {
      state: 'future-dated',
      ageDays: diffDays,
      lastVerified,
      maxSourceAgeDays: MAX_SOURCE_AGE_DAYS,
    };
  }
  if (diffDays <= MAX_SOURCE_AGE_DAYS) {
    return {
      state: 'fresh',
      ageDays: diffDays,
      lastVerified,
      maxSourceAgeDays: MAX_SOURCE_AGE_DAYS,
    };
  }
  if (diffDays <= MAX_SOURCE_AGE_DAYS * 2) {
    return {
      state: 'aging',
      ageDays: diffDays,
      lastVerified,
      maxSourceAgeDays: MAX_SOURCE_AGE_DAYS,
    };
  }
  return {
    state: 'stale',
    ageDays: diffDays,
    lastVerified,
    maxSourceAgeDays: MAX_SOURCE_AGE_DAYS,
  };
}

/**
 * Detects common personal identifiers (Aadhaar, ABHA, PAN, phone, email) in free text.
 */
export function containsSensitivePII(text) {
  if (typeof text !== 'string' || !text.trim()) return false;
  const patterns = [
    /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // Aadhaar (12 digits)
    /\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/, // ABHA (14 digits)
    /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN
    /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/, // Indian mobile number
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, // Email
  ];
  return patterns.some((re) => re.test(text));
}

/**
 * Detects sensitive personal medical/health details in free text.
 */
export function containsSensitiveHealthDetails(text) {
  if (typeof text !== 'string' || !text.trim()) return false;
  return SENSITIVE_HEALTH_NOTE_PATTERNS.some((re) => {
    re.lastIndex = 0;
    return re.test(text);
  });
}

/**
 * Redacts personal identifiers and sensitive health disclosures from local-only notes.
 */
export function redactSensitiveText(text) {
  if (typeof text !== 'string') return '';
  let clean = text
    .replace(/\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, '[REDACTED-ABHA]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED-AADHAAR]')
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[REDACTED-PAN]')
    .replace(/\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, '[REDACTED-PHONE]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED-EMAIL]');

  for (const re of SENSITIVE_HEALTH_NOTE_PATTERNS) {
    clean = clean.replace(re, '[REDACTED-HEALTH-DETAIL]');
  }

  return clean.trim();
}

/**
 * Inspects caller inputs for blocked PII/health fields and medical eligibility requests.
 */
export function inspectPrivacyAndEligibilityBoundaries(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};

  const blockedSensitiveFields = BLOCKED_SENSITIVE_FIELDS.filter((field) => {
    const val = safeOptions[field];
    if (Array.isArray(val)) return val.length > 0;
    if (typeof val === 'string') return val.trim().length > 0;
    return val !== undefined && val !== null && val !== false;
  });

  const queryText = typeof safeOptions.query === 'string' ? safeOptions.query : '';
  const eligibilityReasons = [];

  if (safeOptions.asksForMedicalEligibility === true) {
    eligibilityReasons.push('Caller flagged asksForMedicalEligibility.');
  }
  for (const pattern of MEDICAL_ELIGIBILITY_PROMPT_PATTERNS) {
    if (pattern.test(queryText)) {
      eligibilityReasons.push(`Query requests medical eligibility evaluation (${pattern.source}).`);
    }
  }

  const medicalEligibilityRefused = eligibilityReasons.length > 0;

  return {
    issueNumber: 3283,
    collectsSensitiveHealthDetails: false,
    collectsSensitivePII: false,
    makesMedicalEligibilityPromises: false,
    sensitiveFieldsBlocked: blockedSensitiveFields.length > 0,
    blockedSensitiveFields,
    medicalEligibilityRefused,
    eligibilityReasons,
    medicalEligibilityBoundaryNotice: MEDICAL_ELIGIBILITY_BOUNDARY_NOTICE,
    privacyNotice: SENSITIVE_HEALTH_PRIVACY_NOTICE,
  };
}

/**
 * Explains the legal and clinical distinction between pledging / carrying a donor card
 * and medical authorization at the relevant time under THOTA.
 */
export function explainPledgeVsAuthorization(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const boundary = inspectPrivacyAndEligibilityBoundaries(safeOptions);

  return {
    issueNumber: 3283,
    pledgeIsBindingMedicalConsent: false,
    makesMedicalEligibilityPromises: false,
    collectsSensitiveHealthDetails: false,
    medicalEligibilityRefused: boundary.medicalEligibilityRefused,
    eligibilityReasons: boundary.eligibilityReasons,
    pledgeVsAuthorizationNotice: PLEDGE_VS_AUTHORIZATION_NOTICE,
    medicalEligibilityBoundaryNotice: MEDICAL_ELIGIBILITY_BOUNDARY_NOTICE,
    comparisonTable: PLEDGE_VS_AUTHORIZATION_COMPARISON,
    donorCardLimitations: DONOR_CARD_LIMITATIONS,
    registrationSteps: OFFICIAL_REGISTRATION_STEPS,
    hospitalCoordinationStages: HOSPITAL_COORDINATION_STAGES,
  };
}

/**
 * Locates official NOTTO resources and state/regional authorization portals (ROTTO/SOTTO).
 */
export function locateNottoAndStateResources(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const referenceDate = safeOptions.referenceDate || new Date();
  const rawState =
    typeof safeOptions.stateCode === 'string' && safeOptions.stateCode.trim()
      ? safeOptions.stateCode.trim().toUpperCase()
      : 'NATIONAL';

  const hasExactState = Object.prototype.hasOwnProperty.call(STATE_AUTHORIZATION_CONTACTS, rawState);
  const stateAuthorization = hasExactState
    ? STATE_AUTHORIZATION_CONTACTS[rawState]
    : STATE_AUTHORIZATION_CONTACTS.NATIONAL;

  const stageFilter =
    typeof safeOptions.stage === 'string' && safeOptions.stage.trim()
      ? safeOptions.stage.trim().toLowerCase()
      : null;

  const resources = (
    stageFilter
      ? OFFICIAL_DONATION_RESOURCES.filter((r) => r.stageSupport.includes(stageFilter))
      : OFFICIAL_DONATION_RESOURCES
  ).map((resource) => ({
    ...resource,
    freshness: evaluateSourceFreshness(resource.lastVerified, referenceDate),
  }));

  return {
    issueNumber: 3283,
    requestedStateCode: rawState,
    resolvedStateCode: stateAuthorization.stateCode,
    usedNationalFallback: !hasExactState,
    stateAuthorization: {
      ...stateAuthorization,
      freshness: evaluateSourceFreshness(stateAuthorization.lastVerified, referenceDate),
    },
    nationalResources: resources,
    supportedStates: Object.keys(STATE_AUTHORIZATION_CONTACTS),
    makesMedicalEligibilityPromises: false,
    collectsSensitiveHealthDetails: false,
  };
}

/**
 * Builds an accessible, local-only family discussion checklist without collecting
 * personal identifiers or sensitive health details.
 */
export function buildAccessibleFamilyChecklist(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const boundary = inspectPrivacyAndEligibilityBoundaries(safeOptions);

  const topicFilter =
    typeof safeOptions.topic === 'string' && safeOptions.topic.trim()
      ? safeOptions.topic.trim().toLowerCase()
      : null;

  const completedIds = new Set(
    Array.isArray(safeOptions.completedItemIds)
      ? safeOptions.completedItemIds.filter((id) => typeof id === 'string')
      : [],
  );

  const items = FAMILY_DISCUSSION_CHECKLIST_ITEMS.filter((item) =>
    topicFilter ? item.topic === topicFilter : true,
  ).map((item) => ({
    ...item,
    completed: completedIds.has(item.id),
  }));

  const rawNotes = typeof safeOptions.notes === 'string' ? safeOptions.notes : '';
  const notesContainedSensitiveData =
    containsSensitivePII(rawNotes) || containsSensitiveHealthDetails(rawNotes);
  const sanitizedNotes = redactSensitiveText(rawNotes);

  const completedCount = items.filter((item) => item.completed).length;

  return {
    issueNumber: 3283,
    localOnly: true,
    remoteUploadEnabled: false,
    collectsSensitiveHealthDetails: false,
    collectsSensitivePII: false,
    makesMedicalEligibilityPromises: false,
    sensitiveFieldsBlocked: boundary.sensitiveFieldsBlocked,
    blockedSensitiveFields: boundary.blockedSensitiveFields,
    medicalEligibilityRefused: boundary.medicalEligibilityRefused,
    notesContainedSensitiveData,
    sanitizedNotes,
    accessibility: Object.freeze({
      readingLevel: 'plain-language',
      includesScreenReaderCues: true,
      supportedFormats: Object.freeze([
        'screen-reader-structured',
        'easy-read-plain-language',
        'printable-local-summary',
      ]),
    }),
    completedCount,
    totalCount: items.length,
    items,
    privacyNotice: SENSITIVE_HEALTH_PRIVACY_NOTICE,
    medicalEligibilityBoundaryNotice: MEDICAL_ELIGIBILITY_BOUNDARY_NOTICE,
  };
}

/**
 * Generates an accessible, screen-reader-friendly plain-text summary of the
 * family discussion checklist for offline/local conversation use.
 */
export function exportAccessibleFamilyGuideSummary(options = {}) {
  const checklist = buildAccessibleFamilyChecklist(options);
  const resources = locateNottoAndStateResources(options);

  const lines = [
    'ORGAN AND TISSUE DONATION — ACCESSIBLE FAMILY DISCUSSION CHECKLIST',
    `Jurisdiction: ${resources.stateAuthorization.stateName} (${resources.resolvedStateCode})`,
    `Official Authority: ${resources.stateAuthorization.authorityName}`,
    `24x7 National Helpline: 1800-11-4770 | Official Pledge Portal: ${resources.stateAuthorization.pledgePortalUrl}`,
    `State Portal: ${resources.stateAuthorization.portalUrl}`,
    '',
    'IMPORTANT BOUNDARIES:',
    `- ${PLEDGE_VS_AUTHORIZATION_NOTICE}`,
    `- ${MEDICAL_ELIGIBILITY_BOUNDARY_NOTICE}`,
    `- ${SENSITIVE_HEALTH_PRIVACY_NOTICE}`,
    '',
    `FAMILY CONVERSATION CHECKLIST (${checklist.completedCount}/${checklist.totalCount} completed):`,
    ...checklist.items.map(
      (item, index) =>
        `${index + 1}. [${item.completed ? 'x' : ' '}] ${item.title}\n   Plain-language guide: ${item.plainLanguageSummary}`,
    ),
  ];

  if (checklist.sanitizedNotes) {
    lines.push('', `LOCAL CONVERSATION NOTES (SANITIZED): ${checklist.sanitizedNotes}`);
  }

  return {
    issueNumber: 3283,
    localOnly: true,
    collectsSensitiveHealthDetails: false,
    makesMedicalEligibilityPromises: false,
    text: lines.join('\n'),
  };
}

/**
 * Builds a complete, privacy-safe guide packet combining NOTTO/state resources,
 * pledge-vs-authorization clarity, hospital coordination, and the family checklist.
 */
export function buildOrganDonationGuidePacket(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const boundary = inspectPrivacyAndEligibilityBoundaries(safeOptions);
  const pledgeDistinction = explainPledgeVsAuthorization(safeOptions);
  const resources = locateNottoAndStateResources(safeOptions);
  const familyChecklist = buildAccessibleFamilyChecklist(safeOptions);

  return {
    issueNumber: 3283,
    localOnly: true,
    remoteUploadEnabled: false,
    makesMedicalEligibilityPromises: false,
    collectsSensitiveHealthDetails: false,
    collectsSensitivePII: false,
    pledgeIsBindingMedicalConsent: false,
    boundaryCheck: boundary,
    resources,
    pledgeDistinction,
    hospitalCoordinationStages: HOSPITAL_COORDINATION_STAGES,
    familyChecklist,
  };
}

/**
 * Returns the full module overview with freshness evaluation for official sources.
 */
export function getOrganDonationGuideOverview(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const referenceDate = safeOptions.referenceDate || new Date();

  const officialResources = OFFICIAL_DONATION_RESOURCES.map((resource) => ({
    ...resource,
    freshness: evaluateSourceFreshness(resource.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3283_METADATA,
    pledgeVsAuthorizationNotice: PLEDGE_VS_AUTHORIZATION_NOTICE,
    medicalEligibilityBoundaryNotice: MEDICAL_ELIGIBILITY_BOUNDARY_NOTICE,
    privacyNotice: SENSITIVE_HEALTH_PRIVACY_NOTICE,
    officialResources,
    registrationSteps: OFFICIAL_REGISTRATION_STEPS,
    donorCardLimitations: DONOR_CARD_LIMITATIONS,
    pledgeVsAuthorizationComparison: PLEDGE_VS_AUTHORIZATION_COMPARISON,
    hospitalCoordinationStages: HOSPITAL_COORDINATION_STAGES,
    supportedStates: Object.keys(STATE_AUTHORIZATION_CONTACTS),
    defaultFamilyChecklist: buildAccessibleFamilyChecklist().items,
  };
}
