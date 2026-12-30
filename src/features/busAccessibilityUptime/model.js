import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions.js';
import { istDay, parseDay } from '../../services/issue2356ScholarshipAlertService.js';
import { validReview } from '../../services/sourceReviewContract.js';
import { authorities, catalog, equipment, operators, outcomes } from './catalog.js';

export const states = [...INDIAN_STATES_AND_UTS].sort();
export const districts = ['Central', 'Central North', 'East', 'New Delhi', 'North', 'North East', 'North West',
  'Old Delhi', 'Outer North', 'South', 'South East', 'South West', 'West'];
export const bodies = ['MCD', 'NDMC', 'Delhi Cantonment'];
export const kinds = ['Terminal guidance', 'Notification', 'Complaint route'];
export const statuses = ['guidance', 'historical', 'superseded', 'withdrawn', 'conflicting', 'incomplete'];
export const defaults = { state: '', district: '', body: '', query: '', kind: '', status: '', sort: 'title' };
const code = x => typeof x === 'string' && /^[a-z][a-z0-9-]{2,63}$/.test(x);
const label = x => typeof x === 'string' && x.trim().length > 0 && x.length <= 600 && !/[<>]/.test(x);
const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === keys;
export const today = () => istDay(new Date());
export function validRecord(r) {
  if (!r || !code(r.id) || !Object.hasOwn(authorities, r.issuer) || !kinds.includes(r.kind) ||
      !Array.isArray(r.versions) || !r.versions.length) return false;
  const [state, authority, host] = authorities[r.issuer];
  if ((state !== 'India' && !states.includes(state)) || !label(authority) ||
      (r.district && (state !== 'Delhi' || !districts.includes(r.district))) ||
      (r.body && (state !== 'Delhi' || !bodies.includes(r.body)))) return false;
  return r.versions.every((v, i) => {
    const prev = r.versions[i - 1];
    if (!v || v.version !== i + 1 || v.previous !== (prev?.version ?? null) || !statuses.includes(v.status) ||
        ![v.title, v.text, v.section].every(label) || !parseDay(v.checked) ||
        v.verifiedAt !== v.checked + 'T00:00:00Z' || (prev && v.checked < prev.checked) ||
        (v.published !== null && (!parseDay(v.published) || v.published > v.checked))) return false;
    try {
      const u = new URL(v.url);
      return u.protocol === 'https:' && u.hostname === host && !u.username && !u.password && !u.port &&
        !u.search && !u.hash && u.pathname !== '/';
    } catch { return false; }
  });
}
export function ingest(rows) {
  const unique = new Map(), blocked = new Set();
  for (const r of rows) {
    if (!validRecord(r) || (unique.has(r.id) && JSON.stringify(unique.get(r.id)) !== JSON.stringify(r))) {
      blocked.add(r?.id); continue;
    }
    unique.set(r.id, r);
  }
  return { records: [...unique.values()].filter(r => !blocked.has(r.id)).map(r => {
    const [state, authority] = authorities[r.issuer], source = r.versions.at(-1);
    return { ...r, state, authority, jurisdiction: r.body || r.district || state, source, version: source.version };
  }), partial: blocked.size > 0 };
}
export const directory = ingest(catalog);
export function evaluate(row, review, day) {
  const valid = validReview(review, row);
  const checked = valid && review.checked || row.source.checked;
  const alerts = [];
  if (!valid) alerts.push('Review unavailable');
  if (!parseDay(day) || checked > day || checked < row.source.checked) alerts.push('Conflicting dates');
  if (Date.parse(day) - Date.parse(checked) > 90 * 86400000) alerts.push('Stale source');
  if (valid && review.publication === 'withheld') alerts.push('Withheld for review');
  if (valid && review.pending.length) alerts.push(review.pending.includes('conflict') ? 'Conflicting source' : 'Correction requested');
  if (row.source.status !== 'guidance') alerts.push(row.source.status);
  return { ...row, checked, alerts, status: alerts.some(a => !statuses.includes(a)) ? 'unverified' : row.source.status };
}
export function search(rows, f, page = 1, size = 3) {
  const empty = { rows: [], total: 0, page: 1, pages: 1 };
  if ((f.state && !states.includes(f.state)) ||
      (f.district && (f.state !== 'Delhi' || !districts.includes(f.district))) ||
      (f.body && (f.state !== 'Delhi' || !bodies.includes(f.body)))) return empty;
  const q = f.query.trim().toLowerCase();
  const found = rows.filter(r => (r.state === 'India' || r.state === f.state) &&
    (!r.district || r.district === f.district) && (!r.body || r.body === f.body) &&
    (!f.kind || r.kind === f.kind) && (!f.status || r.status === f.status) &&
    [r.source.title, r.source.text, r.authority, r.state, r.kind].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (f.sort === 'checked' ? b.checked.localeCompare(a.checked) : 0) ||
      a.source.title.localeCompare(b.source.title, 'en') || a.id.localeCompare(b.id));
  const limit = Number.isSafeInteger(size) && size > 0 && size <= 50 ? size : 3;
  const pages = Math.max(1, Math.ceil(found.length / limit));
  const current = Number.isSafeInteger(page) ? Math.max(1, Math.min(page, pages)) : 1;
  return { rows: found.slice((current - 1) * limit, current * limit), total: found.length, page: current, pages };
}
const minute = s => typeof s === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)
  ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3)) : NaN;
export function validWindow(w, now) {
  if (!exact(w, 'date,end,outcome,start') || !parseDay(w.date) || typeof w.outcome !== 'string' ||
      !Object.hasOwn(outcomes, w.outcome)) return false;
  const start = minute(w.start), end = minute(w.end);
  const local = new Date(now.getTime() + 19800000).toISOString();
  return Number.isFinite(start) && Number.isFinite(end) && end > start && w.date <= local.slice(0, 10) &&
    (w.date < local.slice(0, 10) || end <= minute(local.slice(11, 16)));
}
export const newPlan = () => ({ schema: 1, operator: '', equipment: '', windows: [] });
export function addWindow(plan, w, now) {
  if (typeof plan.operator !== 'string' || typeof plan.equipment !== 'string' ||
      !Object.hasOwn(operators, plan.operator) || !Object.hasOwn(equipment, plan.equipment) ||
      !validWindow(w, now) || plan.windows.length >= 50 ||
      plan.windows.some(x => x.date === w.date && minute(w.start) < minute(x.end) && minute(x.start) < minute(w.end))) return null;
  return { ...plan, windows: [...plan.windows, w].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)) };
}
export function validatePlan(p, now) {
  if (!exact(p, 'equipment,operator,schema,windows') || p.schema !== 1 ||
      typeof p.operator !== 'string' || typeof p.equipment !== 'string' ||
      !Object.hasOwn(operators, p.operator) || !Object.hasOwn(equipment, p.equipment) ||
      !Array.isArray(p.windows) || p.windows.length > 50) return null;
  let replay = { ...newPlan(), operator: p.operator, equipment: p.equipment };
  for (const w of p.windows) { replay = addWindow(replay, w, now); if (!replay) return null; }
  return replay;
}
export function metrics(windows) {
  const minutes = { available: 0, unavailable: 0, unknown: 0 };
  for (const w of windows) minutes[w.outcome] += minute(w.end) - minute(w.start);
  const known = minutes.available + minutes.unavailable;
  return { ...minutes, known, percent: known ? Math.round(1000 * minutes.available / known) / 10 : null };
}
export function validReport(body, day) {
  if (!exact(body, 'action,category,consent,date,operator,outcome') || body.action !== 'report' ||
      body.consent !== true || ![body.operator, body.category, body.outcome].every(x => typeof x === 'string') ||
      !Object.hasOwn(operators, body.operator) || !Object.hasOwn(equipment, body.category) ||
      !Object.hasOwn(outcomes, body.outcome) || !parseDay(body.date) || !parseDay(day)) return false;
  const age = (Date.parse(day) - Date.parse(body.date)) / 86400000;
  return age >= 0 && age <= 90;
}
export function summary(plan, now, rows = directory.records) {
  if (!validatePlan(plan, now) || !plan.windows.length) return '';
  const m = metrics(plan.windows);
  return ['Private bus accessibility observations', operators[plan.operator].label + ' · ' + equipment[plan.equipment],
    'Observed known minutes: ' + m.known + ' · Worked: ' + m.available + ' · Did not work: ' + m.unavailable +
      ' · Unknown: ' + m.unknown,
    'Observed availability: ' + (m.percent === null ? 'unknown' : m.percent + '% of known observed minutes'),
    'Not fleet uptime or a verified operator finding. Times are India Standard Time.',
    ...plan.windows.map(w => [w.date, w.start + '–' + w.end, outcomes[w.outcome]].join(' · ')),
    'Public guidance references', ...rows.map(r => [r.source.title, r.authority, r.state,
      'Published ' + (r.source.published || 'unknown'), 'Checked ' + (r.checked || r.source.checked), r.source.url,
      ...(r.alerts || ['Catalog snapshot; check current source status in the directory.'])].join(' · ')),
  ].join('\n');
}
