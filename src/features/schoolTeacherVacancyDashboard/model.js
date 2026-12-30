import { METRICS, SOURCES, STAGES, STATES, SUBJECTS } from './catalog.js';

export const RECORD_STATUSES = ['reported', 'missing', 'none-reported', 'conflicting', 'unavailable', 'retired'];
export const SOURCE_STATUSES = ['reference', 'unverified', 'conflicting', 'unavailable', 'retired'];
export const CHECKS = {
  scope: 'Check the jurisdiction and school stage',
  period: 'Check the reporting period and source date',
  subject: 'Check whether a subject breakdown is published',
  correction: 'Review the authority’s correction channel',
};
export const EMPTY_FILTERS = { query: '', state: '', stage: '', subject: '', metric: '', period: '' };
const has = (obj, key) => typeof key === 'string' && Object.hasOwn(obj, key);
const id = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value);
export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
export function officialUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      !url.search && !url.hash && /(?:^|\.)(?:gov\.in|nic\.in)$/.test(url.hostname);
  } catch { return false; }
}
const text = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 180 &&
  !/[<>\n\r]|\b\S+@\S+\b|\d{7,}/.test(value);
export function validateSource(s) {
  const errors = [];
  if (!s || typeof s !== 'object') return ['Invalid source'];
  if (!id(s.id) || s.schemaVersion !== 1 || !Number.isSafeInteger(s.version) || s.version < 1) errors.push('Invalid source identity or version');
  if (!text(s.title) || !text(s.authority) || !text(s.note)) errors.push('Invalid source description');
  if (!(s.jurisdiction === 'national' || has(STATES, s.jurisdiction))) errors.push('Invalid jurisdiction');
  if (!officialUrl(s.url)) errors.push('Official HTTPS source required');
  if (!validDate(s.publishedOn) || !validDate(s.verifiedOn) || s.publishedOn > s.verifiedOn) errors.push('Invalid source dates');
  if (!Number.isInteger(s.refreshDays) || s.refreshDays < 1 || s.refreshDays > 365 ||
      !SOURCE_STATUSES.includes(s.status) || !['research','notification','parliament','disclosure'].includes(s.kind)) errors.push('Invalid source policy');
  return errors;
}
export function validateRecord(r, sources = SOURCES) {
  if (!r || typeof r !== 'object') return ['Invalid record'];
  const errors = [];
  if (!id(r.id) || r.schemaVersion !== 1 || !Number.isSafeInteger(r.version) || r.version < 1) errors.push('Invalid record identity or version');
  const source = sources.find(s => s.id === r.sourceId);
  if (!source || validateSource(source).length || (source.jurisdiction !== 'national' && source.jurisdiction !== r.state)) errors.push('Source jurisdiction mismatch or missing source');
  if (!has(STATES, r.state) || typeof r.district !== 'string' || !/^[a-z0-9-]{0,60}$/.test(r.district) ||
      r.management !== 'government' || r.department !== 'school-education') errors.push('Invalid jurisdiction or management');
  if (!has(STAGES, r.stage) || !has(SUBJECTS, r.subject) || !has(METRICS, r.metric)) errors.push('Invalid classification');
  if (!RECORD_STATUSES.includes(r.status) || (r.status === 'reported'
    ? !Number.isSafeInteger(r.count) || r.count < 0 : r.count !== null)) errors.push('Invalid count or status');
  if (typeof r.period !== 'string' || !/^\d{4}(?:-\d{2})?$/.test(r.period) || (r.period.length === 7 && Number(r.period.slice(5)) !== (Number(r.period.slice(2,4)) + 1) % 100) ||
      !(r.asOf === '' || validDate(r.asOf)) || !text(r.note)) errors.push('Invalid reporting period or note');
  return errors;
}
export const recordKey = r => [r.state,r.district,r.management,r.department,r.stage,r.subject,r.metric,r.period,r.asOf].join('|');
export const importKey = r => r.sourceId + '|' + recordKey(r);
export function mergeCatalog(base, updates) {
  const byId = new Map(base.map(item => [item.id, item]));
  for (const item of updates) if (!byId.has(item.id) || item.version > byId.get(item.id).version) byId.set(item.id, item);
  return [...byId.values()];
}
export function sourceHealth(source, today = new Date().toISOString().slice(0, 10)) {
  if (!source || validateSource(source).length || !validDate(today)) return 'missing';
  if (source.status !== 'reference') return source.status;
  const age = (Date.parse(today) - Date.parse(source.verifiedOn)) / 86400000;
  if (age < 0) return 'unverified';
  return age > source.refreshDays ? 'stale' : 'dated reference';
}
export function recordHealth(record, sources, today) {
  const source = sources.find(s => s.id === record.sourceId);
  if (record.status !== 'reported') return record.status;
  return sourceHealth(source, today);
}
export function findConflicts(records) {
  const groups = new Map();
  for (const r of records.filter(r => r.status === 'reported')) {
    const key = recordKey(r);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return new Set([...groups.values()].filter(group => new Set(group.map(r => r.count)).size > 1)
    .flatMap(group => group.map(r => r.id)));
}
export function searchRecords(records, sources, filters = EMPTY_FILTERS) {
  const q = (filters.query || '').trim().toLowerCase();
  return records.filter(r => Object.keys(EMPTY_FILTERS).filter(k => k !== 'query')
    .every(k => !filters[k] || r[k] === filters[k]))
    .filter(r => !q || [STATES[r.state],r.district,STAGES[r.stage],SUBJECTS[r.subject],METRICS[r.metric],r.period,
      sources.find(s => s.id === r.sourceId)?.title, sources.find(s => s.id === r.sourceId)?.authority]
      .join(' ').toLowerCase().includes(q))
    .sort((a,b) => recordKey(a).localeCompare(recordKey(b), 'en') || a.id.localeCompare(b.id, 'en'));
}
export function compareRecords(records) {
  if (records.length < 2) return 'Select at least two records.';
  const scope = r => [r.district,r.management,r.department,r.stage,r.subject,r.metric,r.period,r.asOf].join('|');
  return records.every(r => scope(r) === scope(records[0]) && r.status === 'reported')
    ? '' : 'Compare reported counts with the same period, stage, subject, metric and district scope.';
}
export function cleanDraft(value = {}) {
  value = value && typeof value === 'object' ? value : {};
  const filters = { ...EMPTY_FILTERS };
  for (const [key, options] of Object.entries({ state: STATES, stage: STAGES, subject: SUBJECTS, metric: METRICS })) {
    if (has(options, value.filters?.[key])) filters[key] = value.filters[key];
  }
  if (typeof value.filters?.period === 'string' && /^\d{4}(?:-\d{2})?$/.test(value.filters.period)) filters.period = value.filters.period;
  return { filters, checks: Object.keys(CHECKS).filter(k => Array.isArray(value.checks) && value.checks.includes(k)) };
}
export function citation(source) {
  return source ? `${source.title} — ${source.authority}; ${source.jurisdiction}; published ${source.publishedOn}; verified ${source.verifiedOn}; ${source.url}` : 'Source unavailable';
}
export function diffVersions(previous, next) {
  const keys = [...new Set([...Object.keys(previous || {}), ...Object.keys(next || {})])].sort();
  return keys.filter(key => previous?.[key] !== next?.[key]).map(key => ({
    field: key, before: previous?.[key] ?? null, after: next?.[key] ?? null,
  }));
}
export function evidenceSummary(records, sources, date = new Date().toISOString().slice(0, 10), catalogRecords = records) {
  const conflicts = findConflicts(catalogRecords);
  return [`School staffing evidence summary — ${date}`, 'Historical disclosures. Counts do not certify current vacancies.',
    ...records.map(r => `${STATES[r.state]} / ${STAGES[r.stage]} / ${SUBJECTS[r.subject]} / ${METRICS[r.metric]}: ${r.count ?? r.status} (${r.period}; ${conflicts.has(r.id) ? 'conflicting' : recordHealth(r, sources)})`),
    ...[...new Set(records.map(r => r.sourceId))].map(key => citation(sources.find(s => s.id === key)))].join('\n');
}
