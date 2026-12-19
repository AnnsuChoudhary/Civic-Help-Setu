/**
 * @file samarthNavigatorData.js
 * @description Structured, jurisdiction-aware data for the National Trust Samarth
 * Residential and Respite-Care Facility Navigator (#3705).
 *
 * Every factual rule carries issuingAuthority, officialSourceUrl, publication/effective
 * date (or explicit publicationBasis when omitted on the official page), jurisdiction,
 * status, and lastVerifiedDate. Unverified state/UT facility details are materialized
 * transparently as `awaiting_verification` rather than inferred.
 */

import { INDIA_STATES_AND_UTS } from './caregiverBenefitsDirectoryData.js';

export { INDIA_STATES_AND_UTS };

export const SAMARTH_STATUSES = Object.freeze({
  ACTIVE: 'active',
  EXPIRED: 'expired',
  PAUSED: 'paused',
  UNAVAILABLE: 'unavailable',
  AWAITING_VERIFICATION: 'awaiting_verification',
});

export const SAMARTH_RULE_CATEGORIES = Object.freeze([
  { id: 'eligibility', label: 'Eligibility' },
  { id: 'admission', label: 'Admission Process' },
  { id: 'services', label: 'Services & Care' },
  { id: 'fees', label: 'Fees & Contributions' },
  { id: 'safety', label: 'Safety & Premises Standards' },
  { id: 'capacity', label: 'Centre Capacity Disclosure' },
  { id: 'grievance', label: 'Grievance Route' },
]);

export const SAMARTH_SCHEME_RULES = Object.freeze([
  {
    id: 'samarth-eligibility',
    category: 'eligibility',
    title: 'Covered Disabilities & Priority Beneficiary Groups',
    status: SAMARTH_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (The National Trust Act, 1999)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://www.myscheme.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Published as an ongoing statutory scheme summary on the official National Trust and myScheme portals without a single consolidated Gazette order date printed on the overview page.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-19',
    plainLanguageSummary:
      'Samarth supports persons with Autism, Cerebral Palsy, Intellectual Disability (Mental Retardation), or Multiple Disabilities under the National Trust Act, 1999. Priority is given to orphans, abandoned persons, families in crisis, and BPL/LIG families.',
    details: [
      'Must have at least one of the four disabilities covered under the National Trust Act, 1999: Autism, Cerebral Palsy, Intellectual Disability (Mental Retardation), or Multiple Disabilities.',
      'Target groups include orphans, abandoned PwDs, families facing crises, destitute PwDs, and PwDs from Below Poverty Line (BPL) and Low-Income Group (LIG) families.',
      'Valid Disability Certificate / UDID card is required for enrolment (orphans/abandoned/crisis-certified cases are factored into BPL with minimal documentation per official guidelines).',
      'Beneficiaries should not be concurrently enrolled in conflicting centre-based schemes such as Disha or Vikaas unless transitioning under merged scheme norms (e.g., Samarth-cum-Gharaunda).',
    ],
    verificationNote: 'Verified against National Trust Samarth scheme guidelines and myScheme overview on 2026-12-19.',
  },
  {
    id: 'samarth-admission',
    category: 'admission',
    title: 'Admission Process & Required Documents',
    status: SAMARTH_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (via Registered Organisations)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://nationaltrust.nic.in/',
    secondarySourceUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Enrolment steps are published in the National Trust Samarth scheme guidelines without a single printed circular date on the guideline page.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-19',
    plainLanguageSummary:
      'Applications are processed through a National Trust Registered Organisation (RO) operating a Samarth Centre. An Individual Assessment Test is conducted with a counsellor or therapist before placement.',
    details: [
      'Contact or visit an operational Samarth Centre run by a National Trust Registered Organisation (RO).',
      'An Individual Assessment Test is conducted by the centre alongside a counsellor or therapist to evaluate care and support needs.',
      'Standard documents: Enrolment form, Proof of Date of Birth, Disability Certificate / UDID card, Income or BPL Certificate (for LIG/BPL verification), and Parent/Guardian ID proof.',
      'Legal Guardianship proof (or Local Level Committee Form C/D guardianship order under Section 13(1) of the National Trust Act) when parents are not the formal guardians or as applicable.',
      'Orphans, abandoned persons, or crisis-stricken cases certified by competent district authorities are factored into BPL and concurrently enrolled in the Niramaya health insurance scheme.',
    ],
    verificationNote: 'Admission is subject to centre seat availability and RO assessment; no portal guarantees automatic placement.',
  },
  {
    id: 'samarth-services',
    category: 'services',
    title: 'Residential, Respite Care & Developmental Services',
    status: SAMARTH_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (Samarth Centres)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://www.myscheme.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Service components are stated in the National Trust Samarth scheme guidelines without a separate circular date.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-19',
    plainLanguageSummary:
      'Samarth Centres operate as group homes across all age groups, providing temporary respite care for families in crisis as well as residential care, basic medical support, and skill-building activities.',
    details: [
      'Temporary/respite care giving family caregivers relief during emergencies or personal responsibilities, plus group-home residential care.',
      'Standard living accommodations catering to all age groups.',
      'Basic medical care and regular check-ups through professional doctors.',
      'Pre-vocational training, skill-building, and recreational activities suitable for residents.',
    ],
    verificationNote: 'Exact day-to-day therapy/vocational schedules vary by Registered Organisation and must be confirmed with the centre.',
  },
  {
    id: 'samarth-fees',
    category: 'fees',
    title: 'Fees, Subsidized Seats & Above-LIG Contributions',
    status: SAMARTH_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (1:1 LIG/BPL & Above-LIG Structure)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://nationaltrust.nic.in/',
    secondarySourceUrl: 'https://www.myscheme.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Fee-sharing structure is stated in the National Trust Samarth scheme guidelines; specific paid-seat rupee tariffs are not fixed nationally.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-19',
    plainLanguageSummary:
      'Centres maintain a 1:1 ratio between BPL/LIG seats and Above-LIG paid seats. BPL/LIG placements are supported under National Trust funding, while Above-LIG fees are mutually agreed with the Registered Organisation.',
    details: [
      'BPL / LIG & Destitute Seats: Accommodated under the subsidized/funded National Trust support framework (100% funding support for eligible BPL/destitute beneficiaries per scheme norms).',
      'Above-LIG Paid Seats: Fees and contributions for Above-LIG residents are decided directly through mutually agreed terms and conditions between the Registered Organisation and parents, guardians, or sponsors.',
      'National guidelines do not publish a single fixed rupee fee for Above-LIG seats; families should request written fee terms before admission.',
    ],
    verificationNote: 'Never assume a centre is free for Above-LIG applicants or that BPL funded seats are currently vacant without RO confirmation.',
  },
  {
    id: 'samarth-safety',
    category: 'safety',
    title: 'Safety, Premises & Implementing Organisation Standards',
    status: SAMARTH_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (Registered Organisation Norms)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://nationaltrust.nic.in/',
    publicationDate: null,
    publicationBasis:
      'Organisational and premises norms are published on the National Trust Samarth and RO registration pages.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-19',
    plainLanguageSummary:
      'Only Registered Organisations (ROs) registered with the National Trust and NGO-Darpan can run Samarth Centres, with owned premises or a minimum 5-year lease and medical access.',
    details: [
      'Implementing agency must be registered with The National Trust and hold active registration on the NITI Aayog NGO-Darpan portal.',
      'Group-home premises must be owned by the RO or held under a valid lease deed of at least 5 years with a renewal provision and appropriate address/safety clearances.',
      'Centres must maintain acceptable living standards, adequate care personnel, and basic medical support with access to professional doctors.',
    ],
    verificationNote: 'Families should verify current RO registration status on thenationaltrust.gov.in and inspect premises safety directly.',
  },
  {
    id: 'samarth-capacity',
    category: 'capacity',
    title: 'Centre Capacity Cap & Seat Ratio Disclosure',
    status: SAMARTH_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (Per-Centre Statutory Cap)',
    issuingAuthority:
      'The National Trust (Statutory Body under DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://nationaltrust.nic.in/',
    secondarySourceUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Batch size (30), 30% extension cap (39), and 1:1 ratio are specified in the National Trust Samarth scheme guidelines.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-19',
    plainLanguageSummary:
      'Each Samarth Centre has a standard batch size of 30 residents and an absolute maximum cap of 39 residents (30% extension). Having a listed centre does NOT guarantee a vacancy.',
    details: [
      'Standard prescribed batch size per Samarth Centre: 30 PwDs.',
      'Maximum permitted capacity (including 30% extension buffer): 39 PwDs. Once 39 PwDs are enrolled, no additional participants may be admitted.',
      'Centres must maintain a 1:1 ratio between LIG (including BPL) residents and Above-LIG residents.',
      'Live vacancy counts are not published centrally in real time; families must confirm current occupancy directly with the Registered Organisation.',
    ],
    verificationNote: 'No vacancy guarantee: capacity caps restrict intake even in active centres.',
  },
  {
    id: 'samarth-grievance',
    category: 'grievance',
    title: 'Grievance Redressal & Local Level Committee (LLC) Escalation',
    status: SAMARTH_STATUSES.ACTIVE,
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (District LLC & National Trust)',
    issuingAuthority:
      'The National Trust / District Collector (Chairperson, Local Level Committee under Section 13(1), National Trust Act, 1999)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    secondarySourceUrl: 'https://depwd.gov.in/',
    publicationDate: null,
    publicationBasis:
      'Grievance and LLC escalation channels are published in the National Trust Citizens Charter and LLC portal.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-19',
    plainLanguageSummary:
      'Issues with admission, fee disputes, or care quality can be escalated from the Registered Organisation to the District Local Level Committee (chaired by the District Collector) and The National Trust Head Office.',
    details: [
      'Step 1 — Centre / Registered Organisation Head: Raise written concerns regarding admission assessment, fee terms, or care standards with the RO management.',
      'Step 2 — District Local Level Committee (LLC): Escalate to the District Collector / Magistrate (Chairperson of the LLC under Section 13(1) of the National Trust Act, 1999) for local oversight or legal guardianship matters.',
      'Step 3 — The National Trust Head Office & Citizens Charter Helpdesk: File a formal grievance via official contact/grievance channels on thenationaltrust.gov.in.',
      'Step 4 — Central Public Grievance Portal (CPGRAMS / DEPwD): Escalate unresolved statutory complaints to the Department of Empowerment of Persons with Disabilities.',
    ],
    verificationNote: 'For myScheme portal technical issues only, myScheme lists support-myscheme@digitalindia.gov.in.',
  },
]);

export const SAMARTH_ENQUIRY_CHECKLIST = Object.freeze([
  {
    id: 'chk-ro-status',
    step: 1,
    title: 'Verify Active National Trust RO Registration',
    description:
      'Confirm the organisation is listed as an active Registered Organisation (RO) on thenationaltrust.gov.in and holds active NGO-Darpan registration for Samarth or Samarth-cum-Gharaunda.',
  },
  {
    id: 'chk-vacancy-ratio',
    step: 2,
    title: 'Confirm Live Occupancy vs 30 / 39 Cap (No Assumed Vacancy)',
    description:
      'Ask the centre for current resident count against the 30-seat standard batch (39 maximum) and whether the open slot is BPL/LIG-funded or Above-LIG paid under the 1:1 ratio.',
  },
  {
    id: 'chk-docs-assessment',
    step: 3,
    title: 'Prepare Statutory Documents & Assessment Request',
    description:
      'Carry UDID / Disability Certificate (one of the 4 National Trust Act conditions), DOB proof, Income/BPL certificate (or district authority crisis/orphan certification), parent/guardian ID, and LLC guardianship order if applicable.',
  },
  {
    id: 'chk-written-fees',
    step: 4,
    title: 'Obtain Written Fee, Respite Duration & Medical Terms',
    description:
      'For Above-LIG placements, get mutually agreed fee terms, deposit/refund rules, respite stay duration, and doctor/emergency hospitalisation protocols in writing before admission.',
  },
  {
    id: 'chk-safety-visit',
    step: 5,
    title: 'Inspect Premises, Staffing & Niramaya Enrolment',
    description:
      'Verify accessible rooms, hygiene, caregiver-to-resident supervision, 5-year lease/ownership compliance, and whether Niramaya health insurance enrolment is active.',
  },
  {
    id: 'chk-grievance-contact',
    step: 6,
    title: 'Record District LLC & National Trust Escalation Contacts',
    description:
      'Note the District Collector / Local Level Committee office details and National Trust Citizens Charter grievance channel before finalizing placement.',
  },
]);

/**
 * Jurisdiction-aware facility directory records.
 * Only verified official central/state directory references are marked `active` or
 * `unavailable`; state-level live Samarth centre rosters and local fee schedules that
 * require direct RO/LLC lookup are transparently marked `awaiting_verification`.
 */
export const RESEARCHED_SAMARTH_FACILITY_RECORDS = Object.freeze([
  {
    id: 'samarth-central-national-trust',
    jurisdictionCode: 'IN-CENTRAL',
    jurisdictionName: 'All India (The National Trust Central Directory)',
    jurisdictionType: 'central_reference',
    status: SAMARTH_STATUSES.ACTIVE,
    issuingAuthority:
      'The National Trust (DEPwD, Ministry of Social Justice & Empowerment, GoI)',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    directoryPortalUrl: 'https://nationaltrust.nic.in/',
    publicationDate: null,
    publicationBasis:
      'Central Registered Organisation (RO) and Samarth Centre directory hosted on the National Trust portal without a single consolidated publication date.',
    effectiveDate: null,
    lastVerifiedDate: '2026-12-19',
    capacityDisclosure:
      'Standard 30 PwDs per Samarth Centre (39 maximum with 30% extension). 1:1 ratio between BPL/LIG and Above-LIG seats. Live vacancies are NOT guaranteed and must be confirmed with the RO.',
    feesDisclosure:
      'BPL/LIG seats supported under National Trust funding norms; Above-LIG fees mutually agreed between RO and family/sponsor.',
    grievanceChannel:
      'Registered Organisation -> District Local Level Committee (District Collector) -> The National Trust Head Office (thenationaltrust.gov.in) -> CPGRAMS.',
    plainLanguageSummary:
      'Use the official National Trust Registered Organisation (RO) directory to locate sanctioned Samarth and Samarth-cum-Gharaunda centres by state and district, then verify live seat availability directly.',
    facilities: [
      {
        id: 'nt-central-ro-lookup',
        name: 'The National Trust — Registered Organisation (RO) & Samarth Centre Portal',
        centreType: 'Statutory Central Directory',
        status: SAMARTH_STATUSES.ACTIVE,
        capacityText: '30 standard / 39 max per sanctioned centre (live vacancy not published centrally)',
        note: 'Official source for verifying whether a local NGO/RO is currently sanctioned to operate a Samarth Centre.',
      },
    ],
  },
]);

export function buildFullSamarthJurisdictionDataset() {
  const byCode = new Map(
    RESEARCHED_SAMARTH_FACILITY_RECORDS.map((record) => [record.jurisdictionCode, record])
  );

  const central = byCode.get('IN-CENTRAL');
  const stateRecords = INDIA_STATES_AND_UTS.map((place) => {
    const existing = byCode.get(place.code);
    if (existing) return existing;

    return {
      id: `samarth-${place.code.toLowerCase()}-awaiting`,
      jurisdictionCode: place.code,
      jurisdictionName: place.name,
      jurisdictionType: place.type,
      status: SAMARTH_STATUSES.AWAITING_VERIFICATION,
      issuingAuthority:
        'The National Trust & State/UT Local Level Committee (District Collector) — awaiting state-level centre roster verification',
      officialSourceUrl: 'https://thenationaltrust.gov.in/',
      directoryPortalUrl: 'https://nationaltrust.nic.in/',
      publicationDate: null,
      publicationBasis:
        'State/UT-specific live Samarth Centre list, current occupancy, and Above-LIG fee schedule have not yet been verified in this local dataset.',
      effectiveDate: null,
      lastVerifiedDate: '2026-12-19',
      capacityDisclosure: null,
      feesDisclosure: null,
      grievanceChannel:
        'District Collector (Chairperson, Local Level Committee) or The National Trust Head Office (thenationaltrust.gov.in).',
      plainLanguageSummary: `Live Samarth Centre roster, seat vacancies, and centre-specific fee terms for ${place.name} are awaiting verification. Check the official National Trust RO directory and District Local Level Committee rather than assuming availability.`,
      facilities: [],
    };
  });

  return central ? [central, ...stateRecords] : stateRecords;
}

export const SAMARTH_FACILITY_RECORDS = Object.freeze(buildFullSamarthJurisdictionDataset());
