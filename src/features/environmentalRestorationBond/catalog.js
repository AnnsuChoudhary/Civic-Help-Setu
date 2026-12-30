export const SCHEMA_VERSION = 1;
export const SOURCE_STALE_DAYS = 90;
export const VERIFIED_AT = '2026-12-29T03:30:13Z';

export const DOCUMENT_TYPES = {
  condition: 'Approval condition',
  commitment: 'Restoration commitment',
  monitoring: 'Monitoring report',
  'bond-condition': 'Bond condition',
  'bond-notice': 'Bond notice',
  recommendation: 'Release recommendation',
  'release-order': 'Release order',
};

// Documents are linked to the exact page used. Referenced documents may be unavailable.
export const AUTHORITIES = [
  { id: 'seiaa-tn', name: 'State Level Environment Impact Assessment Authority, Tamil Nadu', state: 'Tamil Nadu' },
  { id: 'eac-coal', name: 'Expert Appraisal Committee, Coal Mining, MoEF&CC', state: null },
  { id: 'moefcc-regional', name: 'Regional Office, Ministry of Environment, Forest and Climate Change', state: null },
  { id: 'moefcc', name: 'Ministry of Environment, Forest and Climate Change', state: null },
  { id: 'seiaa-rj', name: 'State Level Environment Impact Assessment Authority, Rajasthan', state: 'Rajasthan' },
];

export const PROJECTS = [
  { id: 'tn-4045', name: 'Tamil Nadu Minerals colour granite quarry', state: 'Tamil Nadu', district: 'Tiruvannamalai' },
  { id: 'tg-godavarikhani', name: 'Godavarikhani underground mine cluster', state: 'Telangana', district: 'Peddapalli' },
  { id: 'rj-ruppura', name: 'Ruppura Quartz, Feldspar and Mica Mine', state: 'Rajasthan', district: 'Bhilwara' },
];

const tnSource = {
  title: '997th SEIAA Tamil Nadu meeting minutes, agenda 10',
  url: 'https://environmentclearance.nic.in/writereaddata/FormB/agenda/0505202630532977997thSEIAAMoMSigned.pdf#page=12',
  documentDate: '2026-04-22',
  publicationDate: null,
  lastVerifiedAt: VERIFIED_AT,
  retrievedAt: VERIFIED_AT,
  checksum: '23751542ca22fa066ad1b16459278ff227b6a09448f2ae607c8edffd4a3283d5',
  locator: 'Page 12, agenda 10',
};
const coalSource = {
  title: '29th EAC Coal Mining meeting minutes, agenda 29.3',
  url: 'https://environmentclearance.nic.in/writereaddata/Form-1A/Minutes/3107202548449884MoMof29thEACMeetingCoalheldon22-23July2025.pdf#page=29',
  documentDate: '2025-07-23',
  publicationDate: null,
  lastVerifiedAt: VERIFIED_AT,
  retrievedAt: VERIFIED_AT,
  checksum: '5807bde715402df409d674abafd82306c7f640ac21b2e890e4ff1d3065e56ac8',
  locator: 'Pages 28–30, agenda 29.3',
};

export const SOURCES = [
  { id: 'tn-minutes', ...tnSource },
  { id: 'coal-minutes', ...coalSource },
  {
    id: 'ruppura-clearance', title: 'Ruppura mine environmental clearance, proposal 57261',
    url: 'https://www.tourism.rajasthan.gov.in/content/dam/environment/Env/EC%202021/57261.pdf',
    documentDate: '2021-03-02', publicationDate: null, lastVerifiedAt: '2026-12-29T03:39:52Z',
    retrievedAt: '2026-12-29T03:39:52Z', checksum: '95563b81f6cf5d02350bcd0a25e9c0c2c0f54a712750648c71f5854dcf2a0004',
    locator: 'Printed pages 331–332, specific conditions 1–3',
  },
];

// These describe what the minutes say. Referenced approvals are not independently verified.
export const DOCUMENTS = [
  {
    id: 'ruppura-approval', projectId: 'rj-ruppura', authorityId: 'seiaa-rj', sourceId: 'ruppura-clearance',
    type: 'condition', date: '2021-03-02', dateKind: 'clearance letter date',
    title: 'Environmental clearance conditions',
    summary: 'The clearance letter sets project-specific remediation and resource augmentation conditions. Its present status is not established here.',
    quote: null, version: 1, supersedesId: null, relatedIds: [],
  },
  {
    id: 'ruppura-bond-condition', projectId: 'rj-ruppura', authorityId: 'seiaa-rj', sourceId: 'ruppura-clearance',
    type: 'bond-condition', date: '2021-03-02', dateKind: 'clearance letter date',
    title: 'Bank guarantee provision in clearance',
    summary: 'The letter describes a deposit with the Rajasthan State Pollution Control Board and conditions for release. It does not record a release decision.',
    quote: null, version: 1, supersedesId: null, relatedIds: ['ruppura-approval'],
  },
  {
    id: 'tn-ec-reference', projectId: 'tn-4045', authorityId: 'seiaa-tn', sourceId: 'tn-minutes',
    type: 'condition', date: '2024-06-04', dateKind: 'referenced document',
    title: 'Environmental clearance referenced in minutes',
    summary: 'The minutes refer to an environmental clearance and its remediation and resource augmentation plans.',
    quote: null, version: 1, supersedesId: null, relatedIds: [],
  },
  {
    id: 'tn-ccr-reference', projectId: 'tn-4045', authorityId: 'moefcc-regional', sourceId: 'tn-minutes',
    type: 'monitoring', date: '2026-02-04', dateKind: 'referenced document',
    title: 'Regional office report referenced in minutes',
    summary: 'The minutes describe a regional office report concerning implementation of the plans. The report itself is not indexed here.',
    quote: null, version: 1, supersedesId: null, relatedIds: ['tn-ec-reference'],
  },
  {
    id: 'tn-recommendation', projectId: 'tn-4045', authorityId: 'seiaa-tn', sourceId: 'tn-minutes',
    type: 'recommendation', date: '2026-04-22', dateKind: 'meeting date',
    title: 'Authority recommendation concerning the bank guarantee',
    summary: 'The minutes record a recommendation to seek release through the Tamil Nadu Pollution Control Board. A release order is not included in this record.',
    quote: null, version: 1, supersedesId: null, relatedIds: ['tn-ccr-reference'],
  },
  {
    id: 'coal-condition-reference', projectId: 'tg-godavarikhani', authorityId: 'moefcc', sourceId: 'coal-minutes',
    type: 'commitment', date: '2020-11-13', dateKind: 'referenced document',
    title: 'Remediation and guarantee condition quoted in minutes',
    summary: 'The committee minutes reproduce a condition from the earlier clearance. Consult the original clearance for its full context.',
    quote: 'Remediation plan shall be completed in 3 years whereas bank guarantee shall be for 5 years.',
    version: 1, supersedesId: null, relatedIds: [],
  },
  {
    id: 'coal-monitoring', projectId: 'tg-godavarikhani', authorityId: 'moefcc-regional', sourceId: 'coal-minutes',
    type: 'monitoring', date: '2025-02-19', dateKind: 'referenced document',
    title: 'Certified compliance report referenced by EAC',
    summary: 'The minutes discuss the regional office report and differences in expenditure across activities. The report itself is not indexed here.',
    quote: null, version: 1, supersedesId: null, relatedIds: ['coal-condition-reference'],
  },
  {
    id: 'coal-recommendation', projectId: 'tg-godavarikhani', authorityId: 'eac-coal', sourceId: 'coal-minutes',
    type: 'recommendation', date: '2025-07-23', dateKind: 'meeting end date',
    title: 'EAC recommendation on clearance amendment',
    summary: 'The committee recommended an amendment concerning the plans and guarantee. The minutes do not establish that a release order was issued.',
    quote: null, version: 1, supersedesId: null, relatedIds: ['coal-monitoring'],
  },
];
