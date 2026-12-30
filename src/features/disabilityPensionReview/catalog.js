import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions.js';
import { parseDay } from '../../services/issue2356ScholarshipAlertService.js';

export const STATES = INDIAN_STATES_AND_UTS;
export const DISTRICTS = Object.freeze(['Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Kollam',
  'Kottayam', 'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta', 'Thiruvananthapuram', 'Thrissur', 'Wayanad']);
export const CHECKED = '2026-12-29';
export const STALE_DAYS = 90;
const HOSTS = ['lsgkerala.gov.in', 'principaldirectorate.lsgkerala.gov.in'];

// State-wide procedural references, not individual notices or appointments.
export const RECORDS = Object.freeze([
  { id: 'kerala-pension-list-appeal', version: 1, previous: null, state: 'Kerala', jurisdiction: 'Kerala',
    kind: 'beneficiary-list', title: 'Disability pension beneficiary-list appeal',
    authority: 'Kerala Local Self Government Department',
    guidance: 'The department identifies the concerned district collector for appeals against the beneficiary list. Check the actual notice for the applicable procedure.',
    source: { title: 'Indira Gandhi National Disabled Pension Scheme', url: 'https://lsgkerala.gov.in/en/welfarepension/ipcp',
      published: null, effective: null, checked: CHECKED } },
  { id: 'kerala-pension-service-appeal', version: 1, previous: null, state: 'Kerala', jurisdiction: 'Kerala',
    kind: 'service-delivery', title: 'Disability pension service appeal',
    authority: 'Government of Kerala · Local Self Government Department',
    guidance: 'The published service schedule lists the Deputy Director, Office of the District Joint Director LSGD, as the first appellate authority for disability pension service delivery. Confirm which route applies to your notice.',
    source: { title: 'Kerala Gazette 2573 · service schedule, section 4.3',
      url: 'https://principaldirectorate.lsgkerala.gov.in/sites/default/files/2024-08/RTS_LSGD_2024_August.pdf#page=53',
      published: '2024-08-07', effective: null, checked: CHECKED } },
]);

export function sourceUrl(source) {
  try {
    const url = new URL(source.url);
    return url.protocol === 'https:' && HOSTS.includes(url.hostname) && !url.username && !url.password &&
      !url.port && !url.search ? url.href : '';
  } catch { return ''; }
}

export function validRecord(r, day = CHECKED) {
  const s = r?.source;
  return !!r && typeof r.id === 'string' && /^[a-z][a-z0-9-]{2,79}$/.test(r.id) && Number.isSafeInteger(r.version) && r.version > 0 &&
    (r.version === 1 ? r.previous === null : typeof r.previous === 'string' && r.previous !== r.id) &&
    r.state === 'Kerala' && r.jurisdiction === 'Kerala' && ['beneficiary-list', 'service-delivery'].includes(r.kind) &&
    [r.title, r.authority, r.guidance, s?.title].every(v => typeof v === 'string' && v.trim() && v.length <= 500) &&
    !!sourceUrl(s) && !!parseDay(s.checked) && s.checked <= day &&
    (s.published === null || (!!parseDay(s.published) && s.published <= s.checked)) &&
    (s.effective === null || !!parseDay(s.effective));
}

export function indexRecords(records, day = CHECKED) {
  const ids = new Map();
  const groups = new Map();
  for (const r of records) {
    ids.set(r?.id, (ids.get(r?.id) || 0) + 1);
    const key = `${r?.state}/${r?.kind}`;
    groups.set(key, [...(groups.get(key) || []), r]);
  }
  return [...groups.values()].flatMap(group => {
    const ordered = [...group].sort((a, b) => a?.version - b?.version);
    const valid = ordered.every((r, i) => validRecord(r, day) && ids.get(r.id) === 1 && r.version === i + 1 &&
      (i === 0 || (r.previous === ordered[i - 1].id && r.source.checked >= ordered[i - 1].source.checked)));
    return valid ? ordered : [];
  });
}

export function freshness(checked, day) {
  if (!parseDay(checked) || !parseDay(day) || checked > day) return 'unverified';
  return (Date.parse(day) - Date.parse(checked)) / 86400000 > STALE_DAYS ? 'stale' : 'checked';
}

export function findRecords(records, { state, district, query = '', kind = '' }) {
  if (state !== 'Kerala' || !DISTRICTS.includes(district)) return [];
  const q = query.trim().toLowerCase();
  return records.filter(r => !records.some(next => next.previous === r.id) && r.state === state && r.jurisdiction === state && (!kind || r.kind === kind) &&
    [r.title, r.authority, r.kind, r.guidance].join(' ').toLowerCase().includes(q))
    .sort((a, b) => a.title.localeCompare(b.title) || b.version - a.version || a.id.localeCompare(b.id));
}
