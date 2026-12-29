export const SCHEMA_VERSION = 1;
export const STATES = {
  'andaman-nicobar': 'Andaman and Nicobar Islands', 'andhra-pradesh': 'Andhra Pradesh',
  'arunachal-pradesh': 'Arunachal Pradesh', assam: 'Assam', bihar: 'Bihar', chandigarh: 'Chandigarh',
  chhattisgarh: 'Chhattisgarh', 'dadra-nagar-haveli': 'Dadra and Nagar Haveli (as reported)',
  delhi: 'Delhi', goa: 'Goa', gujarat: 'Gujarat', haryana: 'Haryana', 'himachal-pradesh': 'Himachal Pradesh',
  'jammu-kashmir': 'Jammu and Kashmir', jharkhand: 'Jharkhand', karnataka: 'Karnataka', kerala: 'Kerala',
  ladakh: 'Ladakh', lakshadweep: 'Lakshadweep', 'madhya-pradesh': 'Madhya Pradesh', maharashtra: 'Maharashtra',
  manipur: 'Manipur', meghalaya: 'Meghalaya', mizoram: 'Mizoram', nagaland: 'Nagaland', odisha: 'Odisha',
  puducherry: 'Puducherry', punjab: 'Punjab', rajasthan: 'Rajasthan', sikkim: 'Sikkim',
  'tamil-nadu': 'Tamil Nadu', telangana: 'Telangana', tripura: 'Tripura', uttarakhand: 'Uttarakhand',
  'uttar-pradesh': 'Uttar Pradesh', 'west-bengal': 'West Bengal',
};
export const STAGES = { all: 'All stages / unspecified', elementary: 'Elementary', secondary: 'Secondary', senior: 'Senior secondary' };
export const SUBJECTS = {
  all: 'All subjects / not reported', tamil: 'Tamil', english: 'English', mathematics: 'Mathematics',
  physics: 'Physics', chemistry: 'Chemistry', botany: 'Botany', zoology: 'Zoology', history: 'History',
  geography: 'Geography', economics: 'Economics', commerce: 'Commerce', 'political-science': 'Political science',
  'computer-instructor': 'Computer instructor', 'physical-director': 'Physical director',
};
export const METRICS = {
  vacant: 'Reported vacant posts', notified: 'Notified recruitment posts',
  sanctioned: 'Sanctioned posts', inPosition: 'Teachers in position',
};
export const REASONS = { stale: 'Outdated disclosure', missing: 'Missing data', conflict: 'Conflicting figures', correction: 'Other correction' };
export const SOURCES = [
  { id: 'niti-school-2026', schemaVersion: 1, version: 1, title: 'School Education System in India, Table 3.20',
    authority: 'NITI Aayog', jurisdiction: 'national', url: 'https://www.niti.gov.in/node/2288',
    publishedOn: '2026-05-07', verifiedOn: '2026-08-09', refreshDays: 180, status: 'reference',
    kind: 'research', note: 'PAB Minutes 2025–26. Research compilation; not a live vacancy register.' },
  { id: 'tn-trb-02-2025', schemaVersion: 1, version: 1, title: 'Notification 02/2025, section 3A',
    authority: 'Tamil Nadu Teachers Recruitment Board', jurisdiction: 'tamil-nadu',
    url: 'https://www.trb.tn.gov.in/admin/pdf/1660068677PG%20Notification%20final%2009.07.2025.pdf',
    publishedOn: '2025-07-10', verifiedOn: '2026-08-09', refreshDays: 90, status: 'reference',
    kind: 'notification', note: 'Directorate of School Education current notified posts only. Tentative at publication; not current vacancies.' },
  { id: 'moe-rsuq-376', schemaVersion: 1, version: 1, title: 'Rajya Sabha question 376, government schools annexure',
    authority: 'Ministry of Education', jurisdiction: 'national',
    url: 'https://www.education.gov.in/sites/upload_files/mhrd/files/parliament_annexure_en/RSUQ_376_en.pdf',
    publishedOn: '2025-12-03', verifiedOn: '2026-08-09', refreshDays: 180, status: 'reference',
    kind: 'parliament', note: 'Teachers in position by management. These counts do not establish vacancies.' },
];

// Transcribed from NITI Aayog Table 3.20. Null means not specified, never zero.
// The source uses the PAB 2025–26 cycle without a common exact as-of date.
const pab = [
  ['andaman-nicobar', 'none'], ['andhra-pradesh', null], ['arunachal-pradesh', [1254,564,140]],
  ['bihar',[208784,36035,33035]], ['chandigarh',null], ['chhattisgarh',null],
  ['dadra-nagar-haveli',[115,4]], ['delhi','none'], ['goa',[306,311,231]],
  ['haryana',[7626,4070,3847]], ['himachal-pradesh',[3654,565]], ['jammu-kashmir',null],
  ['jharkhand',[80341,18343,881]], ['karnataka',[29473,8690]], ['kerala','none'],
  ['lakshadweep',null], ['madhya-pradesh',[47122,2877,2020]], ['maharashtra',[8254,660,65]],
  ['meghalaya',[0,0,16]], ['mizoram',[122,9]], ['nagaland','none'], ['puducherry',null],
  ['punjab',[1546,961,3916]], ['rajasthan',[3856,1365,14949]], ['sikkim','none'],
  ['tamil-nadu',[170,4278,693]], ['telangana',null], ['tripura',[6006,843,1171]],
  ['uttarakhand',[3932,1737,1329]], ['west-bengal',[5530,33369,38899]],
];
const stages = ['elementary','secondary','senior'];
export const RECORDS = [
  ...pab.flatMap(([state, values]) => Array.isArray(values)
    ? values.map((count, i) => ({
      id: 'pab25-' + state + '-' + stages[i], schemaVersion: 1, version: 1,
      sourceId: 'niti-school-2026', state, district: '', management: 'government', department: 'school-education',
      stage: stages[i], subject: 'all', metric: 'vacant', count, status: 'reported',
      period: '2025-26', asOf: '', note: 'PAB cycle; exact snapshot date not specified.',
    }))
    : [{ id: 'pab25-' + state + '-all', schemaVersion: 1, version: 1, sourceId: 'niti-school-2026',
      state, district: '', management: 'government', department: 'school-education', stage: 'all', subject: 'all',
      metric: 'vacant', count: null, status: values === 'none' ? 'none-reported' : 'missing',
      period: '2025-26', asOf: '', note: values === 'none' ? 'Source says no vacancy reported.' : 'Source does not specify a count.' }]),
  ...Object.entries({ tamil:185, english:171, mathematics:205, physics:207, chemistry:195, botany:126,
    zoology:115, history:57, geography:9, economics:137, commerce:149, 'political-science':6,
    'computer-instructor':50, 'physical-director':87 }).map(([subject, count]) => ({
      id: 'tn-trb25-' + subject, schemaVersion: 1, version: 1, sourceId: 'tn-trb-02-2025',
      state: 'tamil-nadu', district: '', management: 'government', department: 'school-education',
      stage: 'senior', subject, metric: 'notified', count, status: 'reported',
      period: '2025', asOf: '2025-07-10', note: 'Directorate of School Education current posts at notification date, excluding backlog.',
    })),
  ...Object.entries({ 'andhra-pradesh':194297, bihar:522200, 'arunachal-pradesh':16458, assam:218363,
    maharashtra:231247 }).map(([state, count]) => ({
      id: 'udise24-' + state, schemaVersion: 1, version: 1, sourceId: 'moe-rsuq-376', state,
      district: '', management: 'government', department: 'school-education', stage: 'all', subject: 'all',
      metric: 'inPosition', count, status: count === null ? 'missing' : 'reported', period: '2024-25',
      asOf: '', note: 'Selected rows from the parliamentary annexure; no subject breakdown.',
    })),
];
