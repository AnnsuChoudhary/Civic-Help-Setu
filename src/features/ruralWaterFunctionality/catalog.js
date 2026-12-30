import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions.js';
import { istDay, parseDay } from '../../services/issue2356ScholarshipAlertService.js';

export const STATES = INDIAN_STATES_AND_UTS;
// Indexed examples only. Other districts require local confirmation.
export const DISTRICTS = Object.freeze({ 'Uttar Pradesh': ['Fatehpur', 'Sitapur', 'Kanpur Nagar'], Karnataka: ['Mysuru', 'Kolar', 'Bengaluru Rural'] });
export const CHECKED = '2026-12-29T04:48:02Z';
export const STALE_DAYS = 90;
const national = { title: 'Jal Jeevan Mission 2.0 operational guidelines', authority: 'Department of Drinking Water and Sanitation',
  url: 'https://jaljeevanmission.gov.in/sites/default/files/guideline/Operational-Guidelines-JJM-2.pdf', published: null, checked: CHECKED };
const assessment = { title: 'JJM Functionality Assessment 2024 report index', authority: 'Jal Jeevan Mission',
  url: 'https://jaljeevanmission.gov.in/functionality-report-2024', published: null, checked: CHECKED };
const karnatakaAssessment = { title: 'Karnataka FHTC Functionality Assessment 2024', authority: 'Jal Jeevan Mission',
  url: 'https://jaljeevanmission.gov.in/sites/default/files/2025-12/FHTC_Karnataka_State%20Report.pdf', published: null, checked: CHECKED };
export const RECORDS = Object.freeze([
  { id: 'jjm-village-maintenance', series: 'village-maintenance', version: 1, previous: null, state: 'India', district: null, kind: 'maintenance',
    status: 'published', title: 'Village operation and maintenance', source: national, locator: 'Section on Gram Panchayat and VWSC responsibilities',
    guidance: 'The guidelines describe Gram Panchayat and Village Water and Sanitation Committee roles in in-village water service. Confirm the local arrangement with the Panchayat.' },
  { id: 'jjm-assessment-review', series: 'assessment-review', version: 1, previous: null, state: 'India', district: null, kind: 'assessment',
    status: 'published', title: 'Village assessment and district review', source: national, locator: 'Section 3.6.1, Jal Seva Aankalan',
    guidance: 'The guidelines describe community assessment, Gram Sabha validation and district technical review. This guide cannot validate an assessment.' },
  { id: 'jjm-state-escalation', series: 'state-escalation', version: 1, previous: null, state: 'India', district: null, kind: 'escalation',
    status: 'published', title: 'District and state follow-up', source: national, locator: 'Section 3.6.1, evaluation and improvement flow',
    guidance: 'The guidelines describe district technical review and district and state improvement planning. Ask the local water department which repair channel applies.' },
  { id: 'jjm-2024-assessment', series: 'assessment-2024', version: 1, previous: null, state: 'India', district: null, kind: 'assessment',
    status: 'historical', title: '2024 functionality assessment reports', source: assessment, locator: 'State and district report index',
    guidance: 'The 2024 assessment index links historical reports. A sampled assessment does not establish whether a particular village supply is working today.' },
  { id: 'up-jjm-grievance', series: 'up-grievance', version: 1, previous: null, state: 'Uttar Pradesh', district: null, kind: 'escalation',
    status: 'published', title: 'Uttar Pradesh JJM grievance entry', source: { title: 'JJM Uttar Pradesh citizen portal', authority: 'Government of Uttar Pradesh · JJM',
      url: 'https://jjm.up.gov.in/site/home', published: null, checked: CHECKED }, locator: 'Grievance portal section on the home page',
    guidance: 'The state home page directs residents to its grievance channel. Check the current instructions there before contacting it. No complaint is filed here.' },
  { id: 'karnataka-jjm-assessment', series: 'karnataka-assessment', version: 1, previous: null, state: 'Karnataka', district: null, kind: 'assessment',
    status: 'historical', title: 'Karnataka 2024 assessment index', source: assessment, locator: 'Karnataka row in the 2024 report index',
    guidance: 'The national index lists a Karnataka report for 2024. Ask the local Panchayat or state rural water department for a current village record.' },
  ...['Kolar', 'Mysuru'].map(district => ({ id: `karnataka-${district.toLowerCase()}-assessment`, series: `karnataka-${district.toLowerCase()}-assessment`,
    version: 1, previous: null, state: 'Karnataka', district, kind: 'assessment', status: 'historical',
    title: `${district} 2024 functionality assessment`, source: karnatakaAssessment,
    locator: 'Section 5.2.6, district availability of functional household tap connections, pages 29–30',
    guidance: `The 2024 report includes a district-level functionality result for ${district}. This historical assessment does not establish current village supply status.` })),
]);
const HOSTS = { India: ['jaljeevanmission.gov.in'], 'Uttar Pradesh': ['jjm.up.gov.in'], Karnataka: ['jaljeevanmission.gov.in'] };
export function validRecord(r, today = istDay(new Date())) {
  if (!r || typeof r.id !== 'string' || !/^[a-z][a-z0-9-]{2,79}$/.test(r.id) || typeof r.series !== 'string' || !/^[a-z][a-z0-9-]{2,79}$/.test(r.series) ||
      !Object.hasOwn(HOSTS, r.state) || !['maintenance', 'assessment', 'escalation'].includes(r.kind) ||
      !['published', 'historical', 'superseded', 'withdrawn', 'conflicting', 'incomplete'].includes(r.status) ||
      !Number.isSafeInteger(r.version) || r.version < 1 || (r.version === 1 ? r.previous !== null : typeof r.previous !== 'string' || r.previous === r.id) ||
      (r.district !== null && !(DISTRICTS[r.state] || []).includes(r.district))) return false;
  const s = r.source;
  const text = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 650;
  let url; try { url = new URL(s?.url); } catch { return false; }
  return [r.title, r.guidance, r.locator, s?.title, s?.authority].every(text) && url.protocol === 'https:' && HOSTS[r.state].includes(url.hostname) &&
    !url.username && !url.password && !url.port && !url.search && typeof s.checked === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s.checked) &&
    !Number.isNaN(Date.parse(s.checked)) && new Date(s.checked).toISOString().replace('.000Z', 'Z') === s.checked &&
    !!parseDay(today) && s.checked.slice(0, 10) <= today && (s.published === null || (!!parseDay(s.published) && s.published <= s.checked.slice(0, 10)));
}
export function indexRecords(rows, today = istDay(new Date())) {
  const ids = new Map(), groups = new Map();
  for (const r of rows) { ids.set(r?.id, (ids.get(r?.id) || 0) + 1); groups.set(r?.series, [...(groups.get(r?.series) || []), r]); }
  const records = [], rejected = [];
  for (const group of groups.values()) {
    const ordered = [...group].sort((a, b) => a?.version - b?.version);
    if (ordered.every((r, i) => validRecord(r, today) && ids.get(r.id) === 1 && r.version === i + 1 &&
      (!i || (r.previous === ordered[i - 1].id && r.state === ordered[i - 1].state && r.district === ordered[i - 1].district && r.source.checked >= ordered[i - 1].source.checked)))) records.push(...ordered);
    else rejected.push(...group);
  }
  return { records, rejected };
}
export function sourceHealth(record, today, review) {
  if (!validRecord(record, today)) return 'incomplete';
  if (review?.publication === 'withheld' || review?.pending?.some(x => ['broken', 'changed', 'conflict'].includes(x))) return 'conflicting';
  if (!['published', 'historical'].includes(record.status)) return record.status;
  const checked = review?.checked || record.source.checked.slice(0, 10);
  if (!parseDay(checked) || checked > today) return 'incomplete';
  return (Date.parse(today) - Date.parse(checked)) / 86400000 > STALE_DAYS ? 'stale' : record.status === 'historical' ? 'historical' : 'dated';
}
export function searchRecords(records, { state = '', district = '', kind = '', query = '', sort = 'title', page = 1, size = 4 } = {}) {
  const q = String(query).trim().toLowerCase();
  const matches = records.filter(r => !records.some(n => n.previous === r.id) && (r.state === 'India' || (!!state && r.state === state)) &&
    (!r.district || r.district === district) && (!kind || r.kind === kind) && [r.title, r.guidance, r.source.authority, r.kind].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (sort === 'checked' ? b.source.checked.localeCompare(a.source.checked) : a.title.localeCompare(b.title)) || a.id.localeCompare(b.id));
  const limit = Number.isSafeInteger(size) && size > 0 && size <= 50 ? size : 4;
  const pages = Math.max(1, Math.ceil(matches.length / limit));
  const current = Number.isSafeInteger(page) ? Math.min(pages, Math.max(1, page)) : 1;
  return { rows: matches.slice((current - 1) * limit, current * limit), total: matches.length, page: current, pages };
}
export function validDistrict(state, district) { return (DISTRICTS[state] || []).includes(district) || district === 'unknown'; }
