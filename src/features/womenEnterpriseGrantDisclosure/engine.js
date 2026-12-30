import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions.js';
import { istDay, parseDay } from '../../services/issue2356ScholarshipAlertService.js';
import { validReview } from '../../services/sourceReviewContract.js';
import { authorities, catalog, docs, stages, nextStages, STALE_DAYS } from './catalog.js';

export const today = () => istDay(new Date());
export const areas = [...INDIAN_STATES_AND_UTS].sort();
export const kinds = ['Grant', 'Subsidy', 'Government order', 'Policy', 'Office'];
export const statuses = ['published', 'historical', 'superseded', 'withdrawn', 'conflicting', 'incomplete'];
const text = s => typeof s === 'string' && !!s.trim() && s.length <= 650 && !/[<>]/.test(s);
const id = s => typeof s === 'string' && /^[a-z][a-z0-9-]{2,79}$/.test(s);
// Proposals contain only a public authority and a clean official URL.
export function proposalUrl(value, issuer) {
  if (typeof value !== 'string' || value.length > 180 || !Object.hasOwn(authorities, issuer)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash ||
        url.hostname.replace(/^www\./, '') !== authorities[issuer].host ||
        !/^\/[A-Za-z0-9/_\-.]+$/.test(url.pathname) || url.pathname.includes('..') ||
        /\d{7,}|[a-f0-9]{24,}/i.test(url.pathname)) return null;
    return 'https://' + authorities[issuer].host + url.pathname.replace(/\/$/, '');
  } catch { return null; }
}
export function validProposal(body) {
  return exact(body, 'action,issuer,url') && body.action === 'propose' && !!proposalUrl(body.url, body.issuer);
}
export function validSource(source, authority) {
  if (!source || !authority || !text(source.title) || !parseDay(source.checked) ||
      source.verifiedAt !== source.checked + 'T00:00:00Z' ||
      (source.published !== null && (!parseDay(source.published) || source.published > source.checked)) ||
      (source.effective !== null && !parseDay(source.effective))) return false;
  try {
    const url = new URL(source.url);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && !url.search && !url.hash &&
      url.hostname.replace(/^www\./, '') === authority.host;
  } catch { return false; }
}
export function validRecord(row) {
  if (!row || !id(row.id) || !Object.hasOwn(authorities, row.issuer) || !text(row.title) ||
      !kinds.includes(row.kind) || !statuses.includes(row.status) || !Number.isSafeInteger(row.version) ||
      row.version < 1 || !Array.isArray(row.history) || row.history.length !== row.version - 1 ||
      !Array.isArray(row.checklist) || !row.checklist.length ||
      !row.checklist.every(k => Object.hasOwn(docs, k)) || new Set(row.checklist).size !== row.checklist.length ||
      !['selection', 'disbursement', 'outcome'].every(k => text(row.facts?.[k])) ||
      (row.related !== null && (!id(row.related) || row.related === row.id))) return false;
  const authority = authorities[row.issuer];
  if (!areas.includes(authority.state) || !text(authority.name) || !text(authority.host) ||
      (authority.district !== undefined && !text(authority.district)) ||
      (authority.municipality !== undefined && (!authority.district || !text(authority.municipality)))) return false;
  if (!validSource(row.source, authority)) return false;
  return row.history.every((v, i) => v && v.version === i + 1 && validSource(v.source, authority) &&
    v.source.checked <= row.source.checked && statuses.includes(v.status));
}
export function ingest(rows) {
  const seen = new Map(), rejected = new Set();
  for (const row of rows) {
    if (!validRecord(row) || (seen.has(row.id) && JSON.stringify(seen.get(row.id)) !== JSON.stringify(row))) {
      rejected.add(row?.id); continue;
    }
    seen.set(row.id, row);
  }
  for (const row of seen.values()) {
    const visited = new Set([row.id]);
    let next = row.related;
    while (next) {
      const target = seen.get(next);
      if (!target || rejected.has(next) || visited.has(next) ||
          authorities[target.issuer].state !== authorities[row.issuer].state) {
        rejected.add(row.id); break;
      }
      visited.add(next); next = target.related;
    }
  }
  return { records: [...seen.values()].filter(r => !rejected.has(r.id)).map(r => ({
    ...r, state: authorities[r.issuer].state, district: authorities[r.issuer].district || '',
    municipality: authorities[r.issuer].municipality || '',
    jurisdiction: authorities[r.issuer].municipality || authorities[r.issuer].district || authorities[r.issuer].state,
    authority: authorities[r.issuer].name,
  })), partial: rejected.size > 0 };
}
export const directory = ingest(catalog);
export function health(row, review, day) {
  if (!validRecord(row) || !parseDay(day)) return 'incomplete';
  if (!validReview(review, row)) {
    if (row.source.checked > day) return 'conflicting';
    return Date.parse(day) - Date.parse(row.source.checked) > STALE_DAYS * 86400000 ? 'stale' : 'unverified';
  }
  if (review.publication === 'withheld' || review.pending.includes('conflict')) return 'conflicting';
  if (review.pending.length) return 'unverified';
  if (!['published', 'historical'].includes(row.status)) return row.status;
  if (review.checked < row.source.checked || review.checked > day) return 'conflicting';
  if (row.source.effective && row.source.effective > day) return 'incomplete';
  if (Date.parse(day) - Date.parse(review.checked) > STALE_DAYS * 86400000) return 'stale';
  return row.status === 'historical' ? 'historical' : 'dated';
}
export const defaults = { state: '', district: '', municipality: '', kind: '', status: '', query: '', sort: 'title' };
export function search(rows, filters, reviews, day, page = 1, size = 4) {
  if ((filters.district && !rows.some(r => r.state === filters.state && r.district === filters.district)) ||
      (filters.municipality && !rows.some(r => r.state === filters.state && r.district === filters.district && r.municipality === filters.municipality))) {
    return { rows: [], total: 0, page: 1, pages: 1 };
  }
  const q = filters.query.trim().toLowerCase();
  const matches = rows.map(r => ({ ...r, health: health(r, reviews[r.id], day) })).filter(r =>
    (!filters.state || r.state === filters.state) &&
    (!r.district || (filters.state === r.state && filters.district === r.district)) &&
    (!filters.district || !r.district || r.district === filters.district) &&
    (!r.municipality || (filters.state === r.state && filters.district === r.district && filters.municipality === r.municipality)) &&
    (!filters.municipality || !r.municipality || r.municipality === filters.municipality) &&
    (!filters.kind || r.kind === filters.kind) && (!filters.status || r.health === filters.status) &&
    [r.title, r.authority, r.state, r.district, r.kind].join(' ').toLowerCase().includes(q)
  ).sort((a, b) => (filters.sort === 'checked' ? (reviews[b.id]?.checked || b.source.checked).localeCompare(reviews[a.id]?.checked || a.source.checked) : 0) ||
    a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const limit = Number.isSafeInteger(size) && size > 0 && size <= 50 ? size : 4;
  const pages = Math.max(1, Math.ceil(matches.length / limit));
  const current = Number.isSafeInteger(page) ? Math.max(1, Math.min(page, pages)) : 1;
  return { rows: matches.slice((current - 1) * limit, current * limit), total: matches.length, page: current, pages };
}
export const newPlan = () => ({ schema: 1, recordId: '', version: 0, checks: [], events: [] });
const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === keys;
export const stage = p => p.events.at(-1)?.stage || 'prepare';
export function advance(plan, next, date, day) {
  if (!nextStages[stage(plan)]?.includes(next) || !parseDay(date) || date > day ||
      date < plan.events.at(-1)?.date || plan.events.length >= 30 ||
      plan.events.some(e => e.stage === next && e.date === date)) return null;
  return { ...plan, events: [...plan.events, { stage: next, date }] };
}
export function validatePlan(plan, rows, day) {
  if (!exact(plan, 'checks,events,recordId,schema,version') || plan.schema !== 1 ||
      !Array.isArray(plan.checks) || !Array.isArray(plan.events) || plan.events.length > 30 ||
      new Set(plan.checks).size !== plan.checks.length) return null;
  const row = rows.find(r => r.id === plan.recordId && r.version === plan.version);
  if (!row || !plan.checks.every(k => row.checklist.includes(k))) return null;
  let replay = { ...newPlan(), recordId: row.id, version: row.version, checks: plan.checks };
  for (const event of plan.events) {
    if (!exact(event, 'date,stage')) return null;
    replay = advance(replay, event.stage, event.date, day);
    if (!replay) return null;
  }
  return replay;
}
export function summary(plan, row, review, day) {
  if (!row || !validatePlan(plan, [row], day)) return '';
  const state = health(row, review, day);
  return ['Private grant preparation · ' + day, row.title + ' · ' + row.state + (row.district ? ' · ' + row.district : ''),
    'Source state: ' + state, 'No application or payment is verified by this tool.',
    ...row.checklist.map(k => (plan.checks.includes(k) ? '[x] ' : '[ ] ') + docs[k]),
    'My manually entered history', ...plan.events.map(e => e.date + ' · ' + stages[e.stage]),
    row.source.title + ' · ' + row.authority, row.source.url,
    'Published ' + (row.source.published || 'unknown') + ' · checked ' + (review?.checked || row.source.checked) + ' · v' + row.version
  ].join('\n');
}
