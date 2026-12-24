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

const checked = '2026-12-23';
const trust = 'https://thenationaltrust.in';
const schemes = trust + '/content/innerpage/schemes.php';
const roster = trust + '/upload/uploadfiles/files/SAMARTH%20vacant.pdf';
const evaluation = trust + '/upload/uploadfiles/files/FINAL-%20Evaluation%20of%20the%20Scheme%20Budgetary%20%20Support%20to%20National%20Trust%20%2820-5-2021%29.pdf#page=40';
const grievance = trust + '/content/innerpage/grievance-redressal.php';

const reference = {
  issuingAuthority: 'The National Trust, Ministry of Social Justice and Empowerment',
  jurisdictionCode: 'IN-CENTRAL',
  jurisdictionName: 'All India',
  lastVerifiedDate: checked,
  publicationDate: null,
  effectiveDate: null,
  publicationBasis: 'Date unconfirmed. Check the linked source for updates.',
  status: SAMARTH_STATUSES.ACTIVE,
};

function rule(category, title, officialSourceUrl, plainLanguageSummary, ...details) {
  return {
    ...reference, historical: officialSourceUrl === evaluation,
    secondarySourceUrl: category === 'capacity' ? evaluation : null, id: 'samarth-' + category, category, title, officialSourceUrl,
    plainLanguageSummary, details,
    ...(officialSourceUrl === evaluation && {
      publicationBasis: '2021 evaluation, section 2.4.3. Current terms unverified.',
    }),
  };
}

export const SAMARTH_SCHEME_RULES = Object.freeze([
  rule('eligibility', 'Who can enquire?', schemes,
    'Samarth offers temporary residential support when families need a break from caring.',
    'The scheme covers autism, cerebral palsy, intellectual disability and multiple disabilities under the National Trust Act.',
    'It targets people without parental care, families in crisis and households below the poverty line (BPL) or in the low-income group (LIG). Ask the centre to assess your circumstances.'),
  rule('admission', 'Starting an enquiry', schemes,
    'Select Samarth in the registered centres directory. Samarth-cum-Gharaunda is a separate listing.',
    'Ask the centre for the current form, required documents, assessment procedure and written decision. Local admission steps are unverified.'),
  rule('services', 'Residential support described in the evaluation', evaluation,
    'The evaluation describes group care across age groups and basic medical care.',
    'Check the support available during your proposed stay with the centre.'),
  rule('fees', 'What might a family pay?', evaluation,
    'The evaluation describes agreed payment terms for above-LIG places. Current charges are unverified.',
    'Request written contributions, included services and refund terms before deciding.'),
  rule('safety', 'Premises and care checks', evaluation,
    'The evaluation describes hygienic lodging and dedicated medical, activity and recreation spaces.',
    'Ask about accessible facilities, night supervision, safeguarding and emergency procedures. Listing does not certify safety.'),
  rule('capacity', 'Capacity and vacancies', roster,
    'The undated roster lists a maximum batch of 30. Current limits and vacancies are unverified.',
    'The older evaluation describes an extended limit of 39. Confirm the applicable limit directly before travelling.'),
  rule('grievance', 'Raise a concern', grievance,
    'Use the National Trust grievance page to contact the Programme Officer about care, fees or admission.',
    'Check the official channel before sending supporting evidence. Keep a private copy of your correspondence.'),
]);

export const SAMARTH_ENQUIRY_CHECKLIST = Object.freeze([
  ['ro-status', 'Registration', 'Is this centre currently registered for Samarth?'],
  ['vacancy-ratio', 'Availability', 'Can you confirm a place for the dates needed?'],
  ['docs-assessment', 'Assessment', 'Which documents are required and how are they protected?'],
  ['written-fees', 'Costs', 'Can I have the full fee and refund terms in writing?'],
  ['safety', 'Visit', 'Can I check access, staffing and emergency arrangements?'],
  ['grievance', 'Concerns', 'Who handles complaints and how do I follow up?'],
].map(([id, title, description], i) => ({ id: 'chk-' + id, step: i + 1, title, description })));

// Rows follow the Trust PDF. Omit personal contacts and time-sensitive seat counts.
const entries = [
  ['RJ', 'Dausa', 'Deep Vidhya Mandir Samiti'],
  ['AS', 'Cachar', 'Deshbandhu Club'],
  ['UP', 'Siddharthnagar', 'Divyang Kalyan Seva Sansthan'],
  ['TN', 'Cuddalore', 'Global Special School (Global Trust for the Differently Abled)'],
  ['UP', 'Agra', 'Integrated Institute of Rehabilitation for the Disabled'],
  ['UP', 'Prayagraj', 'Jan Chetna Sansthan'],
  ['OD', 'Mayurbhanj', 'Rural Organisation for Social Elevation'],
  ['GJ', 'Junagadh', 'Samprat Education and Charitable Trust'],
  ['MP', 'Indore', 'Shri Shri Utkarsh Samity'],
  ['TN', 'Coimbatore', 'Vidya Vikasini Samarth Centre'],
];

export const RESEARCHED_SAMARTH_FACILITY_RECORDS = Object.freeze([{
  ...reference,
  id: 'samarth-central-national-trust',
  jurisdictionType: 'central_reference',
  officialSourceUrl: trust + '/content/centre-sanctioned-list.php',
  plainLanguageSummary: 'Choose Samarth in the official registered centres directory to check the latest listing.',
  facilities: [],
}]);

export function buildFullSamarthJurisdictionDataset() {
  return [...RESEARCHED_SAMARTH_FACILITY_RECORDS, ...INDIA_STATES_AND_UTS.map(place => ({
    ...reference,
    id: 'samarth-' + place.code,
    jurisdictionCode: place.code,
    jurisdictionName: place.name,
    jurisdictionType: place.type,
    status: SAMARTH_STATUSES.AWAITING_VERIFICATION,
    officialSourceUrl: roster,
    plainLanguageSummary: 'Current registration, fees and vacancies are unverified. An empty listing does not rule out local services.',
    facilities: entries.filter(([code]) => code === place.code).map(([code, district, name]) => ({
      id: code + '-' + district, district, name, centreType: 'Samarth',
    })),
  }))];
}

export const SAMARTH_FACILITY_RECORDS = Object.freeze(buildFullSamarthJurisdictionDataset());
