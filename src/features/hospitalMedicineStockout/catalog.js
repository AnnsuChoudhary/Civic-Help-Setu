// Public reference links are not evidence of stock at an individual hospital.
export const authorities = Object.freeze({
  rmscl: {
    name: 'Rajasthan Medical Services Corporation Limited',
    state: 'Rajasthan',
    hosts: ['rmsc.health.rajasthan.gov.in', 'eproc.rajasthan.gov.in'],
  },
});

export const medicines = Object.freeze({
  'paracetamol-500-tablet': { name: 'Paracetamol · tablet 500 mg', section: '2.1.5', unit: 'tablets' },
  'ibuprofen-200-tablet': { name: 'Ibuprofen · tablet 200 mg', section: '2.1.3', unit: 'tablets' },
  'diclofenac-50-tablet': { name: 'Diclofenac · tablet 50 mg', section: '2.1.2', unit: 'tablets' },
});

export const references = Object.freeze([
  {
    title: 'National List of Essential Medicines 2022',
    authority: 'Central Drugs Standard Control Organisation',
    url: 'https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2018/UploadConsumer/nlem2022.pdf',
    published: '2022-09-13',
    checked: '2026-07-29',
    scope: 'India',
    note: 'Reference list only. Inclusion does not establish availability or suitability for an individual.',
  },
  {
    title: 'Supply chain management',
    authority: authorities.rmscl.name,
    url: 'https://rmsc.health.rajasthan.gov.in/content/raj/medical/rajasthan-medical-services-corporation-ltd-/en/services/Supply.html',
    published: null, checked: '2026-07-29', scope: 'Rajasthan',
    note: 'General supply and procurement information. Check the original notice for individual orders.',
  },
  {
    title: 'Quality control services',
    authority: authorities.rmscl.name,
    url: 'https://rmsc.health.rajasthan.gov.in/content/raj/medical/rajasthan-medical-services-corporation-ltd-/en/services/QC.html',
    published: null, checked: '2026-07-29', scope: 'Rajasthan',
    note: 'General quality-control information, not a batch clearance.',
  },
]);

export const kinds = ['stock', 'order', 'receipt', 'quality', 'notice'];
export const recordStatuses = ['published', 'withdrawn', 'conflicting', 'incomplete'];
export const jurisdictions = ['Rajasthan'];
