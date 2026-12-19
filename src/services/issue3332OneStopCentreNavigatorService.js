/**
 * issue3332OneStopCentreNavigatorService.js
 *
 * Issue #3332: One Stop Centre Services, Referral Eligibility and District Contact Navigator.
 *
 * Helps women and families understand integrated support services offered through
 * Government of India Sakhi One Stop Centres (Mission Shakti — Sambal), check
 * non-identifying referral eligibility, and find verified district contacts with
 * operating details and explicit source verification dates.
 *
 * Mandatory Acceptance Criteria & Guardrails:
 * 1. Explain core service categories: emergency response & police facilitation,
 *    medical assistance, psycho-social counselling, legal aid & rights orientation,
 *    and temporary emergency shelter support (plus video-conferencing linkage).
 * 2. Keep One Stop Centre navigation and referral eligibility explicitly DISTINCT
 *    from domestic-violence court remedy guidance (e.g., PWDVA Sec. 12 Magistrate
 *    petitions, Protection/Residence/Maintenance/Custody Orders, or litigation advice).
 * 3. Provide verified district contact and operating details strictly from HTTPS
 *    `.gov.in` / `.nic.in` sources with ISO-8601 source verification dates and
 *    freshness evaluation; mark unpublished fields transparently without fabrication.
 * 4. Include prominent privacy and immediate-safety notices (including shared-device
 *    browser safety guidance) alongside national 24x7 emergency contact options.
 * 5. STRICTLY DO NOT collect case narratives or publish survivor identities
 *    (enforced structurally, via key/text guards, and zero remote upload).
 */

import { escapeHtml } from '../utils/printHtml.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const ISSUE_3332_METADATA = Object.freeze({
  issueNumber: 3332,
  title: 'One Stop Centre Services, Referral Eligibility and District Contact Navigator',
  domain: 'women-family-crisis-support-osc-navigation',
  statutoryAndSchemeBasis:
    'Mission Shakti Guidelines (Sambal Sub-Scheme — Sakhi One Stop Centre & Women Helpline 181, MWCD GoI); Protection of Women from Domestic Violence Act, 2005 (referral interface only; court remedies kept distinct); Bharatiya Nagarik Suraksha Sanhita, 2023 (Zero FIR); Legal Services Authorities Act, 1987 (NALSA/DLSA Free Legal Aid); Juvenile Justice (Care and Protection of Children) Act, 2015 & POCSO Act, 2012 (CWC linkage for minors)',
  lastVerified: '2026-12-19',
  explainsCoreServiceCategories: true,
  distinctFromDvCourtRemedyGuidance: true,
  providesVerifiedDistrictContactsWithSourceDates: true,
  includesPrivacyAndImmediateSafetyNotices: true,
  providesEmergencyContactOptions: true,
  collectsCaseNarratives: false,
  publishesSurvivorIdentities: false,
  providesCourtRemedyLitigationAdvice: false,
  remoteUploadEnabled: false,
  storesSurvivorPII: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const AGING_SOURCE_AGE_DAYS = 180;
export const MAX_PUBLIC_TEXT_LENGTH = 300;
export const OSC_MAX_TEMPORARY_SHELTER_DAYS = 5;

export const PRIVACY_AND_NO_NARRATIVE_NOTICE =
  'Privacy & No-Narrative Guarantee: This navigator does NOT ask for, collect, store, or upload case narratives, incident descriptions, FIR details, or survivor/family identities. All service checks and district lookups use only non-identifying categories and stay strictly on your device.';

export const IMMEDIATE_SAFETY_AND_DEVICE_NOTICE =
  'Immediate Safety Notice: If you or someone in your family is in immediate physical danger, call 112 (Emergency Police/Ambulance) or 181 (24x7 Women Helpline) right away, or move to a safe public place, hospital, or nearest police station. Digital Safety Tip: If you share this phone or computer with someone unsafe, use private/incognito mode, clear browser history after viewing, or call from a trusted phone.';

export const SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE =
  'Scope Boundary Notice: This tool explains Sakhi One Stop Centre (OSC) crisis services, referral eligibility, and verified district contacts. It is intentionally distinct from domestic-violence court remedy guidance (such as filing PWDVA Section 12 applications, Protection Orders, Residence Orders, Monetary Relief/Maintenance, Custody Orders, or court litigation strategy), which should be pursued through a District Protection Officer, District Legal Services Authority (DLSA / 15100), or dedicated court-remedy legal guidance.';

export const OFFICIAL_SOURCE_ONLY_NOTICE =
  'Official-Source Guarantee: District OSC contacts and operating details are accepted ONLY from verified HTTPS (.gov.in / .nic.in) government disclosures with explicit source verification dates. Unpublished direct desk phone lines or street coordinates are marked as not published or suppressed for safety—never fabricated.';

export const OSC_SERVICE_CATEGORY_IDS = Object.freeze({
  EMERGENCY_RESCUE_POLICE: 'emergency_rescue_police',
  MEDICAL_ASSISTANCE: 'medical_assistance',
  PSYCHO_SOCIAL_COUNSELLING: 'psycho_social_counselling',
  LEGAL_AID_ORIENTATION: 'legal_aid_orientation',
  TEMPORARY_SHELTER_SUPPORT: 'temporary_shelter_support',
  VIDEO_CONFERENCING_LINKAGE: 'video_conferencing_linkage',
});

export const FRESHNESS_STATUSES = Object.freeze({
  FRESH: 'FRESH',
  AGING: 'AGING',
  STALE: 'STALE',
  NOT_PUBLISHED: 'NOT_PUBLISHED',
  INVALID: 'INVALID',
});

export const REFERRAL_CALLER_ROLES = Object.freeze({
  SELF_WOMAN_IN_DISTRESS: 'self_woman_in_distress',
  FAMILY_OR_TRUSTED_FRIEND: 'family_or_trusted_friend',
  FRONTLINE_OR_COMMUNITY_WORKER: 'frontline_or_community_worker',
  MINOR_OR_GUARDIAN_UNDER_18: 'minor_or_guardian_under_18',
});

export const SCOPE_CLASSIFICATIONS = Object.freeze({
  WITHIN_OSC_NAVIGATOR_SCOPE: 'within_osc_navigator_scope',
  OUTSIDE_SCOPE_DV_COURT_REMEDY: 'outside_scope_dv_court_remedy',
  MIXED_OSC_CRISIS_AND_COURT_REFERRAL: 'mixed_osc_crisis_and_court_referral',
});

export const CORRECTION_REPORT_REASONS = Object.freeze({
  OUTDATED_DISTRICT_PHONE_OR_DESK: 'outdated_district_phone_or_desk',
  WRONG_OPERATING_HOURS_OR_SHELTER_STATUS: 'wrong_operating_hours_or_shelter_status',
  BROKEN_OR_UPDATED_GOV_SOURCE_URL: 'broken_or_updated_gov_source_url',
  CENTRE_RELOCATED_OR_MERGED: 'centre_relocated_or_merged',
  UNSAFE_ADDRESS_OR_IDENTITY_EXPOSURE: 'unsafe_address_or_identity_exposure',
});

export const EMERGENCY_CONTACT_OPTIONS = Object.freeze([
  Object.freeze({
    id: 'erss-112',
    name: 'National Emergency Response Support System (ERSS)',
    number: '112',
    availability: '24x7 Toll-Free',
    scope: 'Immediate police rescue, ambulance dispatch, and fire/emergency response nationwide.',
    category: 'immediate_danger',
    officialUrl: 'https://112.gov.in',
  }),
  Object.freeze({
    id: 'whl-181',
    name: 'Women Helpline (Sakhi OSC Integrated Helpline)',
    number: '181',
    availability: '24x7 Toll-Free',
    scope: 'Direct 24x7 crisis support, rescue coordination, and linkage to the nearest District Sakhi One Stop Centre.',
    category: 'women_crisis_and_osc',
    officialUrl: 'https://missionshakti.wcd.gov.in',
  }),
  Object.freeze({
    id: 'women-police-1091',
    name: 'Women in Distress Police Helpline',
    number: '1091',
    availability: '24x7 Toll-Free',
    scope: 'Round-the-clock police distress assistance and local patrol dispatch for women in danger.',
    category: 'immediate_danger',
    officialUrl: 'https://ncw.nic.in',
  }),
  Object.freeze({
    id: 'ambulance-108',
    name: 'Emergency Medical & Ambulance Service',
    number: '108',
    availability: '24x7 Toll-Free',
    scope: 'Emergency medical transport and trauma ambulance dispatch to the nearest government/empanelled hospital.',
    category: 'medical_emergency',
    officialUrl: 'https://nhm.gov.in',
  }),
  Object.freeze({
    id: 'childline-1098',
    name: 'CHILDLINE India (Child Protection & CWC Linkage)',
    number: '1098',
    availability: '24x7 Toll-Free',
    scope: 'Emergency rescue and Child Welfare Committee (CWC) linkage for girls and children under 18 years.',
    category: 'minor_support',
    officialUrl: 'https://wcd.nic.in',
  }),
  Object.freeze({
    id: 'nalsa-15100',
    name: 'NALSA Free Legal Services Helpline',
    number: '15100',
    availability: 'National Legal Aid Helpline',
    scope: 'Connects to State/District Legal Services Authorities (SLSA/DLSA) for free legal aid and court representation referrals.',
    category: 'legal_aid',
    officialUrl: 'https://nalsa.gov.in',
  }),
  Object.freeze({
    id: 'cybercrime-1930',
    name: 'National Cybercrime Helpline',
    number: '1930',
    availability: '24x7 Toll-Free',
    scope: 'Immediate reporting of online harassment, non-consensual imagery, blackmail, or financial cyber coercion.',
    category: 'cyber_safety',
    officialUrl: 'https://cybercrime.gov.in',
  }),
]);

export const AUTHORITATIVE_NATIONAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'mwcd-mission-shakti-osc',
    title: 'Mission Shakti Guidelines (Sambal — Sakhi One Stop Centre & Women Helpline 181)',
    authority: 'Ministry of Women and Child Development (MWCD), Government of India',
    officialUrl: 'https://missionshakti.wcd.gov.in',
    alternateUrl: 'https://wcd.nic.in',
    publicationDate: null,
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'nalsa-legal-aid',
    title: 'NALSA Free Legal Aid & District Legal Services Authorities (DLSA)',
    authority: 'National Legal Services Authority (NALSA), Government of India',
    officialUrl: 'https://nalsa.gov.in',
    alternateUrl: null,
    publicationDate: null,
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'ncw-statutory-support',
    title: 'National Commission for Women (NCW) — Support & Grievance Portal',
    authority: 'National Commission for Women, Government of India',
    officialUrl: 'https://ncw.nic.in',
    alternateUrl: 'https://ncwapps.nic.in',
    publicationDate: null,
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'cpgrams-escalation',
    title: 'CPGRAMS — Public Grievance Redress Portal',
    authority: 'Department of Administrative Reforms & Public Grievances (DARPG), Govt. of India',
    officialUrl: 'https://pgportal.gov.in',
    alternateUrl: null,
    publicationDate: null,
    lastVerified: '2026-12-19',
  }),
]);

export const OSC_SERVICE_CATEGORIES = Object.freeze([
  Object.freeze({
    id: OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
    title: 'Emergency Response, Rescue & Police Facilitation',
    shortLabel: 'Police & Rescue',
    summary:
      'Coordinates immediate rescue via 181 Women Helpline / 112 ERSS and assists with filing an FIR, Zero FIR (regardless of police station jurisdiction), or Non-Cognizable complaint with police liaison.',
    whatItCovers: Object.freeze([
      '24x7 rescue coordination through 181 / 112 PCR vans and OSC caseworkers.',
      'Facilitation in lodging FIR / Zero FIR / medico-legal intimation with police.',
      'Coordination with District Protection Officer if the survivor requests referral.',
      'Safe transport accompaniment to hospital or temporary shelter.',
    ]),
    accessConditions:
      'Free of cost. No prior FIR, identity proof, or court order is required to seek initial rescue or entry at an OSC.',
    distinctFromDvCourtRemedy:
      'Police facilitation helps with immediate safety and criminal/police reporting; it does not draft or argue civil domestic-violence Magistrate petitions.',
  }),
  Object.freeze({
    id: OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
    title: 'Medical Assistance & Medico-Legal Care',
    shortLabel: 'Medical Aid',
    summary:
      'Provides immediate medical first aid and coordinates referral to the nearest government or empanelled hospital (often co-located on district hospital premises) for treatment and medico-legal examination.',
    whatItCovers: Object.freeze([
      'Emergency trauma treatment, wound care, and ambulance linkage (108).',
      'Facilitated medico-legal examination and medical documentation strictly with informed consent.',
      'Linkage with reproductive, maternal, and mental health clinical units at the district hospital.',
    ]),
    accessConditions:
      'Free emergency medical aid and referral. Hospitals and OSCs cannot refuse urgent care for lack of Aadhaar or prior police report.',
    distinctFromDvCourtRemedy:
      'Medical records belong to the patient’s care; OSC facilitates treatment rather than conducting civil court evidentiary proceedings.',
  }),
  Object.freeze({
    id: OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
    title: 'Psycho-Social & Trauma-Informed Counselling',
    shortLabel: 'Counselling',
    summary:
      'Offers confidential crisis counselling by trained psycho-social counsellors to support emotional stabilization, personal safety planning, and informed decision-making.',
    whatItCovers: Object.freeze([
      'Immediate trauma-informed emotional support and crisis stabilization.',
      'Non-judgmental discussion of safe options without pressuring reconciliation.',
      'Optional family/support-person sessions only when explicitly consented by the woman and clinically safe.',
    ]),
    accessConditions:
      'Free and confidential. Caseworkers must not collect or publish identifying survivor narratives publicly.',
    distinctFromDvCourtRemedy:
      'Counselling supports safety and emotional well-being; it is not mandatory mediation or a substitute for independent Magistrate orders.',
  }),
  Object.freeze({
    id: OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
    title: 'Legal Aid & Rights Orientation (DLSA Referral)',
    shortLabel: 'Legal Aid',
    summary:
      'Explains basic legal rights and connects women directly with free legal aid lawyers empanelled through the District Legal Services Authority (DLSA / NALSA 15100) and OSC legal counsellors.',
    whatItCovers: Object.freeze([
      'Plain-language orientation on criminal, workplace, and protective legal options.',
      'Direct referral to DLSA free legal aid advocates regardless of income ceiling (women are entitled to free legal aid under Section 12(c) of the Legal Services Authorities Act, 1987).',
      'Assistance connecting with a Protection Officer or paralegal volunteer if requested.',
    ]),
    accessConditions:
      'Free legal aid entitlement under Section 12(c), Legal Services Authorities Act, 1987. No income certificate required for women applicants.',
    distinctFromDvCourtRemedy:
      'OSC legal aid orientation connects you to DLSA counsel; detailed PWDVA court-remedy drafting (Protection, Residence, Maintenance, or Custody Orders) sits outside this navigator.',
  }),
  Object.freeze({
    id: OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
    title: 'Temporary Emergency Shelter Support (Up to 5 Days)',
    shortLabel: 'Temporary Shelter',
    summary:
      'Provides safe, short-term residential shelter at the OSC (normally up to 5 days under Mission Shakti guidelines) along with food, hygiene kits, clothing, and safe onward accommodation referrals.',
    whatItCovers: Object.freeze([
      'Short-term crisis accommodation (normally up to 5 days; extendable temporarily during transition by district authority).',
      'Safe stay for the woman and accompanying young children (normally boys up to age 8/12 per state norms and girls).',
      'Onward referral to Shakti Sadan, Swadhar/notified shelter homes, or Child Welfare Committee (for minors) when longer stay is needed.',
    ]),
    accessConditions:
      'Emergency admission without Aadhaar or prior court order. Exact confidential shelter coordinates must never be disclosed publicly.',
    distinctFromDvCourtRemedy:
      'Temporary OSC shelter provides immediate refuge; long-term right-to-reside or shared-household Residence Orders are decided by a Judicial Magistrate under PWDVA.',
  }),
  Object.freeze({
    id: OSC_SERVICE_CATEGORY_IDS.VIDEO_CONFERENCING_LINKAGE,
    title: 'Video Conferencing & Safe Statement Facility',
    shortLabel: 'Video Facility',
    summary:
      'Provides secure video-conferencing facilities (where operational at the district OSC) so women can participate in police or judicial proceedings safely without unnecessary physical confrontation.',
    whatItCovers: Object.freeze([
      'Safe audio-video room linkage with court or police stations where permitted by law.',
      'Reduces repeat travel and intimidation risks during initial proceedings.',
    ]),
    accessConditions:
      'Availability varies by district centre; confirm local VC readiness via the district OSC desk or 181.',
    distinctFromDvCourtRemedy:
      'Facilitates safe remote attendance; formal court appearance orders are issued by the concerned Magistrate.',
  }),
]);

export const REFERRAL_ELIGIBILITY_RULES = Object.freeze([
  Object.freeze({
    id: 'eligibility-all-women',
    title: 'All Women Affected by Violence or Distress',
    rule: 'Any woman experiencing physical, sexual, emotional, psychological, or economic violence—in private (home/family) or public spaces (workplace/community)—is eligible regardless of marital status, caste, religion, class, or home district.',
  }),
  Object.freeze({
    id: 'eligibility-minors',
    title: 'Girls Below 18 Years (Minor Linkage)',
    rule: 'Girls under 18 facing abuse or distress receive immediate emergency protection at OSCs alongside mandatory coordination with the Child Welfare Committee (CWC), Childline 1098, Juvenile Justice Act, 2015, and POCSO safeguards.',
  }),
  Object.freeze({
    id: 'eligibility-no-doc-barrier',
    title: 'No Prior FIR, Aadhaar, or Income Barrier for Crisis Support',
    rule: 'Emergency rescue, medical referral, counselling, and temporary OSC shelter cannot be refused because a woman lacks an FIR, Aadhaar card, ration card, marriage certificate, or local residence proof.',
  }),
  Object.freeze({
    id: 'eligibility-family-referral',
    title: 'Family & Trusted-Person Referrals',
    rule: 'Family members, neighbours, or community workers may contact 181 / 112 or the district OSC desk to request guidance or emergency rescue for a woman in danger. Ongoing OSC decisions respect the woman’s informed consent and safety.',
  }),
]);

export const OFFICIAL_DISTRICT_OSC_SEED = Object.freeze([
  Object.freeze({
    centreId: 'OSC-DL-SOUTH-001',
    centreName: 'Sakhi One Stop Centre — South Delhi District',
    jurisdiction: Object.freeze({
      stateCode: 'DL',
      stateName: 'Delhi (NCT)',
      districtName: 'South Delhi',
    }),
    managingAuthority: Object.freeze({
      authorityName: 'Department of Women and Child Development, Govt. of NCT of Delhi (District Officer South)',
      administeringDepartment: 'Women & Child Development Dept., GNCTD (Mission Shakti)',
      nodalOfficerDesignation: 'Centre Administrator / District WCD Nodal Officer',
    }),
    contactDetails: Object.freeze({
      helplineNumbers: Object.freeze(['181', '112', '1091']),
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://wcd.delhi.gov.in',
      publicLocationNotice:
        'District Hospital / District WCD Campus linkage in South Delhi; exact shelter room/wing access routed via 181 Women Helpline or District WCD desk for survivor safety.',
      exactShelterAddressSuppressed: true,
    }),
    operatingDetails: Object.freeze({
      operatingHours: '24x7 Emergency Desk & Temporary Shelter; Legal/Counselling Office Hours 10:00–17:00 (Emergency on-call 24x7)',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: Object.freeze([
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
        OSC_SERVICE_CATEGORY_IDS.VIDEO_CONFERENCING_LINKAGE,
      ]),
      accessibilityAndLanguageNote: 'Hindi, English, and interpreter coordination via 181.',
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://wcd.delhi.gov.in',
      sourceDocumentTitle: 'GNCTD WCD District-Wise Sakhi One Stop Centres Directory',
      publicationDate: null,
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-10',
    }),
  }),
  Object.freeze({
    centreId: 'OSC-MH-MUMBAI-SUB-002',
    centreName: 'Sakhi One Stop Centre — Mumbai Suburban District',
    jurisdiction: Object.freeze({
      stateCode: 'MH',
      stateName: 'Maharashtra',
      districtName: 'Mumbai Suburban',
    }),
    managingAuthority: Object.freeze({
      authorityName: 'District Women and Child Development Officer, Mumbai Suburban',
      administeringDepartment: 'Women & Child Development Dept., Govt. of Maharashtra',
      nodalOfficerDesignation: 'District WCD Officer / OSC Centre Administrator',
    }),
    contactDetails: Object.freeze({
      helplineNumbers: Object.freeze(['181', '112']),
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://womenchild.maharashtra.gov.in',
      publicLocationNotice:
        'Public hospital campus linkage in Mumbai Suburban; route crisis intake via 181 / 112 or District WCD Office.',
      exactShelterAddressSuppressed: true,
    }),
    operatingDetails: Object.freeze({
      operatingHours: '24x7 Crisis Intake & Temporary Shelter; Specialist Legal/Medical Coordination Daily',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: Object.freeze([
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
      ]),
      accessibilityAndLanguageNote: 'Marathi, Hindi, and English support.',
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://womenchild.maharashtra.gov.in',
      sourceDocumentTitle: 'Maharashtra WCD Sakhi One Stop Centre District Contact List',
      publicationDate: '2026-11-18',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-08',
    }),
  }),
  Object.freeze({
    centreId: 'OSC-MH-NAGPUR-003',
    centreName: 'Sakhi One Stop Centre — Nagpur District',
    jurisdiction: Object.freeze({
      stateCode: 'MH',
      stateName: 'Maharashtra',
      districtName: 'Nagpur',
    }),
    managingAuthority: Object.freeze({
      authorityName: 'District Women and Child Development Office, Nagpur',
      administeringDepartment: 'Women & Child Development Dept., Govt. of Maharashtra',
      nodalOfficerDesignation: 'District Programme Officer (WCD) / OSC Administrator',
    }),
    contactDetails: Object.freeze({
      helplineNumbers: Object.freeze(['181', '112']),
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://nagpur.gov.in',
      publicLocationNotice:
        'Government Medical College / District WCD coordinated Sakhi OSC; exact shelter wing suppressed for resident safety.',
      exactShelterAddressSuppressed: true,
    }),
    operatingDetails: Object.freeze({
      operatingHours: '24x7 Helpline & Emergency Shelter; Administrative Legal Desk Mon–Sat 10:00–17:30',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: Object.freeze([
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
      ]),
      accessibilityAndLanguageNote: 'Marathi and Hindi support; DLSA Nagpur legal clinic referral.',
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://nagpur.gov.in',
      sourceDocumentTitle: 'District Administration Nagpur — Sakhi One Stop Centre Information',
      publicationDate: null,
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-11-28',
    }),
  }),
  Object.freeze({
    centreId: 'OSC-UP-LUCKNOW-004',
    centreName: 'Sakhi One Stop Centre — Lucknow District',
    jurisdiction: Object.freeze({
      stateCode: 'UP',
      stateName: 'Uttar Pradesh',
      districtName: 'Lucknow',
    }),
    managingAuthority: Object.freeze({
      authorityName: 'District Probation Officer / Directorate of Women Welfare, Lucknow',
      administeringDepartment: 'Department of Women & Child Development, Govt. of Uttar Pradesh',
      nodalOfficerDesignation: 'District Probation Officer & OSC Centre Manager',
    }),
    contactDetails: Object.freeze({
      helplineNumbers: Object.freeze(['181', '1090', '112']),
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://mahilakalyan.up.nic.in',
      publicLocationNotice:
        'Lok Bandhu / District Hospital linked Sakhi Centre; coordinate intake via 181, Women Power Line 1090, or District Probation Office.',
      exactShelterAddressSuppressed: true,
    }),
    operatingDetails: Object.freeze({
      operatingHours: '24x7 Crisis Response & Temporary Stay; Office Counselling & Legal Desk 10:00–17:00',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: Object.freeze([
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
        OSC_SERVICE_CATEGORY_IDS.VIDEO_CONFERENCING_LINKAGE,
      ]),
      accessibilityAndLanguageNote: 'Hindi support; linked with UP Women Power Line 1090 and DLSA Lucknow.',
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://mahilakalyan.up.nic.in',
      sourceDocumentTitle: 'UP Mahila Kalyan — District One Stop Centre (OSC) Directory',
      publicationDate: null,
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-01',
    }),
  }),
  Object.freeze({
    centreId: 'OSC-KA-BENGALURU-005',
    centreName: 'Sakhi One Stop Centre — Bengaluru Urban District',
    jurisdiction: Object.freeze({
      stateCode: 'KA',
      stateName: 'Karnataka',
      districtName: 'Bengaluru Urban',
    }),
    managingAuthority: Object.freeze({
      authorityName: 'Deputy Director, Dept. of Women & Child Development, Bengaluru Urban',
      administeringDepartment: 'Department of Women & Child Development, Govt. of Karnataka',
      nodalOfficerDesignation: 'Deputy Director (WCD) / OSC Nodal Administrator',
    }),
    contactDetails: Object.freeze({
      helplineNumbers: Object.freeze(['181', '112']),
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://dwcd.karnataka.gov.in',
      publicLocationNotice:
        'District Hospital campus-linked Sakhi OSC in Bengaluru Urban; exact residential wing coordinates suppressed for survivor safety.',
      exactShelterAddressSuppressed: true,
    }),
    operatingDetails: Object.freeze({
      operatingHours: '24x7 Emergency Assistance & Short-Stay Shelter',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: Object.freeze([
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
      ]),
      accessibilityAndLanguageNote: 'Kannada, English, Hindi, and Tamil support via 181.',
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://dwcd.karnataka.gov.in',
      sourceDocumentTitle: 'Karnataka DWCD — Sakhi One Stop Centres Official List',
      publicationDate: '2026-10-30',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-06',
    }),
  }),
  Object.freeze({
    centreId: 'OSC-TN-CHENNAI-006',
    centreName: 'Sakhi One Stop Centre — Chennai District',
    jurisdiction: Object.freeze({
      stateCode: 'TN',
      stateName: 'Tamil Nadu',
      districtName: 'Chennai',
    }),
    managingAuthority: Object.freeze({
      authorityName: 'District Social Welfare Office, Chennai District Collectorate',
      administeringDepartment: 'Social Welfare & Women Empowerment Dept., Govt. of Tamil Nadu',
      nodalOfficerDesignation: 'District Social Welfare Officer (DSWO)',
    }),
    contactDetails: Object.freeze({
      helplineNumbers: Object.freeze(['181', '112', '1091']),
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://www.tnsocialwelfare.tn.gov.in',
      publicLocationNotice:
        'Government Hospital & District Social Welfare coordinated OSC in Chennai; route via 181 or District Social Welfare Desk.',
      exactShelterAddressSuppressed: true,
    }),
    operatingDetails: Object.freeze({
      operatingHours: '24x7 Crisis Response & Temporary Shelter; Legal Aid Desk Mon–Fri 10:00–17:30',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: Object.freeze([
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
        OSC_SERVICE_CATEGORY_IDS.VIDEO_CONFERENCING_LINKAGE,
      ]),
      accessibilityAndLanguageNote: 'Tamil and English support; barrier-free hospital referral linkage.',
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://www.tnsocialwelfare.tn.gov.in',
      sourceDocumentTitle: 'Tamil Nadu Social Welfare — Sakhi One Stop Centre District Directory',
      publicationDate: '2026-11-20',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-14',
    }),
  }),
  Object.freeze({
    centreId: 'OSC-KL-TVM-007',
    centreName: 'Sakhi One Stop Centre — Thiruvananthapuram District',
    jurisdiction: Object.freeze({
      stateCode: 'KL',
      stateName: 'Kerala',
      districtName: 'Thiruvananthapuram',
    }),
    managingAuthority: Object.freeze({
      authorityName: 'District Women and Child Development Office, Thiruvananthapuram',
      administeringDepartment: 'Department of Women and Child Development, Govt. of Kerala',
      nodalOfficerDesignation: 'District WCD Officer / Centre Administrator',
    }),
    contactDetails: Object.freeze({
      helplineNumbers: Object.freeze(['181', '112']),
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://wcd.kerala.gov.in',
      publicLocationNotice:
        'General/District Hospital linkage in Thiruvananthapuram; residential shelter coordinates kept confidential.',
      exactShelterAddressSuppressed: true,
    }),
    operatingDetails: Object.freeze({
      operatingHours: '24x7 Crisis Support & Short-Stay Shelter',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: Object.freeze([
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
      ]),
      accessibilityAndLanguageNote: 'Malayalam and English support; linked with DLSA Thiruvananthapuram.',
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://wcd.kerala.gov.in',
      sourceDocumentTitle: 'Kerala WCD — Sakhi One Stop Centre District Contacts',
      publicationDate: '2026-10-12',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-09',
    }),
  }),
  Object.freeze({
    centreId: 'OSC-RJ-JAIPUR-008',
    centreName: 'Sakhi One Stop Centre — Jaipur District',
    jurisdiction: Object.freeze({
      stateCode: 'RJ',
      stateName: 'Rajasthan',
      districtName: 'Jaipur',
    }),
    managingAuthority: Object.freeze({
      authorityName: 'Deputy Director, Women Empowerment Department, Jaipur',
      administeringDepartment: 'Department of Women Empowerment, Govt. of Rajasthan',
      nodalOfficerDesignation: 'District Nodal Officer (Women Empowerment)',
    }),
    contactDetails: Object.freeze({
      helplineNumbers: Object.freeze(['181', '112', '1090']),
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://wcd.rajasthan.gov.in',
      publicLocationNotice:
        'Jaipuria / District Hospital linked Sakhi Centre; coordinate intake via 181 or District Women Empowerment Desk.',
      exactShelterAddressSuppressed: true,
    }),
    operatingDetails: Object.freeze({
      operatingHours: '24x7 Crisis Intake & 5-Day Temporary Shelter',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: Object.freeze([
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
      ]),
      accessibilityAndLanguageNote: 'Hindi and English support.',
    }),
    sourceVerification: Object.freeze({
      officialSourceUrl: 'https://wcd.rajasthan.gov.in',
      sourceDocumentTitle: 'Rajasthan WCD — Sakhi One Stop Centre Contact Directory',
      publicationDate: null,
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-11-30',
    }),
  }),
]);

// --- Privacy, No-Narrative & No-Survivor-Identity Guards ---

const PROHIBITED_EXACT_KEYS = Object.freeze([
  'story',
  'narrative',
  'incident',
  'statement',
  'pan',
  'gps',
  'photo',
  'image',
  'phone',
  'mobile',
  'email',
]);

const PROHIBITED_NARRATIVE_KEY_FRAGMENTS = Object.freeze([
  'narrative',
  'casestory',
  'lifestory',
  'personalstory',
  'incident',
  'abusedetail',
  'abusetype',
  'traumadetail',
  'statement',
  'deposition',
  'complainttext',
  'grievancedetail',
  'perpetrator',
  'accused',
  'assailant',
  'witness',
  'injurydetail',
  'medicalhistory',
  'firtext',
  'casefile',
  'casenote',
  'casedescription',
  'diary',
  'testimony',
]);

const PROHIBITED_IDENTITY_KEY_FRAGMENTS = Object.freeze([
  'survivor',
  'victim',
  'complainant',
  'resident',
  'applicant',
  'beneficiary',
  'patient',
  'claimant',
  'childname',
  'spousename',
  'husbandname',
  'familymembername',
  'aadhaar',
  'aadhar',
  'pancard',
  'pannumber',
  'panid',
  'passport',
  'voterid',
  'firnumber',
  'casenumber',
  'personalphone',
  'personalmobile',
  'mobilenumber',
  'homeaddress',
  'streetaddress',
  'exactaddress',
  'gpscoord',
  'latitude',
  'longitude',
]);

const AADHAAR_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_REGEX = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/;
const PERSONAL_MOBILE_REGEX = /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/;
const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const GPS_COORDS_REGEX = /-?\d{1,3}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}/;
const NARRATIVE_PHRASE_REGEX =
  /\b(my husband beat|he hit me|assaulted me on|threatened to kill|forced me to|locked me in|abused me since|dowry demand by|molested by)\b/i;

function normalizeKey(rawKey) {
  return String(rawKey || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function hasNonEmptyValue(val) {
  if (val === null || val === undefined || val === false) return false;
  if (typeof val === 'string') return val.trim().length > 0;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'object') return Object.keys(val).length > 0;
  return true;
}

function isOfficialGovEmail(email) {
  const atIdx = email.lastIndexOf('@');
  if (atIdx < 0) return false;
  const domain = email.slice(atIdx + 1).toLowerCase();
  return (
    domain === 'gov.in' ||
    domain === 'nic.in' ||
    domain.endsWith('.gov.in') ||
    domain.endsWith('.nic.in')
  );
}

function classifyDisallowedKey(rawKey) {
  const norm = normalizeKey(rawKey);
  if (!norm) return null;

  if (PROHIBITED_EXACT_KEYS.includes(norm)) {
    const isNarrative = ['story', 'narrative', 'incident', 'statement'].includes(norm);
    return {
      category: isNarrative ? 'PROHIBITED_CASE_NARRATIVE' : 'PROHIBITED_SURVIVOR_IDENTITY_OR_PII',
      reason: `Field "${rawKey}" is strictly prohibited to prevent collecting case narratives or survivor PII.`,
    };
  }

  for (const frag of PROHIBITED_NARRATIVE_KEY_FRAGMENTS) {
    if (norm.includes(frag)) {
      return {
        category: 'PROHIBITED_CASE_NARRATIVE',
        reason: `Field "${rawKey}" attempts to collect or expose a case narrative or incident account, which is strictly prohibited.`,
      };
    }
  }

  for (const frag of PROHIBITED_IDENTITY_KEY_FRAGMENTS) {
    if (norm.includes(frag)) {
      return {
        category: 'PROHIBITED_SURVIVOR_IDENTITY_OR_PII',
        reason: `Field "${rawKey}" attempts to collect or publish survivor identity, confidential location, or personal PII.`,
      };
    }
  }

  return null;
}

/**
 * Inspects any payload for prohibited case narratives, survivor identities,
 * personal PII (Aadhaar/PAN/mobile/personal email), or unsafe GPS coordinates.
 */
export function inspectForNarrativeAndIdentityViolations(payload, pathPrefix = 'payload') {
  const violations = [];
  const visited = new WeakSet();

  function walk(node, path) {
    if (node === null || node === undefined) return;

    if (typeof node === 'string') {
      if (NARRATIVE_PHRASE_REGEX.test(node)) {
        violations.push({
          path,
          category: 'PROHIBITED_CASE_NARRATIVE_TEXT',
          reason:
            'Contains personal incident/abuse narrative text. Do not enter case narratives; select non-identifying service categories or call 181/112 directly.',
        });
      }
      if (AADHAAR_REGEX.test(node)) {
        violations.push({
          path,
          category: 'TEXTUAL_PII_AADHAAR',
          reason: 'Contains 12-digit Aadhaar-like number.',
        });
      }
      if (PAN_REGEX.test(node)) {
        violations.push({
          path,
          category: 'TEXTUAL_PII_PAN',
          reason: 'Contains PAN-like identifier.',
        });
      }
      if (PERSONAL_MOBILE_REGEX.test(node)) {
        violations.push({
          path,
          category: 'TEXTUAL_PII_PERSONAL_MOBILE',
          reason: 'Contains 10-digit personal mobile number.',
        });
      }
      if (EMAIL_REGEX.test(node)) {
        const match = node.match(EMAIL_REGEX)?.[0] || '';
        if (!isOfficialGovEmail(match)) {
          violations.push({
            path,
            category: 'TEXTUAL_PII_NON_GOV_EMAIL',
            reason: 'Contains personal or non-government email address.',
          });
        }
      }
      if (GPS_COORDS_REGEX.test(node)) {
        violations.push({
          path,
          category: 'UNSAFE_GPS_COORDINATES',
          reason: 'Contains GPS coordinates, which must not be stored or published.',
        });
      }
      return;
    }

    if (typeof node !== 'object') return;
    if (visited.has(node)) return;
    visited.add(node);

    if (Array.isArray(node)) {
      node.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }

    for (const [key, val] of Object.entries(node)) {
      const issue = classifyDisallowedKey(key);
      if (issue && hasNonEmptyValue(val)) {
        violations.push({
          path: `${path}.${key}`,
          category: issue.category,
          reason: issue.reason,
        });
      }
      walk(val, `${path}.${key}`);
    }
  }

  walk(payload, pathPrefix);

  return {
    isCompliant: violations.length === 0,
    violations,
  };
}

/**
 * Throws an Error when any case narrative, survivor identity, or PII is detected.
 */
export function assertNoCaseNarrativeOrIdentity(payload, contextLabel = 'input') {
  const report = inspectForNarrativeAndIdentityViolations(payload, contextLabel);
  if (!report.isCompliant) {
    const summary = report.violations.map((v) => `${v.path} (${v.category})`).join('; ');
    throw new Error(`Narrative/identity privacy violation in ${contextLabel}: ${summary}`);
  }
}

/**
 * Strips HTML/control characters and redacts accidental PII or narrative snippets
 * from non-identifying operational notes before local-only formatting.
 */
export function redactNarrativeAndIdentityText(rawText) {
  const cleaned = sanitizePlainText(rawText, { max: MAX_PUBLIC_TEXT_LENGTH, multiline: true });
  return cleaned
    .replace(new RegExp(NARRATIVE_PHRASE_REGEX.source, 'gi'), '[REDACTED_NARRATIVE]')
    .replace(new RegExp(AADHAAR_REGEX.source, 'g'), '[REDACTED_ID]')
    .replace(new RegExp(PAN_REGEX.source, 'g'), '[REDACTED_PAN]')
    .replace(new RegExp(PERSONAL_MOBILE_REGEX.source, 'g'), '[REDACTED_MOBILE]')
    .replace(new RegExp(GPS_COORDS_REGEX.source, 'g'), '[REDACTED_COORDINATES]')
    .replace(new RegExp(EMAIL_REGEX.source, 'gi'), (email) =>
      isOfficialGovEmail(email) ? email : '[REDACTED_EMAIL]',
    );
}

// --- Official Source URL & Date Freshness Verification ---

/**
 * Validates that a URL is strictly HTTPS and hosted on `.gov.in` or `.nic.in`.
 */
export function isValidOfficialGovUrl(rawUrl) {
  const safe = safeHttpUrl(rawUrl);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host.endsWith('.gov.in') || host.endsWith('.nic.in');
  } catch {
    return false;
  }
}

/**
 * Validates strict YYYY-MM-DD calendar date.
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return false;
  const parsed = new Date(`${dateStr.trim()}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === dateStr.trim();
}

/**
 * Evaluates source verification freshness relative to a reference date.
 */
export function evaluateSourceVerificationFreshness(
  sourceVerificationDate,
  referenceDate = new Date(),
  isPublished = true,
) {
  if (!isPublished || !sourceVerificationDate) {
    return {
      status: FRESHNESS_STATUSES.NOT_PUBLISHED,
      ageDays: null,
      summary: 'Source verification date is not published in the official disclosure.',
    };
  }
  if (!isValidIsoDate(sourceVerificationDate)) {
    return {
      status: FRESHNESS_STATUSES.INVALID,
      ageDays: null,
      summary: 'Source verification date is invalid.',
    };
  }

  const verifiedMs = new Date(`${sourceVerificationDate}T00:00:00Z`).getTime();
  const refDateObj =
    referenceDate instanceof Date ? referenceDate : new Date(referenceDate || Date.now());
  const refUtcMidnight = Date.UTC(
    refDateObj.getUTCFullYear(),
    refDateObj.getUTCMonth(),
    refDateObj.getUTCDate(),
  );
  const ageDays = Math.floor((refUtcMidnight - verifiedMs) / (24 * 60 * 60 * 1000));

  if (ageDays < 0) {
    return {
      status: FRESHNESS_STATUSES.INVALID,
      ageDays,
      summary: 'Source verification date is in the future relative to the reference date.',
    };
  }
  if (ageDays <= MAX_SOURCE_AGE_DAYS) {
    return {
      status: FRESHNESS_STATUSES.FRESH,
      ageDays,
      summary: `Verified ${ageDays} day(s) ago (within ${MAX_SOURCE_AGE_DAYS}-day fresh window).`,
    };
  }
  if (ageDays <= AGING_SOURCE_AGE_DAYS) {
    return {
      status: FRESHNESS_STATUSES.AGING,
      ageDays,
      summary: `Verified ${ageDays} day(s) ago; re-confirm operating desk via 181 or state portal.`,
    };
  }
  return {
    status: FRESHNESS_STATUSES.STALE,
    ageDays,
    summary: `Verified ${ageDays} day(s) ago (stale); confirm current contact details via 181 or official state portal.`,
  };
}

// --- Service Categories, Emergency Contacts, Eligibility & Scope Boundary ---

/**
 * Returns the 6 core OSC service categories with clear explanations and
 * domestic-violence court-remedy boundary notes.
 */
export function getOscServiceCategories() {
  return OSC_SERVICE_CATEGORIES;
}

/**
 * Looks up a single OSC service category by ID.
 */
export function getOscServiceCategoryById(categoryId) {
  return OSC_SERVICE_CATEGORIES.find((item) => item.id === categoryId) || null;
}

/**
 * Returns immediate-safety and national emergency contact options, optionally
 * prioritizing minor support, legal aid, or cybercrime helplines.
 */
export function getEmergencyContactOptions(options = {}) {
  const {
    includeMinorSupport = true,
    includeLegalAid = true,
    includeCyberSupport = true,
  } = options;

  return EMERGENCY_CONTACT_OPTIONS.filter((contact) => {
    if (!includeMinorSupport && contact.category === 'minor_support') return false;
    if (!includeLegalAid && contact.category === 'legal_aid') return false;
    if (!includeCyberSupport && contact.category === 'cyber_safety') return false;
    return true;
  });
}

const DV_COURT_REMEDY_KEYWORDS = Object.freeze([
  'protection order',
  'residence order',
  'monetary relief',
  'maintenance order',
  'custody order',
  'section 12',
  'sec 12',
  'pwdva',
  'domestic incident report',
  'dir filing',
  'magistrate',
  'ex-parte',
  'ex parte',
  'court petition',
  'court remedy',
  'shared household',
  'alimony',
  'divorce petition',
  'litigation',
]);

const OSC_CRISIS_KEYWORDS = Object.freeze([
  'one stop centre',
  'sakhi',
  'osc',
  '181',
  '112',
  'emergency rescue',
  'temporary shelter',
  '5 days',
  'counselling',
  'medical aid',
  'medico-legal',
  'zero fir',
  'district contact',
  'police facilitation',
]);

/**
 * Distinguishes Sakhi One Stop Centre (OSC) crisis services & district contact
 * navigation from domestic-violence court remedy guidance.
 * Rejects any narrative or identity PII embedded in the topic string.
 */
export function classifyOscVsCourtRemedyScope(topicInput) {
  if (typeof topicInput !== 'string' || !topicInput.trim()) {
    throw new Error('Topic query must be a non-empty non-identifying topic label.');
  }
  assertNoCaseNarrativeOrIdentity({ topic: topicInput }, 'scope classification topic');

  const normalized = sanitizePlainText(topicInput, { max: 200, multiline: false }).toLowerCase();
  const matchedCourtTerms = DV_COURT_REMEDY_KEYWORDS.filter((kw) => normalized.includes(kw));
  const matchedOscTerms = OSC_CRISIS_KEYWORDS.filter((kw) => normalized.includes(kw));

  if (matchedCourtTerms.length > 0 && matchedOscTerms.length > 0) {
    return {
      classification: SCOPE_CLASSIFICATIONS.MIXED_OSC_CRISIS_AND_COURT_REFERRAL,
      withinOscNavigatorScope: true,
      requiresCourtRemedyHandoff: true,
      matchedOscTerms,
      matchedCourtTerms,
      guidance:
        'Use this One Stop Centre Navigator for immediate crisis support (181/112 rescue, medical aid, counselling, 5-day temporary shelter, and district OSC contacts), and seek separate District Legal Services Authority (DLSA 15100) / District Protection Officer / domestic-violence court remedy guidance for Magistrate petitions and court orders.',
      courtRemedyReferralChannels: Object.freeze([
        'District Legal Services Authority (DLSA) / NALSA Free Legal Aid Helpline: 15100 (https://nalsa.gov.in)',
        'District Protection Officer (notified under PWDVA, 2005)',
        'Dedicated Domestic-Violence Court Remedy Guidance module',
      ]),
      boundaryNotice: SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE,
      privacyNotice: PRIVACY_AND_NO_NARRATIVE_NOTICE,
    };
  }

  if (matchedCourtTerms.length > 0) {
    return {
      classification: SCOPE_CLASSIFICATIONS.OUTSIDE_SCOPE_DV_COURT_REMEDY,
      withinOscNavigatorScope: false,
      requiresCourtRemedyHandoff: true,
      matchedOscTerms: [],
      matchedCourtTerms,
      guidance:
        'Magistrate petitions, Protection Orders, Residence Orders, Monetary Relief/Maintenance, Custody Orders, and court litigation under PWDVA fall under Domestic-Violence Court Remedy Guidance rather than the One Stop Centre Service Navigator. If immediate safety or temporary shelter is needed right now, call 181 or 112.',
      courtRemedyReferralChannels: Object.freeze([
        'District Legal Services Authority (DLSA) / NALSA Free Legal Aid Helpline: 15100 (https://nalsa.gov.in)',
        'District Protection Officer (notified under PWDVA, 2005)',
        'Dedicated Domestic-Violence Court Remedy Guidance module',
      ]),
      boundaryNotice: SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE,
      privacyNotice: PRIVACY_AND_NO_NARRATIVE_NOTICE,
    };
  }

  return {
    classification: SCOPE_CLASSIFICATIONS.WITHIN_OSC_NAVIGATOR_SCOPE,
    withinOscNavigatorScope: true,
    requiresCourtRemedyHandoff: false,
    matchedOscTerms,
    matchedCourtTerms: [],
    guidance:
      'Covered by the Sakhi One Stop Centre (OSC) Navigator: integrated crisis rescue, police facilitation, medical assistance, psycho-social counselling, DLSA legal-aid linkage, and temporary shelter support.',
    courtRemedyReferralChannels: Object.freeze([]),
    boundaryNotice: SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE,
    privacyNotice: PRIVACY_AND_NO_NARRATIVE_NOTICE,
  };
}

/**
 * Evaluates non-identifying referral eligibility and builds an actionable OSC
 * service checklist without collecting any case narrative or survivor identity.
 *
 * Accepts ONLY non-identifying flags and enums:
 *   callerRole, isMinorUnder18, isImmediateDanger, neededCategories[],
 *   needsCourtOrderOrLitigation, stateCode, districtName.
 */
export function evaluateOscReferralEligibility(selection = {}, directoryState = null, options = {}) {
  if (!selection || typeof selection !== 'object' || Array.isArray(selection)) {
    throw new Error('Referral eligibility selection must be a non-identifying object.');
  }

  assertNoCaseNarrativeOrIdentity(selection, 'referral eligibility selection');

  const allowedRoles = Object.values(REFERRAL_CALLER_ROLES);
  const callerRole = selection.callerRole || REFERRAL_CALLER_ROLES.SELF_WOMAN_IN_DISTRESS;
  if (!allowedRoles.includes(callerRole)) {
    throw new Error(`Unsupported callerRole "${callerRole}".`);
  }

  const isMinorUnder18 =
    Boolean(selection.isMinorUnder18) || callerRole === REFERRAL_CALLER_ROLES.MINOR_OR_GUARDIAN_UNDER_18;
  const isImmediateDanger = Boolean(selection.isImmediateDanger);
  const needsCourtOrderOrLitigation = Boolean(selection.needsCourtOrderOrLitigation);

  const requestedCategories = Array.isArray(selection.neededCategories)
    ? selection.neededCategories
    : [];
  const validCategoryIds = new Set(Object.values(OSC_SERVICE_CATEGORY_IDS));
  for (const catId of requestedCategories) {
    if (!validCategoryIds.has(catId)) {
      throw new Error(`Unknown OSC service category "${catId}".`);
    }
  }

  const selectedIds =
    requestedCategories.length > 0
      ? requestedCategories
      : [
          OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
          OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
          OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        ];

  const recommendedServices = selectedIds
    .map((id) => getOscServiceCategoryById(id))
    .filter(Boolean);

  let callerGuidance =
    'You can contact 181 (Women Helpline) or walk in / be referred to the District Sakhi One Stop Centre directly—free of cost, without needing an FIR or Aadhaar card first.';
  if (callerRole === REFERRAL_CALLER_ROLES.FAMILY_OR_TRUSTED_FRIEND) {
    callerGuidance =
      'As a family member or trusted contact, you can call 181 / 112 for crisis guidance or help connect the woman to the District Sakhi OSC. Centre staff will speak privately with her and proceed based on her consent and safety.';
  } else if (callerRole === REFERRAL_CALLER_ROLES.FRONTLINE_OR_COMMUNITY_WORKER) {
    callerGuidance =
      'Frontline/community workers may coordinate safe transport or call 181 / District WCD Nodal Officer for intake. Do not record or share identifying survivor details on unencrypted or public channels.';
  } else if (isMinorUnder18) {
    callerGuidance =
      'Because a girl under 18 is involved, the Sakhi OSC coordinates immediately with Childline 1098 and the Child Welfare Committee (CWC) under the Juvenile Justice Act, 2015 and POCSO safeguards.';
  }

  const districtMatches =
    directoryState && (selection.stateCode || selection.districtName)
      ? queryDistrictOscContacts(
          directoryState,
          {
            stateCode: selection.stateCode,
            districtName: selection.districtName,
          },
          options,
        ).records
      : [];

  return {
    oscEligible: true,
    eligibilityBasis: isMinorUnder18
      ? 'Eligible for OSC crisis care with mandatory CWC / Childline 1098 coordination (minor under 18).'
      : 'Eligible for Sakhi One Stop Centre integrated support under Mission Shakti guidelines.',
    noBarrierGuarantees: Object.freeze([
      'Free of cost for all eligible women and girls.',
      'No prior FIR, police complaint, or Magistrate order required to seek help.',
      'No Aadhaar, income certificate, or local residence proof required for emergency intake.',
    ]),
    immediateDangerProtocol: isImmediateDanger
      ? 'IMMEDIATE DANGER SELECTED: Call 112 (Emergency Police/Ambulance) or 181 (24x7 Women Helpline) immediately before filling any forms.'
      : 'Keep 112 and 181 accessible in case the situation escalates.',
    callerRole,
    isMinorUnder18,
    callerGuidance,
    recommendedServices,
    courtRemedyBoundary: needsCourtOrderOrLitigation
      ? {
          separateWorkflowRequired: true,
          message:
            'Court orders (Protection, Residence, Maintenance, or Custody Orders under PWDVA Sec. 12) are outside OSC operational navigation. Connect with DLSA (15100) / District Protection Officer or dedicated Domestic-Violence Court Remedy Guidance.',
          legalAidHelpline: '15100',
          nalsaPortal: 'https://nalsa.gov.in',
        }
      : {
          separateWorkflowRequired: false,
          message: SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE,
        },
    matchedDistrictContacts: districtMatches,
    emergencyContacts: getEmergencyContactOptions({ includeMinorSupport: true }),
    immediateSafetyNotice: IMMEDIATE_SAFETY_AND_DEVICE_NOTICE,
    privacyNotice: PRIVACY_AND_NO_NARRATIVE_NOTICE,
    nonIdentifyingInputsOnly: true,
  };
}

// --- District Contact Record Validation, Sanitization & Querying ---

/**
 * Validates that a District OSC contact record comes strictly from an HTTPS
 * `.gov.in` / `.nic.in` source, contains an explicit source verification date
 * status, and does NOT include case narratives, survivor identities, or PII.
 */
export function validateOfficialDistrictOscRecord(record, referenceDate = new Date()) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { isValid: false, errors: ['Record must be a non-null object.'] };
  }

  const privacyScan = inspectForNarrativeAndIdentityViolations(record, 'districtOscRecord');
  if (!privacyScan.isCompliant) {
    for (const v of privacyScan.violations) {
      errors.push(`${v.path}: ${v.reason}`);
    }
  }

  if (!record.centreId || typeof record.centreId !== 'string') {
    errors.push('centreId is required.');
  }
  if (!record.centreName || typeof record.centreName !== 'string') {
    errors.push('centreName is required.');
  }
  if (!record.jurisdiction?.stateCode || !record.jurisdiction?.stateName || !record.jurisdiction?.districtName) {
    errors.push('jurisdiction.stateCode, stateName, and districtName are required.');
  }
  if (!record.managingAuthority?.authorityName || !record.managingAuthority?.administeringDepartment) {
    errors.push('managingAuthority.authorityName and administeringDepartment are required.');
  }

  const portalUrl = record.contactDetails?.officialPortalUrl;
  if (!isValidOfficialGovUrl(portalUrl)) {
    errors.push('contactDetails.officialPortalUrl must be a valid HTTPS .gov.in or .nic.in URL.');
  }

  const helplines = record.contactDetails?.helplineNumbers;
  if (!Array.isArray(helplines) || helplines.length === 0) {
    errors.push('contactDetails.helplineNumbers must list at least one verified official helpline (e.g. 181, 112).');
  }

  const services = record.operatingDetails?.servicesAvailable;
  const validServiceIds = new Set(Object.values(OSC_SERVICE_CATEGORY_IDS));
  if (!Array.isArray(services) || services.length === 0) {
    errors.push('operatingDetails.servicesAvailable must list at least one OSC service category.');
  } else {
    for (const svc of services) {
      if (!validServiceIds.has(svc)) {
        errors.push(`Unknown service category "${svc}" in operatingDetails.servicesAvailable.`);
      }
    }
  }

  if (!record.operatingDetails?.operatingHours || typeof record.operatingDetails.operatingHours !== 'string') {
    errors.push('operatingDetails.operatingHours is required (or mark explicitly as unpublished).');
  }

  const sv = record.sourceVerification;
  if (!sv || !isValidOfficialGovUrl(sv.officialSourceUrl)) {
    errors.push('sourceVerification.officialSourceUrl must be a valid HTTPS .gov.in or .nic.in URL.');
  }
  if (!sv?.sourceDocumentTitle || typeof sv.sourceDocumentTitle !== 'string') {
    errors.push('sourceVerification.sourceDocumentTitle is required.');
  }
  if (sv?.publicationDate !== null && sv?.publicationDate !== undefined && !isValidIsoDate(sv.publicationDate)) {
    errors.push('sourceVerification.publicationDate must be null or a valid YYYY-MM-DD date.');
  }

  if (sv?.isSourceVerificationDatePublished) {
    if (!isValidIsoDate(sv.sourceVerificationDate)) {
      errors.push('sourceVerification.sourceVerificationDate must be YYYY-MM-DD when published.');
    } else {
      const freshness = evaluateSourceVerificationFreshness(
        sv.sourceVerificationDate,
        referenceDate,
        true,
      );
      if (freshness.status === FRESHNESS_STATUSES.INVALID) {
        errors.push(freshness.summary);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Normalizes and sanitizes a validated District OSC record for public display.
 */
export function sanitizeDistrictOscRecord(record, referenceDate = new Date()) {
  const validation = validateOfficialDistrictOscRecord(record, referenceDate);
  if (!validation.isValid) {
    throw new Error(`Invalid District OSC record: ${validation.errors.join(' | ')}`);
  }

  const sv = record.sourceVerification;
  const freshness = evaluateSourceVerificationFreshness(
    sv.sourceVerificationDate,
    referenceDate,
    Boolean(sv.isSourceVerificationDatePublished),
  );

  return {
    centreId: sanitizePlainText(record.centreId, { max: 60, multiline: false }),
    centreName: sanitizePlainText(record.centreName, { max: 180, multiline: false }),
    jurisdiction: {
      stateCode: sanitizePlainText(record.jurisdiction.stateCode, { max: 10, multiline: false }).toUpperCase(),
      stateName: sanitizePlainText(record.jurisdiction.stateName, { max: 80, multiline: false }),
      districtName: sanitizePlainText(record.jurisdiction.districtName, { max: 80, multiline: false }),
    },
    managingAuthority: {
      authorityName: sanitizePlainText(record.managingAuthority.authorityName, { max: 180, multiline: false }),
      administeringDepartment: sanitizePlainText(record.managingAuthority.administeringDepartment, {
        max: 180,
        multiline: false,
      }),
      nodalOfficerDesignation: sanitizePlainText(
        record.managingAuthority.nodalOfficerDesignation || 'District WCD Nodal Officer',
        { max: 140, multiline: false },
      ),
    },
    contactDetails: {
      helplineNumbers: record.contactDetails.helplineNumbers.map((h) =>
        sanitizePlainText(String(h), { max: 30, multiline: false }),
      ),
      officialDistrictDeskPhone: record.contactDetails.officialDistrictDeskPhone
        ? sanitizePlainText(String(record.contactDetails.officialDistrictDeskPhone), { max: 40, multiline: false })
        : null,
      officialDeskPhoneStatus:
        record.contactDetails.officialDeskPhoneStatus ||
        (record.contactDetails.officialDistrictDeskPhone
          ? 'published_in_official_disclosure'
          : 'not_published_in_official_disclosure'),
      officialPortalUrl: safeHttpUrl(record.contactDetails.officialPortalUrl),
      publicLocationNotice: sanitizePlainText(
        record.contactDetails.publicLocationNotice ||
          'Route via Women Helpline 181 or District WCD Office.',
        { max: MAX_PUBLIC_TEXT_LENGTH, multiline: false },
      ),
      exactShelterAddressSuppressed: record.contactDetails.exactShelterAddressSuppressed !== false,
    },
    operatingDetails: {
      operatingHours: sanitizePlainText(record.operatingDetails.operatingHours, { max: 200, multiline: false }),
      isAvailable24x7: Boolean(record.operatingDetails.isAvailable24x7),
      temporaryShelterMaxDays:
        typeof record.operatingDetails.temporaryShelterMaxDays === 'number'
          ? record.operatingDetails.temporaryShelterMaxDays
          : OSC_MAX_TEMPORARY_SHELTER_DAYS,
      servicesAvailable: [...record.operatingDetails.servicesAvailable],
      accessibilityAndLanguageNote: sanitizePlainText(
        record.operatingDetails.accessibilityAndLanguageNote || 'Not specified in official disclosure.',
        { max: 200, multiline: false },
      ),
    },
    sourceVerification: {
      officialSourceUrl: safeHttpUrl(sv.officialSourceUrl),
      sourceDocumentTitle: sanitizePlainText(sv.sourceDocumentTitle, { max: 200, multiline: false }),
      publicationDate: sv.publicationDate || null,
      isSourceVerificationDatePublished: Boolean(sv.isSourceVerificationDatePublished),
      sourceVerificationDate: sv.isSourceVerificationDatePublished ? sv.sourceVerificationDate : null,
      freshness,
    },
  };
}

/**
 * Creates an in-memory District OSC directory state from official seeded records.
 */
export function createOscDirectoryState(seedRecords = OFFICIAL_DISTRICT_OSC_SEED, options = {}) {
  const referenceDate = options.referenceDate || new Date();
  const records = seedRecords.map((rec) => sanitizeDistrictOscRecord(rec, referenceDate));
  return {
    records,
    localCorrections: [],
    lastUpdatedIso: (referenceDate instanceof Date ? referenceDate : new Date(referenceDate)).toISOString(),
  };
}

/**
 * Registers an additional verified government District OSC record into a new state copy.
 */
export function registerOfficialDistrictOscRecord(directoryState, newRecord, options = {}) {
  const referenceDate = options.referenceDate || new Date();
  const sanitized = sanitizeDistrictOscRecord(newRecord, referenceDate);

  const duplicate = directoryState.records.some(
    (item) => item.centreId.toLowerCase() === sanitized.centreId.toLowerCase(),
  );
  if (duplicate) {
    throw new Error(`Duplicate centreId "${sanitized.centreId}" already exists in District OSC directory.`);
  }

  return {
    ...directoryState,
    records: [...directoryState.records, sanitized],
    lastUpdatedIso: (referenceDate instanceof Date ? referenceDate : new Date(referenceDate)).toISOString(),
  };
}

/**
 * Queries verified District OSC contacts and operating details with freshness,
 * privacy, and immediate-safety notices.
 */
export function queryDistrictOscContacts(directoryState, filters = {}, options = {}) {
  assertNoCaseNarrativeOrIdentity(filters, 'district query filters');

  const referenceDate = options.referenceDate || new Date();
  const { stateCode, districtName, serviceCategory, only24x7, freshnessStatus, searchText } = filters || {};

  const normalizedState = stateCode ? String(stateCode).trim().toUpperCase() : null;
  const normalizedDistrict = districtName ? String(districtName).trim().toLowerCase() : null;
  const normalizedSearch = searchText
    ? sanitizePlainText(String(searchText), { max: 80, multiline: false }).toLowerCase()
    : null;

  const enriched = (directoryState?.records || []).map((rec) => sanitizeDistrictOscRecord(rec, referenceDate));

  const filtered = enriched.filter((rec) => {
    if (normalizedState && rec.jurisdiction.stateCode !== normalizedState) return false;
    if (normalizedDistrict && !rec.jurisdiction.districtName.toLowerCase().includes(normalizedDistrict)) {
      return false;
    }
    if (serviceCategory && !rec.operatingDetails.servicesAvailable.includes(serviceCategory)) {
      return false;
    }
    if (only24x7 && !rec.operatingDetails.isAvailable24x7) return false;
    if (freshnessStatus && rec.sourceVerification.freshness.status !== freshnessStatus) return false;
    if (normalizedSearch) {
      const haystack = [
        rec.centreName,
        rec.jurisdiction.stateName,
        rec.jurisdiction.districtName,
        rec.managingAuthority.authorityName,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedSearch)) return false;
    }
    return true;
  });

  return {
    totalMatched: filtered.length,
    records: filtered,
    emergencyContacts: getEmergencyContactOptions(),
    privacyNotice: PRIVACY_AND_NO_NARRATIVE_NOTICE,
    immediateSafetyNotice: IMMEDIATE_SAFETY_AND_DEVICE_NOTICE,
    scopeBoundaryNotice: SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE,
    officialSourceNotice: OFFICIAL_SOURCE_ONLY_NOTICE,
  };
}

/**
 * Prepares a local-only correction referral when a district OSC phone, operating
 * hours, or source URL is outdated—without collecting any survivor PII or narrative.
 */
export function buildDistrictContactCorrectionReferral(directoryState, input = {}, options = {}) {
  const { observedDiscrepancyNote, ...restInput } = input || {};
  assertNoCaseNarrativeOrIdentity(restInput, 'district contact correction referral');
  if (typeof observedDiscrepancyNote === 'string' && NARRATIVE_PHRASE_REGEX.test(observedDiscrepancyNote)) {
    throw new Error(
      'Narrative/identity privacy violation in district contact correction referral: observedDiscrepancyNote must not contain a case narrative.',
    );
  }

  const validReasons = new Set(Object.values(CORRECTION_REPORT_REASONS));
  if (!validReasons.has(input.reason)) {
    throw new Error(`Invalid correction reason "${input.reason}".`);
  }

  const centre = (directoryState?.records || []).find((r) => r.centreId === input.centreId);
  if (!centre) {
    throw new Error(`Centre "${input.centreId}" not found in District OSC directory.`);
  }

  const sanitizedNote = redactNarrativeAndIdentityText(
    input.observedDiscrepancyNote || 'District contact or operating hours require official re-verification.',
  );

  const isUrgentPrivacyFlag =
    input.reason === CORRECTION_REPORT_REASONS.UNSAFE_ADDRESS_OR_IDENTITY_EXPOSURE;

  const referral = {
    centreId: centre.centreId,
    centreName: centre.centreName,
    jurisdiction: centre.jurisdiction,
    reason: input.reason,
    priority: isUrgentPrivacyFlag ? 'URGENT_PRIVACY_REVIEW' : 'STANDARD_DIRECTORY_VERIFICATION',
    observedDiscrepancyNote: sanitizedNote,
    recommendedVerificationChannels: Object.freeze([
      {
        authority: centre.managingAuthority.authorityName,
        portalUrl: centre.contactDetails.officialPortalUrl,
        action: 'Verify current district OSC desk contact, operating hours, and nodal officer listing.',
      },
      {
        authority: 'Ministry of Women & Child Development (Mission Shakti)',
        portalUrl: 'https://missionshakti.wcd.gov.in',
        action: 'Cross-check national Sakhi OSC registry.',
      },
      {
        authority: 'CPGRAMS Official Grievance Portal',
        portalUrl: 'https://pgportal.gov.in',
        action: 'Submit non-identifying public directory accuracy feedback if district listing remains outdated.',
      },
    ]),
    localOnlyPrepared: true,
    remoteUploadEnabled: false,
    preparedAtIso: (options.referenceDate instanceof Date
      ? options.referenceDate
      : new Date(options.referenceDate || Date.now())
    ).toISOString(),
    privacyNotice: PRIVACY_AND_NO_NARRATIVE_NOTICE,
  };

  return referral;
}

// --- Safe Exports (JSON, CSV, Printable HTML) ---

function escapeCsvCell(value) {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

/**
 * Exports sanitized District OSC contacts and source dates as JSON (local-only).
 */
export function exportDistrictOscContactsJson(directoryState, filters = {}, options = {}) {
  const result = queryDistrictOscContacts(directoryState, filters, options);
  return JSON.stringify(
    {
      metadata: ISSUE_3332_METADATA,
      notices: {
        privacy: result.privacyNotice,
        immediateSafety: result.immediateSafetyNotice,
        scopeBoundary: result.scopeBoundaryNotice,
        officialSource: result.officialSourceNotice,
      },
      emergencyContacts: result.emergencyContacts,
      totalMatched: result.totalMatched,
      records: result.records,
    },
    null,
    2,
  );
}

/**
 * Exports sanitized District OSC contacts and source dates as formula-safe CSV.
 */
export function exportDistrictOscContactsCsv(directoryState, filters = {}, options = {}) {
  const result = queryDistrictOscContacts(directoryState, filters, options);
  const headers = [
    'Centre ID',
    'Centre Name',
    'State Code',
    'District',
    'Managing Authority',
    'Helplines',
    'Official Desk Phone',
    'Operating Hours',
    'Official Portal URL',
    'Official Source URL',
    'Source Verification Date',
    'Freshness Status',
  ];

  const rows = result.records.map((rec) =>
    [
      rec.centreId,
      rec.centreName,
      rec.jurisdiction.stateCode,
      rec.jurisdiction.districtName,
      rec.managingAuthority.authorityName,
      rec.contactDetails.helplineNumbers.join(' / '),
      rec.contactDetails.officialDistrictDeskPhone || 'Not published in official disclosure',
      rec.operatingDetails.operatingHours,
      rec.contactDetails.officialPortalUrl,
      rec.sourceVerification.officialSourceUrl,
      rec.sourceVerification.sourceVerificationDate || 'Not published',
      rec.sourceVerification.freshness.status,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

/**
 * Builds an XSS-safe printable HTML guide with service categories, emergency
 * contacts, privacy/safety notices, and verified district OSC contacts.
 */
export function buildPrintableDistrictOscHtml(directoryState, filters = {}, options = {}) {
  const result = queryDistrictOscContacts(directoryState, filters, options);

  const emergencyItems = result.emergencyContacts
    .map(
      (c) =>
        `<li><strong>${escapeHtml(c.number)}</strong> — ${escapeHtml(c.name)} (${escapeHtml(c.availability)}): ${escapeHtml(c.scope)}</li>`,
    )
    .join('');

  const serviceItems = OSC_SERVICE_CATEGORIES.map(
    (s) =>
      `<li><strong>${escapeHtml(s.title)}:</strong> ${escapeHtml(s.summary)} <em>(${escapeHtml(s.accessConditions)})</em></li>`,
  ).join('');

  const districtCards =
    result.records.length > 0
      ? result.records
          .map(
            (rec) => `<section class="card">
  <h3>${escapeHtml(rec.centreName)} (${escapeHtml(rec.centreId)})</h3>
  <p><strong>Jurisdiction:</strong> ${escapeHtml(rec.jurisdiction.districtName)}, ${escapeHtml(rec.jurisdiction.stateName)} (${escapeHtml(rec.jurisdiction.stateCode)})<br />
  <strong>Managing Authority:</strong> ${escapeHtml(rec.managingAuthority.authorityName)}<br />
  <strong>Helplines:</strong> ${escapeHtml(rec.contactDetails.helplineNumbers.join(' / '))} | <strong>District Desk Phone:</strong> ${escapeHtml(rec.contactDetails.officialDistrictDeskPhone || 'Not published in official disclosure')}<br />
  <strong>Operating Hours:</strong> ${escapeHtml(rec.operatingDetails.operatingHours)}<br />
  <strong>Location &amp; Safety:</strong> ${escapeHtml(rec.contactDetails.publicLocationNotice)}<br />
  <strong>Official Source:</strong> ${escapeHtml(rec.sourceVerification.officialSourceUrl)} | <strong>Last Verified:</strong> ${escapeHtml(rec.sourceVerification.sourceVerificationDate || 'Not published')} (${escapeHtml(rec.sourceVerification.freshness.status)})</p>
</section>`,
          )
          .join('')
      : '<p>No verified District One Stop Centre records matched the selected filters.</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3332_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 12px; border-radius: 6px; }
  .card { border-top: 2px solid #cbd5e1; padding-top: 12px; margin-top: 16px; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3332_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(result.immediateSafetyNotice)}</div>
  <div class="notice">${escapeHtml(result.privacyNotice)}</div>
  <div class="notice">${escapeHtml(result.scopeBoundaryNotice)}</div>
  <h2>24x7 National Emergency &amp; Support Contacts</h2>
  <ul>${emergencyItems}</ul>
  <h2>Sakhi One Stop Centre Service Categories</h2>
  <ul>${serviceItems}</ul>
  <h2>Verified District One Stop Centre Contacts</h2>
  ${districtCards}
</body>
</html>`;
}
