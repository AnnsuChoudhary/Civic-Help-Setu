import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions.js';
import { parseDay } from '../../services/issue2356ScholarshipAlertService.js';

export const STATES = INDIAN_STATES_AND_UTS;
export const CHECKED = '2026-12-29';
export const REVIEW_DAYS = 90;
// These are indexed district choices, not an exhaustive list of districts.
export const DISTRICTS = Object.freeze({ Maharashtra: ['Gadchiroli', 'Nagpur', 'Nandurbar', 'Pune'],
  Odisha: ['Koraput', 'Malkangiri', 'Mayurbhanj', 'Puri'] });
const HOSTS = ['tribal.nic.in', 'tribal.maharashtra.gov.in', 'plan.maharashtra.gov.in', 'odisha.gov.in'];
const central = { title: 'Ministry of Tribal Affairs · FRA Act, Rules and Guidelines',
  url: 'https://tribal.nic.in/downloads/acts-and-rules/FRARulesBook.pdf', published: null, effective: null, checked: CHECKED };
export const RECORDS = Object.freeze([
  { id: 'fra-submission', series: 'submission', version: 1, previous: null, state: 'India', jurisdiction: 'India', kind: 'submission',
    authority: 'Ministry of Tribal Affairs', source: { ...central, locator: 'Rule 11 and Annexure I' },
    guidance: 'The Gram Sabha initiates the process with the Forest Rights Committee. Rule 11 describes written acknowledgement of received claims. Forms A, B and C cover different claim types.' },
  { id: 'fra-evidence', series: 'evidence', version: 1, previous: null, state: 'India', jurisdiction: 'India', kind: 'evidence',
    authority: 'Ministry of Tribal Affairs', source: { ...central, locator: 'Rules 12A and 13' },
    guidance: 'Rule 13 describes several kinds of evidence. Rule 12A addresses incomplete recommendations and says committees must not insist on a particular form of documentary evidence. Ask for written reasons and clarification of any gap.' },
  { id: 'fra-appeal', series: 'appeal', version: 1, previous: null, state: 'India', jurisdiction: 'India', kind: 'appeal',
    authority: 'Ministry of Tribal Affairs', source: { ...central, locator: 'Act section 6; Rules 12A, 14 and 15' },
    guidance: 'Section 6 describes a petition from a Gram Sabha resolution to the Sub-Divisional Level Committee and from its decision to the District Level Committee. The Act refers to sixty days from the resolution or decision. Confirm the relevant dates and procedure promptly with the authority or legal aid.' },
  { id: 'mh-scheduled-appeal', series: 'mh-scheduled-appeal', version: 1, previous: null, state: 'Maharashtra', jurisdiction: 'Maharashtra Scheduled Areas', kind: 'state-exception',
    authority: 'Governor of Maharashtra · published assessment', source: { title: 'Maharashtra Governor’s assessment · Scheduled Area appeal',
      url: 'https://tribal.maharashtra.gov.in/Site/Upload/GR/Administrative%20Report%2020-21%20Final%2017092024.pdf#page=3',
      published: null, effective: null, checked: CHECKED, locator: '2020–21 assessment, notification of 18 May 2020 and corrigendum of 2 June 2020' },
    guidance: 'A Maharashtra notification described an appeal to a Divisional Level Committee for District Level Committee orders in Scheduled Areas. Confirm Scheduled Area coverage, the current notification and any corrigenda before relying on this route.' },
  { id: 'mh-district-directory', series: 'mh-directory', version: 1, previous: null, state: 'Maharashtra', jurisdiction: 'Maharashtra', kind: 'directory',
    authority: 'Government of Maharashtra Planning Department', source: { title: 'Maharashtra district directory',
      url: 'https://plan.maharashtra.gov.in/en/36-districts/', published: null, effective: null, checked: CHECKED, locator: 'District wise scheme' },
    guidance: 'Use the district directory to locate the relevant district administration. It does not establish a district-specific claim rule or Scheduled Area status.' },
  { id: 'od-district-directory', series: 'od-directory', version: 1, previous: null, state: 'Odisha', jurisdiction: 'Odisha', kind: 'directory',
    authority: 'Government of Odisha', source: { title: 'Odisha district directory',
      url: 'https://odisha.gov.in/en/about-us/districts', published: null, effective: null, checked: CHECKED, locator: 'District list' },
    guidance: 'Use the district directory to locate the relevant district administration. Confirm the notified local FRA procedure with the responsible office.' },
]);

export function officialUrl(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && HOSTS.includes(url.hostname) && !url.port && !url.username && !url.password && !url.search ? url.href : '';
  } catch { return ''; }
}

export function freshness(checked, day) {
  if (!parseDay(checked) || !parseDay(day) || checked > day) return 'unverified';
  return (Date.parse(day) - Date.parse(checked)) / 86400000 > REVIEW_DAYS ? 'stale' : 'checked';
}

export function validRecord(r, day = CHECKED) {
  const s = r?.source;
  const url = officialUrl(s?.url);
  const host = url ? new URL(url).hostname : '';
  const expectedHost = r?.state === 'India' ? 'tribal.nic.in' : r?.kind === 'state-exception' ? 'tribal.maharashtra.gov.in' :
    r?.state === 'Maharashtra' ? 'plan.maharashtra.gov.in' : r?.state === 'Odisha' ? 'odisha.gov.in' : '';
  const label = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 650;
  const id = v => typeof v === 'string' && /^[a-z][a-z0-9-]{2,79}$/.test(v);
  return !!r && id(r.id) && id(r.series) && Number.isSafeInteger(r.version) && r.version > 0 &&
    (r.version === 1 ? r.previous === null : id(r.previous) && r.previous !== r.id) &&
    ['India', 'Maharashtra', 'Odisha'].includes(r.state) &&
    r.jurisdiction === (r.kind === 'state-exception' ? 'Maharashtra Scheduled Areas' : r.state) &&
    ['submission', 'evidence', 'appeal', 'state-exception', 'directory'].includes(r.kind) &&
    (r.kind !== 'state-exception' || r.state === 'Maharashtra') &&
    [r.authority, r.guidance, s?.title, s?.locator].every(label) && !!host && host === expectedHost &&
    freshness(s?.checked, day) !== 'unverified' &&
    (s.published === null || (!!parseDay(s.published) && s.published <= s.checked)) &&
    (s.effective === null || !!parseDay(s.effective));
}

// Reject an entire series when a version or identifier is ambiguous.
export function indexRecords(records, day = CHECKED) {
  const ids = new Map(), series = new Map();
  for (const r of records) {
    ids.set(r?.id, (ids.get(r?.id) || 0) + 1);
    series.set(r?.series, [...(series.get(r?.series) || []), r]);
  }
  return [...series.values()].flatMap(group => {
    const ordered = [...group].sort((a, b) => a?.version - b?.version);
    return ordered.every((r, i) => validRecord(r, day) && ids.get(r.id) === 1 && r.version === i + 1 &&
      (i === 0 || (r.previous === ordered[i - 1].id && r.state === ordered[i - 1].state &&
        r.jurisdiction === ordered[i - 1].jurisdiction && r.kind === ordered[i - 1].kind && r.source.checked >= ordered[i - 1].source.checked))) ? ordered : [];
  });
}

export function selectRecords(records, { state, district, scheduled = 'unknown', query = '', kind = '' }) {
  if (!STATES.includes(state) || !district || !(DISTRICTS[state] || []).includes(district) && district !== 'other') return [];
  const q = String(query).trim().toLowerCase();
  return records.filter(r => !records.some(n => n.previous === r.id) && (r.state === 'India' || r.state === state) &&
    (r.kind !== 'state-exception' || scheduled !== 'no') && (!kind || r.kind === kind) &&
    [r.guidance, r.kind, r.authority, r.source.title, r.source.locator].join(' ').toLowerCase().includes(q))
    .sort((a, b) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id));
}
