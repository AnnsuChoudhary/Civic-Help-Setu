export const FACILITIES = {
  'aiims-delhi': { name:'AIIMS New Delhi', jurisdiction:'delhi', authority:'AIIMS New Delhi', portal:'https://www.aiims.edu/index.php/en/component/content/article?id=233' },
  'jipmer-puducherry': { name:'JIPMER Puducherry', jurisdiction:'puducherry', authority:'JIPMER', portal:'https://jipmer.edu.in/rti-act/citizens%E2%80%99-charter' },
};
export const LOCATIONS = { delhi:'Delhi', puducherry:'Puducherry' };
export const TESTS = { 'vitamin-b12':'Vitamin B12', ferritin:'Ferritin', folate:'Folate', 'd-dimer':'D-dimer', 'hba1c':'Glycated haemoglobin' };
export const CATEGORIES = { biochemistry:'Biochemistry', 'laboratory-medicine':'Laboratory medicine' };
export const CHECKLIST = {
  order:'Keep the test requisition privately if one was issued',
  price:'Ask the facility about the applicable patient category and current charge',
  access:'Confirm whether the test is offered and whether a referral is needed',
  receipt:'Keep any receipt or written clarification privately',
};
export const EVIDENCE = {
  notice:'Published price notice',
  receipt:'Redacted receipt',
  referral:'Referral or requisition',
  clarification:'Written facility clarification',
};
export const SOURCES = [
  { schemaVersion:1, version:1, id:'aiims-lab-2016', facility:'aiims-delhi', title:'Laboratory Medicine investigation charges',
    authority:'AIIMS New Delhi', jurisdiction:'delhi', publishedOn:null, documentDate:'2016-04-18',
    verifiedOn:'2026-08-09', refreshDays:90, status:'historical',
    url:'https://www.aiims.edu/images/pdf/rate/labrates-19-4-16.PDF',
    context:'Institutional letter with approved costs. Publication date is not stated. Confirm current charges and patient category.' },
  { schemaVersion:1, version:1, id:'jipmer-annexure', facility:'jipmer-puducherry', title:'Hospital investigation rates, Annexure I',
    authority:'JIPMER', jurisdiction:'puducherry', publishedOn:null, documentDate:null,
    verifiedOn:'2026-08-09', refreshDays:90, status:'undated',
    url:'https://jipmer.edu.in/sites/default/files/Annexure%20I%20%26%20II.pdf',
    context:'Annexure lists rates in rupees. Publication and effective dates are not stated in the extract.' },
];
export const RECORDS = [
  { id:'aiims-b12', sourceId:'aiims-lab-2016', test:'vitamin-b12', category:'laboratory-medicine', price:100, scope:'Patient category not specified' },
  { id:'aiims-ferritin', sourceId:'aiims-lab-2016', test:'ferritin', category:'laboratory-medicine', price:100, scope:'Patient category not specified' },
  { id:'aiims-d-dimer', sourceId:'aiims-lab-2016', test:'d-dimer', category:'laboratory-medicine', price:200, scope:'Patient category not specified' },
  { id:'jipmer-b12', sourceId:'jipmer-annexure', test:'vitamin-b12', category:'biochemistry', price:150, scope:'Patient category not specified' },
  { id:'jipmer-ferritin', sourceId:'jipmer-annexure', test:'ferritin', category:'biochemistry', price:200, scope:'Patient category not specified' },
  { id:'jipmer-hba1c', sourceId:'jipmer-annexure', test:'hba1c', category:'biochemistry', price:200, scope:'Patient category not specified' },
].map(r => ({ ...r, schemaVersion:1, version:1, availability:'listed', serviceAvailability:'unknown' }));
export const POLICY = {
  title:'NHM Free Diagnostics Service Initiative',
  authority:'Ministry of Health and Family Welfare',
  url:'https://nhm.gov.in/images/pdf/NHM/NHM-Guidelines/Free_Essential_Diagnostics.pdf',
  publishedOn:null, verifiedOn:'2026-08-09',
  note:'National guidance describes illustrative tests by facility tier. State implementation and local availability vary. It does not establish a price at either institution.',
};
