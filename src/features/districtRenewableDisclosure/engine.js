import { authorities, rawCatalog } from './catalog.js';
import { validReview } from '../../services/sourceReviewContract.js';

export const REVIEW_DAYS = 90;
export const today = () => new Date().toISOString().slice(0, 10);
export const validDay = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const text = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 240 &&
  !/[<>]/.test(v) && Array.from(v).every(c => c.charCodeAt(0) >= 32);
const id = v => typeof v === 'string' && /^[a-z][a-z0-9-]{2,79}$/.test(v);
const optionalDay = d => d == null || validDay(d);
const positive = v => Number.isFinite(v) && v >= 0 && v <= 1e9;
const statuses = ['reported-complete', 'tender-notice', 'audit-note', 'withdrawn', 'conflicting', 'incomplete'];

export function validSource(source, authority) {
  if (!source || !Object.hasOwn(authorities, authority) || source.authority !== authority ||
      !text(source.title) || !text(source.section) || !validDay(source.checked) ||
      !optionalDay(source.published) || !optionalDay(source.documentDate) || !(source.note == null || text(source.note)) ||
      (source.published && source.published > source.checked) ||
      (source.documentDate && source.documentDate > source.checked) ||
      (source.page != null && (!Number.isSafeInteger(source.page) || source.page < 1))) return false;
  try {
    const url = new URL(source.url);
    return url.protocol === 'https:' && authorities[authority].hosts.includes(url.hostname) &&
      !url.username && !url.password && !url.port && !url.search && !url.hash && url.pathname !== '/';
  } catch { return false; }
}

export function validVersion(v, authority) {
  if (!v || !Number.isSafeInteger(v.version) || v.version < 1 || !statuses.includes(v.status) ||
    !text(v.title) || !text(v.period) || !validSource(v.source, authority) ||
    !(v.maintenance === null || text(v.maintenance)) ||
    !(v.capacity === null || (positive(v.capacity?.value) && ['kW', 'kWp', 'MW'].includes(v.capacity.unit) &&
      ['reported-installed', 'proposed'].includes(v.capacity.basis))) ||
    !(v.generation === null || (positive(v.generation?.value) && ['kWh', 'MWh'].includes(v.generation.unit) &&
      ['source-calculation', 'metered'].includes(v.generation.basis) && text(v.generation.note)))) return false;
  // A tender or audit proposal cannot be represented as installed capacity or measured output.
  if (['tender-notice', 'audit-note'].includes(v.status) &&
      (v.capacity?.basis === 'reported-installed' || v.generation?.basis === 'metered')) return false;
  if (v.status === 'reported-complete' && v.capacity?.basis === 'proposed') return false;
  return true;
}

export function ingest(rows) {
  if (!Array.isArray(rows)) return { records: [], issues: ['Source catalogue unavailable'], partial: true };
  const byId = new Map();
  const issues = new Set();
  for (const row of rows) {
    const a = authorities[row?.authority];
    if (!row || !id(row.id) || !a || row.state !== a.state || row.jurisdiction !== a.locality ||
      !(row.district === null || text(row.district)) || !Array.isArray(row.versions) || !row.versions.length ||
      row.versions.some(v => !validVersion(v, row.authority))) {
      issues.add(id(row?.id) ? row.id : 'invalid'); continue;
    }
    const prior = byId.get(row.id);
    if (prior && JSON.stringify(prior) !== JSON.stringify(row)) issues.add(row.id);
    else byId.set(row.id, row);
  }
  const records = [];
  for (const [key, row] of byId) {
    const history = [...row.versions].sort((a, b) => a.version - b.version);
    if (history.some((v, i) => v.version !== i + 1 || (i && v.source.checked < history[i - 1].source.checked))) issues.add(key);
    if (issues.has(key)) continue;
    const latest = history.at(-1);
    records.push({ id: key, state: row.state, district: row.district, jurisdiction: row.jurisdiction,
      authority: row.authority, ...latest, history });
  }
  return { records, issues: [...issues], partial: issues.size > 0 };
}

export const directory = ingest(rawCatalog);

export function assess(record, review, day = today()) {
  if (!review || !validReview(review, record)) return { status: 'unavailable', visible: false };
  if (review.publication === 'withheld') return { status: 'withheld', visible: false };
  if (review.pending.length || ['conflicting', 'withdrawn', 'incomplete'].includes(record.status)) {
    return { status: review.pending.length ? 'under-review' : record.status, visible: false };
  }
  if (!validDay(day) || !validDay(review.checked) || review.checked > day || review.checked < record.source.checked) {
    return { status: 'conflicting', visible: false };
  }
  const age = (Date.parse(day) - Date.parse(review.checked)) / 86400000;
  return { status: age > REVIEW_DAYS ? 'stale' : 'listed', visible: true };
}

export function changes(a, b) {
  if (!a || !b) return [];
  return ['status', 'title', 'period', 'capacity', 'generation', 'maintenance', 'source']
    .filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
}

export function filterRecords(records, filters = {}) {
  const q = (filters.query || '').trim().toLowerCase();
  return records.filter(r => (!filters.state || r.state === filters.state) &&
    (!filters.district || r.district === filters.district) &&
    (!filters.locality || r.jurisdiction === filters.locality) &&
    (!filters.authority || r.authority === filters.authority) &&
    (!filters.type || r.status === filters.type) &&
    [r.title, r.state, r.district, r.jurisdiction, authorities[r.authority].name, r.source.title]
      .join(' ').toLowerCase().includes(q))
    .sort((a, b) => (filters.sort === 'descending' ? -1 : 1) * a.title.localeCompare(b.title, 'en') || a.id.localeCompare(b.id));
}

export const tasks = Object.freeze({
  generation: ['Check the reporting period', 'Distinguish calculated output from meter readings', 'Ask the authority for published generation data'],
  maintenance: ['Check the published maintenance terms', 'Look for inspection or service reports', 'Ask the responsible office about missing records'],
  correction: ['Check the source and version', 'Identify the field that needs review', 'Use the official authority channel if available'],
});
export const events = ['source-reviewed', 'authority-contacted', 'response-received'];
export const blankDraft = () => ({ recordId: '', task: '', checked: [], reminder: '', events: [] });

export function validDraft(draft, records, day = today()) {
  if (!draft || Object.keys(draft).some(k => !['recordId', 'task', 'checked', 'reminder', 'events'].includes(k)) ||
    !(draft.recordId === '' || records.some(r => r.id === draft.recordId)) ||
    !(draft.task === '' || Object.hasOwn(tasks, draft.task)) ||
    !Array.isArray(draft.checked) || new Set(draft.checked).size !== draft.checked.length ||
    !draft.checked.every(i => Number.isInteger(i) && i >= 0 && i < (tasks[draft.task]?.length || 0)) ||
    !(draft.reminder === '' || validDay(draft.reminder)) || !Array.isArray(draft.events) || draft.events.length > 50) return false;
  return draft.events.every(e => e && Object.keys(e).every(k => ['type', 'date'].includes(k)) &&
    events.includes(e.type) && validDay(e.date) && e.date <= day) &&
    new Set(draft.events.map(e => e.type + '|' + e.date)).size === draft.events.length;
}

export function canAdvance(step, draft, records) {
  return validDraft(draft, records) && !!draft.recordId &&
    (step === 1 || (step === 2 && !!draft.task && draft.checked.length > 0));
}
