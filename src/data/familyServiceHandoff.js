export const HANDOFF_SCHEMA_VERSION = 1;

export const handoffSources = {
  tpds2015: {
    title: 'TPDS (Control) Order, 2015', authority: 'Department of Food and Public Distribution',
    url: 'https://dfpd.gov.in/WriteReadData/OrderUploadDocuments/b982e63e-f203-4ad2-97fa-6946fefd9983_TPDS%20%28C%29%20Order%2C%202015.pdf',
    date: '2015-03-20', dateType: 'publication', checked: '2026-12-24', revision: '213(E)',
  },
  tpds2024: {
    title: 'TPDS (Control) Amendment Order, 2024', authority: 'Department of Food and Public Distribution',
    url: 'https://dfpd.gov.in/WriteReadData/OrderUploadDocuments/105ccce3-f890-4153-bbb6-e5e8594a8854_TPDS%202nd%20Amendment.pdf',
    date: '2024-01-16', dateType: 'publication', checked: '2026-12-24', revision: '43(E)',
  },
  tpds2025: {
    title: 'TPDS (Control) Amendment Order, 2025', authority: 'Department of Food and Public Distribution',
    url: 'https://dfpd.gov.in/WriteReadData/OrderUploadDocuments/8321c471-0d37-4ad3-b691-2ad280cfc780_Targeted%20Public%20Distribution%20System%20%28Control%29%20Order%202025.pdf',
    date: '2025-07-22', dateType: 'publication', checked: '2026-12-24', revision: '488(E)',
  },
  onorcFaq: {
    title: 'ONORC FAQs', authority: 'Department of Food and Public Distribution',
    url: 'https://dfpd.gov.in/faqs/en', date: null, dateType: 'not stated', checked: '2026-12-24', revision: 'page snapshot',
  },
  pmjay: {
    title: 'PM-JAY Health Benefit Packages 2.2 manual', authority: 'National Health Authority',
    url: 'https://nha.gov.in/img/resources/HBP-2.2-manual.pdf',
    date: '2021-11-23', dateType: 'publication', checked: '2026-12-24', revision: 'HBP 2.2',
  },
  pmjayGrievance: {
    title: 'PM-JAY grievance guidelines', authority: 'National Health Authority',
    url: 'https://nha.gov.in/img/resources/OM-Grievance-Redressal-Guideline-Dec-2021.pdf',
    date: '2021-12-06', dateType: 'order date', checked: '2026-12-24', revision: 'December 2021',
  },
  mhFood: {
    title: 'Maharashtra One Nation One Ration Card', authority: 'Maharashtra Food, Civil Supplies and Consumer Protection Department',
    url: 'https://mahafood.gov.in/en/scheme/one-nation-one-ration-card/',
    date: '2020-01-01', dateType: 'scheme start', checked: '2026-12-24', revision: 'page snapshot',
  },
  odFood: {
    title: 'Odisha district grievance officers', authority: 'Odisha Food Supplies and Consumer Welfare Department',
    url: 'https://food.odisha.gov.in/en/about-us/district-grievance-redressal-officers',
    date: null, dateType: 'not stated', checked: '2026-12-24', revision: 'directory snapshot',
  },
  mhBoard: {
    title: 'Maharashtra construction worker registration', authority: 'Maharashtra Building and Other Construction Workers Welfare Board',
    url: 'https://mahabocw.in/en/workers-registration/',
    date: null, dateType: 'not stated', checked: '2026-12-24', revision: 'page snapshot',
  },
  odLabour: {
    title: 'Odisha Labour Department', authority: 'Odisha Labour and ESI Department',
    url: 'https://labour.odisha.gov.in/',
    date: null, dateType: 'not stated', checked: '2026-12-24', revision: 'directory snapshot',
  },
};

export const handoffServices = {
  ration: { label: 'ration', equivalence: 'sameProgramme', centralSources: ['tpds2024', 'tpds2025', 'onorcFaq'] },
  pmjay: { label: 'pmjay', equivalence: 'sameProgramme', centralSources: ['pmjay', 'pmjayGrievance'] },
  board: { label: 'board', equivalence: 'similarService', centralSources: [] },
};

// Legal scope is recorded independently of service similarity. State-only
// resources below identify offices or processes, not transfer entitlements.
export const handoffRules = [
  { id: 'onorc-national', service: 'ration', layer: 'central', jurisdiction: 'India',
    mode: 'conditional', sourceIds: ['tpds2015', 'tpds2024', 'tpds2025'], effective: '2024-01-16', version: '2025-07-22',
    explanation: 'rationRule', reuse: 'rationReuse', reuseSources: ['onorcFaq'] },
  { id: 'pmjay-national', service: 'pmjay', layer: 'central', jurisdiction: 'India',
    mode: 'conditional', sourceIds: ['pmjay', 'pmjayGrievance'], effective: null, version: 'Volume I / 2021 guidance',
    explanation: 'healthRule', reuse: 'askReuse', reuseSources: [] },
  { id: 'mh-ration', service: 'ration', layer: 'state', jurisdiction: 'Maharashtra',
    mode: 'context', sourceIds: ['mhFood'], effective: '2020-01-01', version: 'page snapshot',
    explanation: 'stateContext', reuse: 'askReuse', reuseSources: [] },
];

export const stateOffices = {
  Maharashtra: { ration: 'mhFood', board: 'mhBoard' },
  Odisha: { ration: 'odFood', board: 'odLabour' },
};

export const handoffSteps = ['checkOrigin', 'askDestination', 'checkEvidence', 'recordResponse'];
export const eventTypes = ['planned', 'contacted', 'response', 'followUp'];
export const correctionReasons = ['outdated', 'contradiction', 'brokenLink', 'unclear'];
