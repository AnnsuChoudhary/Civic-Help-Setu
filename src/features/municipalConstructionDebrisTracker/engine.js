import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions.js';
import { istDay, parseDay } from '../../services/issue2356ScholarshipAlertService.js';
import { validReview } from '../../services/sourceReviewContract.js';
import { authorities, catalog, evidence, paths, STALE_DAYS } from './catalog.js';

export const today = () => istDay(new Date());
export const states = [...INDIAN_STATES_AND_UTS].sort();
export const kinds = ['Rules', 'Permit', 'Notice', 'Referral', 'Report'];
export const statuses = ['published', 'historical', 'superseded', 'withdrawn', 'conflicting', 'incomplete'];
const text = x => typeof x === 'string' && !!x.trim() && x.length <= 650 && !/[<>]/.test(x);
const id = x => typeof x === 'string' && /^[a-z][a-z0-9-]{2,79}$/.test(x);
const exact = (x, keys) => x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).sort().join() === keys;
export function validSource(s, authority) {
  if (!s || !authority || !text(s.title) || !parseDay(s.checked) || s.verifiedAt !== s.checked + 'T00:00:00Z' ||
      (s.published !== null && (!parseDay(s.published) || s.published > s.checked)) ||
      (s.effective !== null && !parseDay(s.effective))) return false;
  try {
    const url = new URL(s.url);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && !url.search && !url.hash &&
      url.hostname === authority.host && url.pathname !== '/';
  } catch { return false; }
}
export function validRecord(r) {
  if (!r || !id(r.id) || !Object.hasOwn(authorities, r.issuer) || !text(r.title) || !kinds.includes(r.kind) ||
      !statuses.includes(r.status) || !Number.isSafeInteger(r.version) || r.version < 1 ||
      !Array.isArray(r.history) || r.history.length !== r.version - 1 || !text(r.locator) || !text(r.guidance) ||
      !Array.isArray(r.checks) || !r.checks.length || new Set(r.checks).size !== r.checks.length ||
      !r.checks.every(k => Object.hasOwn(evidence, k))) return false;
  const a = authorities[r.issuer];
  if ((a.state !== 'India' && !states.includes(a.state)) || !text(a.name) || !text(a.host) ||
      (a.district !== undefined && !text(a.district)) || (a.municipality !== undefined && !text(a.municipality)) ||
      (a.state === 'India' && (a.district || a.municipality)) || !validSource(r.source, a)) return false;
  return r.history.every((v, i) => v && v.version === i + 1 && statuses.includes(v.status) &&
    validSource(v.source, a) && v.source.checked <= r.source.checked);
}
export function ingest(rows) {
  const seen = new Map(), rejected = new Set();
  for (const r of rows) {
    if (!validRecord(r) || (seen.has(r.id) && JSON.stringify(seen.get(r.id)) !== JSON.stringify(r))) {
      rejected.add(r?.id); continue;
    }
    seen.set(r.id, r);
  }
  return { records: [...seen.values()].filter(r => !rejected.has(r.id)).map(r => {
    const a = authorities[r.issuer];
    return { ...r, state: a.state, district: a.district || '', municipality: a.municipality || '',
      authority: a.name, jurisdiction: a.municipality || a.district || a.state };
  }), partial: rejected.size > 0 };
}
export const directory = ingest(catalog);
export function health(r, review, day) {
  if (!validRecord(r) || !parseDay(day)) return 'incomplete';
  if (r.source.checked > day) return 'conflicting';
  if (!['published', 'historical'].includes(r.status)) return r.status;
  if (validReview(review, r) && (review.publication === 'withheld' || review.pending.includes('conflict'))) return 'conflicting';
  if (validReview(review, r) && review.pending.length) return 'unverified';
  const checked = validReview(review, r) ? review.checked : r.source.checked;
  if (checked < r.source.checked || checked > day) return 'conflicting';
  if (r.source.effective && r.source.effective > day) return 'incomplete';
  if (Date.parse(day) - Date.parse(checked) > STALE_DAYS * 86400000) return 'stale';
  if (!validReview(review, r)) return 'unverified';
  return r.status === 'historical' ? 'historical' : 'dated';
}
export const defaults = { state: '', district: '', municipality: '', kind: '', status: '', query: '', sort: 'title' };
export function search(rows, f, reviews, day, page = 1, size = 4) {
  const empty = { rows: [], total: 0, page: 1, pages: 1 };
  if ((f.district && !rows.some(r => r.state === f.state && r.district === f.district)) ||
      (f.municipality && !rows.some(r => r.state === f.state && r.municipality === f.municipality && (!f.district || !r.district || r.district === f.district)))) return empty;
  const q = f.query.trim().toLowerCase();
  const matches = rows.map(r => ({ ...r, health: health(r, reviews[r.id], day) })).filter(r =>
    (r.state === 'India' || (!!f.state && r.state === f.state)) &&
    (!r.district || r.district === f.district) && (!r.municipality || r.municipality === f.municipality) &&
    (!f.kind || r.kind === f.kind) && (!f.status || r.health === f.status) &&
    [r.title, r.authority, r.state, r.district, r.municipality, r.kind, r.guidance].join(' ').toLowerCase().includes(q)
  ).sort((a, b) => (f.sort === 'checked' ? (reviews[b.id]?.checked || b.source.checked).localeCompare(reviews[a.id]?.checked || a.source.checked) : 0) ||
    a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const limit = Number.isSafeInteger(size) && size > 0 && size <= 50 ? size : 4;
  const pages = Math.max(1, Math.ceil(matches.length / limit));
  const current = Number.isSafeInteger(page) ? Math.max(1, Math.min(page, pages)) : 1;
  return { rows: matches.slice((current - 1) * limit, current * limit), total: matches.length, page: current, pages };
}
export const newPlan = () => ({ schema: 1, recordId: '', version: 0, path: '', checks: [], events: [] });
export const nextStage = p => paths[p.path]?.[p.events.length] || null;
export function advance(plan, stage, date, day, receipt = '') {
  if (!stage || stage !== nextStage(plan) || !parseDay(date) || date > day || date < plan.events.at(-1)?.date ||
      (stage === 'receipt' ? !['available', 'missing'].includes(receipt) : receipt !== '')) return null;
  return { ...plan, events: [...plan.events, { stage, date, receipt }] };
}
export function validatePlan(p, rows, day) {
  if (!exact(p, 'checks,events,path,recordId,schema,version') || p.schema !== 1 || !Object.hasOwn(paths, p.path) ||
      !Array.isArray(p.checks) || !Array.isArray(p.events) || p.events.length > paths[p.path].length ||
      new Set(p.checks).size !== p.checks.length) return null;
  const row = rows.find(r => r.id === p.recordId && r.version === p.version);
  if (!row || !p.checks.every(k => row.checks.includes(k))) return null;
  let replay = { ...newPlan(), recordId: row.id, version: row.version, path: p.path, checks: p.checks };
  for (const e of p.events) {
    if (!exact(e, 'date,receipt,stage')) return null;
    replay = advance(replay, e.stage, e.date, day, e.receipt);
    if (!replay) return null;
  }
  return replay;
}
export function summary(plan, row, review, day) {
  if (!row || !validatePlan(plan, [row], day)) return '';
  return ['Private construction debris preparation · ' + day, row.title + ' · ' + row.jurisdiction,
    'Path: ' + plan.path, 'Source state: ' + health(row, review, day),
    'Personal milestones only. No permit, receipt or enforcement finding is verified here.',
    ...row.checks.map(k => (plan.checks.includes(k) ? '[x] ' : '[ ] ') + evidence[k]),
    ...plan.events.map(e => e.date + ' · ' + e.stage + (e.receipt ? ' · receipt ' + e.receipt : '')),
    row.source.title + ' · ' + row.authority + ' · v' + row.version, row.source.url,
    'Published ' + (row.source.published || 'unknown') + ' · checked ' + (review?.checked || row.source.checked)
  ].join('\n');
}

export const observationTypes = {
  roadside: 'Debris seen on a roadside',
  openArea: 'Debris seen in a public open area',
  missed: 'Pickup not observed as expected',
  other: 'Other broad debris concern',
};
export function validObservation(body, day) {
  if (!exact(body, 'action,category,consent,date,recordId') || body.action !== 'observation' ||
      body.consent !== true || !Object.hasOwn(observationTypes, body.category) ||
      !parseDay(body.date) || body.date > day) return false;
  const r = directory.records.find(row => row.id === body.recordId);
  return !!r && !!r.municipality;
}
