import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';

// Public source catalogue for the focused #3790 guide. Unknown dates stay null.
export const GUIDE_SOURCES = {
  act: { title: 'Legal Services Authorities Act, 1987', authority: 'India Code',
    url: 'https://upload.indiacode.nic.in/showfile?actid=AC_CEN_3_46_00003_198739_1517807322718&filename=a1987-39.pdf&type=actfile',
    date: '1987-10-11', checked: '2026-07-30' },
  nalsa: { title: 'Legal aid and application guidance', authority: 'NALSA',
    url: 'https://nalsa.gov.in/legal-aid/', date: null, checked: '2026-07-30' },
  faq: { title: 'Legal aid FAQs and grievance guidance', authority: 'NALSA',
    url: 'https://nalsa.gov.in/faqs/', date: null, checked: '2026-07-30' },
  directory: { title: 'National and state authority directory', authority: 'NALSA',
    url: 'https://nalsa.gov.in/directory/', date: null, checked: '2026-07-30' },
  online: { title: 'Legal Services Management System', authority: 'NALSA',
    url: 'https://scourtapp.nic.in/LSMS_New/index.php', date: null, checked: '2026-07-30' },
  supreme: { title: 'Supreme Court Legal Services Committee contact', authority: 'SCLSC',
    url: 'https://sclsc.gov.in/Contact-Us', date: null, checked: '2026-07-30' },
  delhi: { title: 'Delhi legal services directory', authority: 'Delhi SLSA',
    url: 'https://delhi.nalsa.gov.in/directory/', date: null, checked: '2026-07-30' },
  karnataka: { title: 'Karnataka district directory', authority: 'Karnataka SLSA',
    url: 'https://karnataka.nalsa.gov.in/district-legal-services-authority/', date: null, checked: '2026-07-30' },
  tamilnadu: { title: 'Tamil Nadu contact page', authority: 'Tamil Nadu SLSA',
    url: 'https://tamilnadu.nalsa.gov.in/contact-us/', date: null, checked: '2026-07-30' },
  maharashtra: { title: 'Maharashtra contact page', authority: 'Maharashtra SLSA',
    url: 'https://maharashtra.nalsa.gov.in/contact-us/', date: null, checked: '2026-07-30' },
};

// The district names below are listed in the linked official directories.
// A directory link is not a determination of court jurisdiction.
export const GUIDE_OFFICES = {
  Delhi: { source: 'delhi', districts: { East: '22101336', West: '23968052', North: '27557310', South: '29562440', Shahdara: '22101456' } },
  Karnataka: { source: 'karnataka', districts: { 'Bengaluru Urban': '080-22215143', 'Bengaluru Rural': '080-22222919', Mysuru: '0821-2330040', Belagavi: '0831-2423216' } },
  'Tamil Nadu': { source: 'tamilnadu', districts: {}, phone: '044-25342441' },
  Maharashtra: { source: 'maharashtra', districts: {}, phone: '022-22691395' },
};

export const CATEGORY_SECTIONS = [
  ['a', 'scst'], ['b', 'trafficking'], ['c', 'womenChildren'], ['d', 'disability'],
  ['e', 'disaster'], ['f', 'workman'], ['g', 'custody'], ['h', 'income'],
];
export const TIMELINE_TYPES = ['applied', 'acknowledged', 'counsel', 'hearing', 'concern', 'other'];

export function findLegalAidRoute({ state = '', district = '', level = 'district' } = {}) {
  if (!state) return { kind: 'empty', source: 'nalsa' };
  if (!INDIAN_STATES_AND_UTS.includes(state)) return { kind: 'confirm', source: 'directory' };
  const office = Object.hasOwn(GUIDE_OFFICES, state) ? GUIDE_OFFICES[state] : null;
  if (level === 'supreme') return { kind: level, source: 'supreme' };
  if (level === 'high') return { kind: level, source: office?.source || 'directory' };
  if (level === 'taluk') return { kind: 'taluk', source: office?.source || 'directory' };
  if (!['district', 'state'].includes(level)) return { kind: 'confirm', source: 'directory' };
  if (!office) return { kind: 'confirm', source: 'directory' };
  const listed = level === 'district' && Object.hasOwn(office.districts, district);
  return { kind: listed ? 'districtListed' : 'stateContact', source: office.source,
    district: listed ? district : null, phone: listed ? office.districts[district] : office.phone || null };
}

export function validGuideDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

export function addGuideEvent(events, type, date) {
  if (!TIMELINE_TYPES.includes(type) || !validGuideDate(date)) return { ok: false };
  if (events.some(e => e.type === type && e.date === date)) return { ok: false };
  return { ok: true, events: [...events, { type, date }].sort((a, b) => a.date.localeCompare(b.date)) };
}

export function exportGuideTimeline(events) {
  const labels = { applied: 'Application made', acknowledged: 'Acknowledgement received',
    counsel: 'Counsel assigned', hearing: 'Hearing update', concern: 'Service concern raised', other: 'Other update' };
  return ['Private legal-aid timeline — user recorded, not authority-confirmed',
    ...events.map(e => e.date + ' · ' + (labels[e.type] || 'Unknown update')), 'No application was submitted by this guide.'].join('\n');
}
