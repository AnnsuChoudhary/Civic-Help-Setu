import { parseDay } from '../../services/issue2356ScholarshipAlertService.js';

export const CHECKED = '2026-12-29';
export const REVIEW_DAYS = 90;
export const CITIES = Object.freeze([
  { id: 'mumbai', label: 'Mumbai', state: 'Maharashtra', district: 'Mumbai City and Mumbai Suburban · city-wide records',
    wards: ['A', 'B', 'C', 'D', 'E', 'F North', 'F South', 'G North', 'G South', 'H East', 'H West', 'K East', 'K West', 'L', 'M East', 'M West', 'N', 'P North', 'P South', 'R Central', 'R North', 'R South', 'S', 'T'] },
  { id: 'delhi', label: 'Delhi', state: 'Delhi', district: 'NCT-wide plan · districts not indexed', wards: [] },
]);
const mumbai = { title: 'BMC Environment Status Report 2025–26', authority: 'Brihanmumbai Municipal Corporation',
  url: 'https://www.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Environment/Docs/BMC%20ENGLISH%20ESR%202025-26.pdf',
  published: null, effective: null, checked: CHECKED };
const delhi = { title: 'Delhi Air Pollution Mitigation Plan 2025', authority: 'Government of NCT of Delhi · Department of Environment',
  url: 'https://environment.delhi.gov.in/sites/default/files/environment/circulars-orders/air_pollution_mitigation_plan.pdf',
  published: '2025-06-16', effective: null, checked: CHECKED };

// City-level statements from published documents. No ward completion is inferred.
export const RECORDS = Object.freeze([
  { id: 'mumbai-ward-inspections', series: 'mumbai-ward-inspections', city: 'mumbai', state: 'Maharashtra', jurisdiction: 'Maharashtra', version: 1, previous: null,
    category: 'construction', title: 'Ward construction inspections', owner: 'Assistant Commissioners of respective wards',
    scope: 'City-wide coordination; individual ward results not published here', locator: 'Report page 96, strict implementation', source: mumbai,
    statement: 'The report describes ward-level teams carrying out construction-site inspections.' },
  { id: 'mumbai-roads-traffic', series: 'mumbai-roads-traffic', city: 'mumbai', state: 'Maharashtra', jurisdiction: 'Maharashtra', version: 1, previous: null,
    category: 'roads', title: 'Roads and traffic implementation', owner: 'Chief Engineer (Roads and Traffic)',
    scope: 'City-wide stakeholder; ward assignment not specified', locator: 'Report page 94, implementation stakeholders', source: mumbai,
    statement: 'The report lists the roads and traffic department among plan implementation stakeholders.' },
  { id: 'mumbai-waste-management', series: 'mumbai-waste-management', city: 'mumbai', state: 'Maharashtra', jurisdiction: 'Maharashtra', version: 1, previous: null,
    category: 'waste', title: 'Solid waste management coordination', owner: 'Chief Engineer (Solid Waste Management)',
    scope: 'City-wide stakeholder; ward assignment not specified', locator: 'Report page 94, implementation stakeholders', source: mumbai,
    statement: 'The report lists solid waste management among plan implementation stakeholders.' },
  { id: 'mumbai-monitoring', series: 'mumbai-monitoring', city: 'mumbai', state: 'Maharashtra', jurisdiction: 'Maharashtra', version: 1, previous: null,
    category: 'monitoring', title: 'Monitoring information', owner: 'BMC Environment and Climate Change Department · coordinator',
    scope: 'City-wide coordination; no ward outcome established', locator: 'Report pages 94 and 98, coordination and monitoring', source: mumbai,
    statement: 'The report describes environment department coordination and points to CPCB for station AQI.' },
  { id: 'delhi-road-dust', series: 'delhi-road-dust', city: 'delhi', state: 'Delhi', jurisdiction: 'Delhi', version: 1, previous: null,
    category: 'roads', title: 'Road dust and road repair planning', owner: null,
    scope: 'Delhi plan; individual district and ward ownership not specified here', locator: 'Plan page 1, mitigation of dust pollution', source: delhi,
    statement: 'The 2025 plan describes road surveys, planning and repair for dust control.' },
  { id: 'delhi-construction-waste', series: 'delhi-construction-waste', city: 'delhi', state: 'Delhi', jurisdiction: 'Delhi', version: 1, previous: null,
    category: 'waste', title: 'Construction and demolition waste', owner: null,
    scope: 'Delhi plan; confirm the responsible agency for the location', locator: 'Plan page 2, construction and demolition waste', source: delhi,
    statement: 'The plan includes measures for construction and demolition waste management.' },
]);

const HOSTS = { mumbai: 'www.mcgm.gov.in', delhi: 'environment.delhi.gov.in' };
const CATEGORIES = ['construction', 'roads', 'waste', 'monitoring'];
export function validRecord(r, day = CHECKED) {
  const city = CITIES.find(c => c.id === r?.city), s = r?.source;
  let url; try { url = new URL(s?.url); } catch { return false; }
  const text = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 500;
  return !!city && r.state === city.state && r.jurisdiction === city.state && typeof r.id === 'string' && typeof r.series === 'string' &&
    /^[a-z][a-z0-9-]{2,79}$/.test(r.id) && /^[a-z][a-z0-9-]{2,79}$/.test(r.series) &&
    Number.isSafeInteger(r.version) && r.version > 0 && (r.version === 1 ? r.previous === null : typeof r.previous === 'string' && r.previous !== r.id) &&
    CATEGORIES.includes(r.category) && [r.title, r.scope, r.locator, r.statement, s?.title, s?.authority].every(text) &&
    (r.owner === null || text(r.owner)) && url.protocol === 'https:' && url.hostname === HOSTS[r.city] && !url.username && !url.password && !url.port && !url.search &&
    !!parseDay(s.checked) && !!parseDay(day) && s.checked <= day && (s.published === null || (!!parseDay(s.published) && s.published <= s.checked)) &&
    (s.effective === null || !!parseDay(s.effective));
}
export function assessSource(record, day, review) {
  if (!record || !validRecord(record, day)) return 'unavailable';
  if (review?.publication === 'withheld' || review?.pending?.some(r => ['broken', 'changed', 'conflict'].includes(r))) return 'conflicting';
  const checked = review?.checked || record.source.checked;
  if (!parseDay(checked) || checked > day) return 'unavailable';
  return (Date.parse(day) - Date.parse(checked)) / 86400000 > REVIEW_DAYS ? 'stale' : 'dated';
}
// Reject duplicate IDs and broken version chains rather than choosing a winner.
export function ingest(rows, day = CHECKED) {
  const counts = new Map(), groups = new Map(), topics = new Map();
  for (const r of rows) {
    counts.set(r?.id, (counts.get(r?.id) || 0) + 1);
    const key = r?.series || r?.id;
    groups.set(key, [...(groups.get(key) || []), r]);
    const topic = [r?.city, r?.category, String(r?.title || '').trim().toLowerCase()].join('|');
    topics.set(topic, new Set([...(topics.get(topic) || []), key]));
  }
  const records = [], rejected = [];
  for (const group of groups.values()) {
    const ordered = [...group].sort((a, b) => a?.version - b?.version);
    const ok = ordered.every((r, i) => validRecord(r, day) && counts.get(r.id) === 1 &&
      topics.get([r.city, r.category, r.title.trim().toLowerCase()].join('|'))?.size === 1 && r.version === i + 1 &&
      (i === 0 || (r.previous === ordered[i - 1].id && r.city === ordered[i - 1].city && r.category === ordered[i - 1].category && r.source.checked >= ordered[i - 1].source.checked)));
    if (ok) records.push(...ordered); else rejected.push(...group);
  }
  return { records, rejected };
}
export function searchRecords(records, { city = '', category = '', query = '' } = {}) {
  const q = String(query).trim().toLowerCase();
  return records.filter(r => !records.some(n => n.previous === r.id) && (!city || r.city === city) && (!category || r.category === category) &&
    [r.title, r.owner || '', r.category, r.source.title, CITIES.find(c => c.id === r.city)?.label].join(' ').toLowerCase().includes(q))
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}
