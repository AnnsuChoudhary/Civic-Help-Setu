// Curated public source summaries. Historical records do not establish current local rules.
export const CHECKED = '2026-07-29';
export const STALE_DAYS = 90;
export const authorities = {
  moef: { state: 'India', name: 'Ministry of Environment, Forest and Climate Change', host: 'cpcb.nic.in' },
  mcd: { state: 'Delhi', municipality: 'MCD area', name: 'Municipal Corporation of Delhi', host: 'mcdonline.nic.in' },
  mcgm: { state: 'Maharashtra', municipality: 'Mumbai', name: 'Municipal Corporation of Greater Mumbai', host: 'portal.mcgm.gov.in' },
  hspcbRohtak: { state: 'Haryana', district: 'Rohtak', name: 'Haryana State Pollution Control Board', host: 'hspcb.gov.in' },
  hspcbSonipat: { state: 'Haryana', district: 'Sonipat', municipality: 'Sonipat', name: 'Haryana State Pollution Control Board', host: 'hspcb.gov.in' },
};
export const paths = {
  permit: ['check', 'prepare', 'external', 'followup'],
  pickup: ['check', 'prepare', 'external', 'handover', 'receipt', 'followup'],
  dumping: ['check', 'observe', 'prepare', 'external', 'followup'],
};
export const stageLabels = {
  check: 'Check the responsible authority', prepare: 'Prepare evidence checklist',
  external: 'Contact or apply outside this guide', handover: 'Record handover observed',
  receipt: 'Check receipt or note it is missing', observe: 'Record a broad observation',
  followup: 'Record a follow-up',
};
export const pathways = { permit: 'Permit and work permission', pickup: 'Pickup and disposal evidence', dumping: 'Possible dumping referral' };
export const evidence = {
  plan: 'Check whether a waste management plan is required',
  permission: 'Check the local permission or notice instructions',
  operator: 'Check the operator and destination with the authority',
  acknowledgement: 'Keep the booking or enquiry acknowledgement privately',
  receipt: 'Keep a handover or disposal receipt if provided',
  observation: 'Note the observation date and broad public locality privately',
  redaction: 'Remove faces, addresses and metadata from any evidence shared externally',
};
const source = (title, url, published = null, effective = null) => ({ title, url, published, effective,
  checked: CHECKED, verifiedAt: CHECKED + 'T00:00:00Z' });
const record = (id, issuer, title, kind, status, reference, locator, guidance, checks) => ({
  id, issuer, title, kind, status, version: 1, history: [], source: reference, locator, guidance, checks,
});
export const catalog = [
  record('india-cd-rules', 'moef', 'National C&D waste rules', 'Rules', 'published',
    source('Environment (Construction and Demolition) Waste Management Rules, 2025',
      'https://cpcb.nic.in/uploads/hwmd/C%26D_rules_2025.pdf', '2025-04-02', '2026-04-01'),
    'Rules 1, 2, 5 and 9', 'The rules describe waste management plans for producers and local authority approval. Check whether the project falls within the definitions and which local permission applies.',
    ['plan', 'permission', 'operator']),
  record('delhi-mcd-complaints', 'mcd', 'MCD complaint channels', 'Referral', 'published',
    source('MCD feedback and complaint channels', 'https://mcdonline.nic.in/portal/feedback'),
    'Complaint section', 'MCD lists its citizen call centre and MCD311 for complaints. Confirm that the location is in MCD jurisdiction before using the channel.',
    ['observation', 'redaction', 'acknowledgement']),
  record('delhi-mcd-malba', 'mcd', 'MCD circular on malba complaints', 'Notice', 'historical',
    source('MCD circular D-871/COM/MCD/2023', 'https://mcdonline.nic.in/portal/downloadFile/circular_reg._complaints_lodged_on_mcd_311_app_230824113534834.pdf', '2023-08-24'),
    'Circular page 1', 'The 2023 circular describes monitoring of MCD311 complaints about malba and C&D waste. It does not establish a current resolution deadline.',
    ['observation', 'redaction', 'acknowledgement']),
  record('mumbai-debris-circular', 'mcgm', 'Mumbai debris work-permission circular', 'Permit', 'historical',
    source('MCGM SWM circular 3957', 'https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/EODB%20Circulars%20%26%20Notifications/6.%20SWM%20Department/C_D_3957.pdf', '2018-09-28'),
    'Circular page 1', 'The 2018 circular links ward work permission with debris handling under the former 2016 rules. Ask the ward office for the current procedure. Its old thresholds are not shown as current.',
    ['permission', 'plan', 'operator', 'receipt']),
  record('haryana-rohtak-report', 'hspcbRohtak', 'Rohtak district C&D records', 'Report', 'historical',
    source('HSPCB district-wise C&D information', 'https://hspcb.gov.in/uploads/pages/cd21_66b5bccc7c320.pdf'),
    'District-wise information · Rohtak', 'The board report lists local bodies in Rohtak district. It does not confirm current pickup availability, fees or enforcement action.',
    ['operator', 'acknowledgement']),
  record('haryana-sonipat-report', 'hspcbSonipat', 'Sonipat local-body C&D records', 'Report', 'historical',
    source('HSPCB district-wise C&D information', 'https://hspcb.gov.in/uploads/pages/cd21_66b5bccc7c320.pdf'),
    'District Sonepat · Sonipat column', 'The board report lists the local body for Sonipat. Verify current collection and permission arrangements with that body.',
    ['operator', 'acknowledgement']),
];
