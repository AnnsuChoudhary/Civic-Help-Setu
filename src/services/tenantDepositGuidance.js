import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions';

// These links identify starting points. They do not establish jurisdiction over a claim.
export const TENANT_GUIDANCE_SOURCES = Object.freeze({
  tn: { name: 'Tamil Nadu Rent Authority directory', authority: 'Government of Tamil Nadu', url: 'https://www.tenancy.tn.gov.in/Home/RentAuthoriy', checked: '2026-07-30' },
  up: { name: 'Uttar Pradesh tenancy portal instructions', authority: 'Housing and Urban Planning Department, Uttar Pradesh', url: 'https://upawas.up.gov.in/assets/web/pdf/UPRUPT%20Instruction%20Revised%20latest.pdf', checked: '2026-07-30' },
  mh: { name: 'Maharashtra rent control contacts', authority: 'Government of Maharashtra', url: 'https://rentcontrolact.maharashtra.gov.in/1021/Contact-Us', checked: '2026-07-30' },
  legal: { name: 'NALSA legal-services guidance', authority: 'National Legal Services Authority', url: 'https://nalsa.gov.in/faqs/', checked: '2026-07-30' },
  consumer: { name: 'National Consumer Helpline information', authority: 'Department of Consumer Affairs', url: 'https://consumerhelpline.gov.in/public/about', checked: '2026-07-30' },
});

const STATE_STARTS = Object.freeze({
  'Tamil Nadu': { source: 'tn', text: 'The state lists district Rent Authorities. Check the district and whether the tenancy and dispute fall within the applicable law.' },
  'Uttar Pradesh': { source: 'up', text: 'The housing department publishes tenancy registration instructions and describes the District Rent Authority. Confirm the applicable dispute forum separately.' },
  Maharashtra: { source: 'mh', text: 'The housing department lists rent-control contacts. A Competent Authority may have a limited statutory role. Confirm the forum for a deposit claim.' },
});

const TN_DIRECTORY_DISTRICTS = ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Tiruppur', 'Tiruchirappalli'];

export function tenantRouteGuide({ state = '', district = '', agreement = null, arrangement = 'unknown' } = {}) {
  const validState = INDIAN_STATES_AND_UTS.includes(state);
  const start = validState && Object.hasOwn(STATE_STARTS, state) ? STATE_STARTS[state] : null;
  const questions = [];
  if (!validState) questions.push('Select the state or territory where the property is located.');
  if (validState && !start) questions.push('Local rent-law coverage is unknown here. Ask the state housing department or legal-services authority.');
  if (agreement !== true) questions.push('Agreement or registration details are missing or unknown. This alone does not determine the forum.');
  if (!['tenancy', 'licence'].includes(arrangement)) questions.push('Confirm whether the arrangement is a tenancy or a licence.');
  if (arrangement === 'licence') questions.push('A licence can follow a different process. Ask which authority handles a monetary deposit claim.');
  const directoryDistrict = state === 'Tamil Nadu' && typeof district === 'string'
    ? TN_DIRECTORY_DISTRICTS.find((name) => name.toLowerCase() === district.trim().toLowerCase()) || null
    : null;
  return { start, questions, directoryDistrict, sources: [TENANT_GUIDANCE_SOURCES.legal, TENANT_GUIDANCE_SOURCES.consumer] };
}

export const DEPOSIT_LETTERS = Object.freeze({
  statement: 'Please provide an itemised statement of the deposit held, any proposed deductions and the supporting records. Please let me know how we can reconcile the amounts. I can provide the relevant agreement and handover references directly if needed.',
  return: 'Please confirm the status of the security deposit and the proposed method of return. If you propose any deductions, please share an itemised statement and supporting records so I can review them. Please reply in writing.',
});

export function depositLetter(kind) {
  return Object.hasOwn(DEPOSIT_LETTERS, kind) ? DEPOSIT_LETTERS[kind] : '';
}
