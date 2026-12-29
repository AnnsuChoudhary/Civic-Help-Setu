import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions.js';
import { parseDay } from '../../services/issue2356ScholarshipAlertService.js';
import { validReview } from '../../services/sourceReviewContract.js';
import { authorities, catalog, categories, recordStates } from './catalog.js';

export const states = [...INDIAN_STATES_AND_UTS].sort();
// Location selectors only. These do not establish a shelter's jurisdiction.
export const delhiDistricts = ['Central', 'Central North', 'East', 'New Delhi', 'North', 'North East',
  'North West', 'Old Delhi', 'Outer North', 'South', 'South East', 'South West', 'West'];
export const delhiBodies = ['MCD', 'NDMC', 'Delhi Cantonment'];
export const stages = {
  preparing: ['Preparing', ['asked']],
  asked: ['Enquiry made', ['reply', 'followup']],
  followup: ['Follow-up made', ['reply', 'followup', 'escalated']],
  reply: ['Response received', ['followup', 'escalated', 'complete']],
  escalated: ['Review enquiry made', ['reply', 'followup']],
  complete: ['Preparation complete', []],
};
export const prompts = {
  route: 'Ask which office or referral route applies.',
  alternatives: 'Ask what alternatives or later verification are accepted for the missing item.',
  interim: 'Ask about immediate shelter or another safe referral while documents are checked.',
  acknowledgement: 'Ask how to keep an acknowledgement or follow-up reference privately.',
  review: 'Ask which official review or grievance route applies if the issue remains unresolved.',
};
const label = s => typeof s === 'string' && s.trim().length > 0 && s.length <= 600 && !/[<>]/.test(s);
const code = s => typeof s === 'string' && /^[a-z][a-z0-9-]{2,63}$/.test(s);
const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === keys;
export function validRecord(r) {
  if (!r || !code(r.id) || !Object.hasOwn(authorities, r.issuer) || !label(r.programme) ||
      !['Admission', 'Update', 'Referral', 'Guidelines'].includes(r.kind) ||
      !Array.isArray(r.versions) || !r.versions.length) return false;
  const [state, authority, host] = authorities[r.issuer];
  if ((state !== 'India' && !states.includes(state)) || !label(authority) ||
      (r.district && (state !== 'Delhi' || !delhiDistricts.includes(r.district))) ||
      (r.body && (state !== 'Delhi' || !delhiBodies.includes(r.body)))) return false;
  return r.versions.every((v, i) => {
    const prev = r.versions[i - 1];
    if (!v || v.version !== i + 1 || v.previous !== (prev?.version ?? null) ||
        !recordStates.includes(v.status) || ![v.title, v.text, v.section].every(label) ||
        !parseDay(v.checked) || v.verifiedAt !== v.checked + 'T00:00:00Z' ||
        (prev && v.checked < prev.checked) ||
        (v.published !== null && (!parseDay(v.published) || v.published > v.checked))) return false;
    try {
      const u = new URL(v.url);
      return u.protocol === 'https:' && u.hostname === host && !u.username && !u.password && !u.port &&
        !u.hash && u.pathname !== '/' && [...u.searchParams.keys()].every(k => host === 'www.pib.gov.in' &&
          ['PRID', 'lang', 'reg'].includes(k) && /^\d+$/.test(u.searchParams.get(k)));
    } catch { return false; }
  });
}
export function ingest(rows) {
  const unique = new Map(), blocked = new Set();
  for (const row of rows) {
    if (!validRecord(row) || (unique.has(row.id) && JSON.stringify(unique.get(row.id)) !== JSON.stringify(row))) {
      blocked.add(row?.id); continue;
    }
    unique.set(row.id, row);
  }
  return { records: [...unique.values()].filter(r => !blocked.has(r.id)).map(r => {
    const [state, authority] = authorities[r.issuer];
    const source = r.versions.at(-1);
    return { ...r, state, authority, jurisdiction: state, source, version: source.version };
  }), partial: blocked.size > 0 };
}
export const directory = ingest(catalog);
export const defaults = { state: '', district: '', body: '', query: '', kind: '', status: '', sort: 'name' };
export const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export function evaluate(r, review, day) {
  const valid = validReview(review, r);
  const checked = valid && review.checked || r.source.checked;
  const alerts = [];
  if (!valid) alerts.push('Review unavailable');
  if (!parseDay(day) || checked > day || checked < r.source.checked) alerts.push('Conflicting dates');
  if (Date.parse(day) - Date.parse(checked) > 90 * 86400000) alerts.push('Stale source');
  if (valid && review.publication === 'withheld') alerts.push('Withheld for review');
  if (valid && review.pending.length) alerts.push(review.pending.includes('conflict') ? 'Conflicting source reported' : 'Correction requested');
  if (r.source.status !== 'guidance') alerts.push(r.source.status);
  return { ...r, checked, alerts, status: alerts.some(a => !recordStates.includes(a)) ? 'confirm' : r.source.status };
}
export function search(rows, f, page = 1, size = 3) {
  const empty = { rows: [], total: 0, page: 1, pages: 1 };
  if ((f.state && !states.includes(f.state)) ||
      (f.district && (f.state !== 'Delhi' || !delhiDistricts.includes(f.district))) ||
      (f.body && (f.state !== 'Delhi' || !delhiBodies.includes(f.body)))) return empty;
  const q = f.query.trim().toLowerCase();
  const found = rows.filter(r => (r.state === 'India' || (f.state && r.state === f.state)) &&
    (!r.district || r.district === f.district) && (!r.body || r.body === f.body) &&
    (!f.kind || r.kind === f.kind) && (!f.status || r.status === f.status) &&
    [r.programme, r.authority, r.state, r.kind, r.source.title, r.source.text].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (f.sort === 'checked' ? b.checked.localeCompare(a.checked) : 0) ||
      a.programme.localeCompare(b.programme, 'en') || a.id.localeCompare(b.id));
  const limit = Number.isSafeInteger(size) && size > 0 && size <= 50 ? size : 3;
  const pages = Math.max(1, Math.ceil(found.length / limit));
  const current = Number.isSafeInteger(page) ? Math.max(1, Math.min(page, pages)) : 1;
  return { rows: found.slice((current - 1) * limit, current * limit), total: found.length, page: current, pages };
}
export const newPlan = () => ({ schema: 1, recordId: '', version: 0, state: '', district: '', body: '',
  missing: '', checked: [], events: [] });
export const currentStage = p => p.events.at(-1)?.kind || 'preparing';
export function advance(p, kind, date, day) {
  const stage = currentStage(p);
  if (!Object.hasOwn(stages, stage) || !stages[stage][1].includes(kind) || !parseDay(date) || date > day ||
      date < p.events.at(-1)?.date || p.events.length >= 30 ||
      p.events.some(e => e.kind === kind && e.date === date) ||
      (kind === 'complete' && Object.keys(prompts).some(k => !p.checked.includes(k)))) return null;
  return { ...p, events: [...p.events, { kind, date }] };
}
export function validatePlan(p, rows, day) {
  if (!exact(p, 'body,checked,district,events,missing,recordId,schema,state,version') || p.schema !== 1 ||
      !states.includes(p.state) || typeof p.missing !== 'string' || !Object.hasOwn(categories, p.missing) ||
      typeof p.district !== 'string' || typeof p.body !== 'string' ||
      !Array.isArray(p.checked) || !p.checked.every(k => typeof k === 'string' && Object.hasOwn(prompts, k)) ||
      new Set(p.checked).size !== p.checked.length || !Array.isArray(p.events) ||
      (p.district && (p.state !== 'Delhi' || !delhiDistricts.includes(p.district))) ||
      (p.body && (p.state !== 'Delhi' || !delhiBodies.includes(p.body)))) return null;
  const row = rows.find(r => r.id === p.recordId && r.version === p.version && (r.state === 'India' || r.state === p.state) &&
    (!r.district || r.district === p.district) && (!r.body || r.body === p.body));
  if (!row) return null;
  let replay = { ...newPlan(), ...p, events: [] };
  for (const e of p.events) {
    if (!exact(e, 'date,kind')) return null;
    replay = advance(replay, e.kind, e.date, day);
    if (!replay) return null;
  }
  return replay;
}
export function summary(p, row, day) {
  if (!row || !validatePlan(p, [row], day)) return '';
  return ['Private shelter enquiry preparation · ' + day, row.programme + ' · ' + p.state,
    [p.district, p.body].filter(Boolean).join(' · '), categories[p.missing],
    'Your preparation only. No admission, document waiver or placement is confirmed.',
    ...Object.entries(prompts).map(([k, v]) => (p.checked.includes(k) ? '[x] ' : '[ ] ') + v),
    'Personal history', ...p.events.map(e => e.date + ' · ' + stages[e.kind][0]),
    'Source: ' + row.source.title + ' · ' + row.source.section + ' · v' + row.version,
    row.authority + ' · ' + row.state + ' · Published ' + (row.source.published || 'unknown') +
      ' · Checked ' + (row.checked || row.source.checked), row.source.url,
    ...(row.alerts || []), 'Confirm current arrangements with the responsible office.'].filter(Boolean).join('\n');
}
