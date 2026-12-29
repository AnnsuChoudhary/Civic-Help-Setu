import { isRealDate, isOfficialHigherEdUrl, scanSensitiveStudentInput } from '../3834-university-student-grievance-ombudsperson/ombudspersonModel.js';

export { isRealDate };
export const SCHEMA_VERSION = 1;
export const CATEGORIES = {
  academic: 'Academic',
  examination: 'Examination',
  hostel: 'Hostel',
  accessibility: 'Accessibility',
  administrative: 'Administrative',
};
export const INSTITUTIONS = {
  central: 'Central public university',
  state: 'State public university',
  affiliated: 'College affiliated to a public university',
};
export const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar',
  'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka',
  'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim',
  'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];
export const STAGES = {
  prepared: 'Enquiry prepared',
  submitted: 'Submitted to institution',
  acknowledged: 'SGRC receipt acknowledged',
  hearing: 'Hearing recorded',
  decision: 'Decision received',
  appeal: 'Appeal receipt acknowledged',
  closed: 'Closure recorded',
};
const OFFICES = {
  academic: 'Academic office or department',
  examination: 'Controller of Examinations or examination office',
  hostel: 'Warden or university hostel administration',
  accessibility: 'Institution accessibility or disability support office',
  administrative: 'Relevant administrative office or registrar',
};
export const SEED_SOURCES = [{
  id: 'ugc-student-grievance-2023', version: 1, schemaVersion: 1,
  title: 'UGC (Redressal of Grievances of Students) Regulations, 2023',
  authority: 'University Grants Commission', jurisdiction: 'India',
  scope: 'national', kind: 'official', status: 'published',
  url: 'https://www.ugc.gov.in/regulations/UGC_Regulations_Student_Centric',
  detailUrl: 'https://www.sanskrit.nic.in/uploads/2023_07_01_UGC_Notification_SGRC.pdf#page=6',
  appealUrl: 'https://www.sanskrit.nic.in/uploads/2023_07_01_UGC_Notification_SGRC.pdf#page=7',
  publishedOn: '2023-04-11', verifiedOn: '2026-08-09', refreshDays: 180,
  effectiveFrom: '2023-04-11', effectiveTo: '', conflict: false,
}];
export const PORTAL = 'https://samadhaan.ugc.ac.in/';

export function today(now = Date.now()) { return new Date(now).toISOString().slice(0, 10); }
export function addDays(date, days, weekdays = false) {
  if (!isRealDate(date) || !Number.isInteger(days) || days < 0 || days > 366) return '';
  const d = new Date(date + 'T00:00:00Z');
  while (days > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (!weekdays || ![0, 6].includes(d.getUTCDay())) days--;
  }
  return d.toISOString().slice(0, 10);
}
export function sourceState(s, date = today()) {
  if (!s || !s.url) return 'missing';
  if (validateSource(s).length) return 'uncertain';
  if (s.conflict || s.status === 'conflicting') return 'conflicting';
  if (s.status === 'unavailable') return 'unavailable';
  if (s.status !== 'published' || !isRealDate(s.verifiedOn) || s.verifiedOn > date) return 'unverified';
  if (!isRealDate(s.publishedOn) || !isRealDate(s.effectiveFrom) || !isOfficialHigherEdUrl(s.url)) return 'uncertain';
  if (s.effectiveFrom > date || (s.effectiveTo && s.effectiveTo < date)) return 'outdated';
  if (!Number.isInteger(s.refreshDays) || s.refreshDays < 1 || date > addDays(s.verifiedOn, s.refreshDays)) return 'stale';
  return 'current reference';
}
function officialUrl(value, scope) {
  if (isOfficialHigherEdUrl(value)) return true;
  if (scope !== 'institution' || typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && url.hostname.endsWith('.ac.in');
  } catch { return false; }
}
export function validateSource(s) {
  const errors = [];
  if (!s || typeof s !== 'object' || Array.isArray(s)) return ['Source is required.'];
  if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(s.id || '')) errors.push('Invalid source ID.');
  for (const k of ['title', 'authority', 'jurisdiction']) if (typeof s[k] !== 'string' || !s[k].trim() || s[k].length > 200) errors.push('Invalid ' + k + '.');
  for (const k of ['url', 'detailUrl', 'appealUrl']) if (!officialUrl(s[k], s.scope)) errors.push('Invalid official ' + k + '.');
  for (const k of ['publishedOn', 'verifiedOn', 'effectiveFrom']) if (!isRealDate(s[k])) errors.push('Invalid ' + k + '.');
  if (s.effectiveTo && (!isRealDate(s.effectiveTo) || s.effectiveTo < s.effectiveFrom)) errors.push('Invalid effective end.');
  if (s.verifiedOn < s.publishedOn || s.verifiedOn > today()) errors.push('Invalid verification date.');
  if (typeof s.conflict !== 'boolean') errors.push('Invalid conflict flag.');
  if (!['national', 'state', 'institution'].includes(s.scope) || !['official', 'guidance'].includes(s.kind)) errors.push('Invalid source scope or kind.');
  if (s.scope !== 'national' && !s.jurisdiction) errors.push('Jurisdiction required.');
  if (!['published', 'unavailable', 'conflicting', 'retired', 'unverified'].includes(s.status)) errors.push('Invalid source status.');
  if (!Number.isInteger(s.refreshDays) || s.refreshDays < 1 || s.refreshDays > 365) errors.push('Invalid refresh interval.');
  if (s.routes !== undefined) {
    const categories = new Set();
    if (!Array.isArray(s.routes) || s.routes.length > 5) errors.push('Invalid routes.');
    else for (const r of s.routes) {
      if (!r || !Object.hasOwn(CATEGORIES, r.category) || categories.has(r.category)
        || ['firstOffice', 'grievanceOffice', 'appealOffice'].some(k => typeof r[k] !== 'string' || !r[k].trim() || r[k].length > 160)
        || !officialUrl(r.submissionUrl, s.scope)) errors.push('Invalid or duplicate route.');
      categories.add(r?.category);
    }
  }
  if (!Number.isInteger(s.version) || s.version < 1 || s.schemaVersion !== 1) errors.push('Invalid version.');
  return errors;
}
export function routeFor(category, institution, state = '') {
  if (!Object.hasOwn(CATEGORIES, category) || !Object.hasOwn(INSTITUTIONS, institution)) return null;
  return {
    jurisdiction: institution === 'central' ? 'Central public university' : institution === 'state'
      ? (state ? state + ' public university' : 'State public university · state not specified')
      : 'Affiliated college · confirm affiliating university',
    first: OFFICES[category],
    next: 'Institution Student Grievance Redressal Committee (SGRC)',
    appeal: 'Ombudsperson of the university or affiliating university',
    caution: category === 'examination' ? 'Check the examination ordinance. Ombudsperson review of revaluation is limited under the UGC regulations.' :
      category === 'accessibility' ? 'Check the institution accessibility and disability grievance channels. Urgent access needs may need a separate channel.' :
      'Confirm the institution’s published procedure and contact before submitting.',
    sourceId: SEED_SOURCES[0].id,
  };
}
export function applicableSources(sources, institution, state = '', institutionKey = '') {
  return sources.filter(s => s.scope === 'national'
    || (s.scope === 'state' && institution === 'state' && state.trim().toLowerCase() === s.jurisdiction.trim().toLowerCase())
    || (s.scope === 'institution' && institutionKey && institutionKey.toLowerCase() === s.jurisdiction.toLowerCase()));
}
export function configuredRoute(sources, category, institution, state = '', institutionKey = '', date = today()) {
  const eligible = applicableSources(sources, institution, state, institutionKey)
    .filter(s => s.kind === 'official' && s.status !== 'retired' && s.routes?.some(r => r.category === category));
  for (const scope of ['institution', 'state', 'national']) {
    const candidates = eligible.filter(s => s.scope === scope);
    if (candidates.length > 1) return { conflict: true };
    if (candidates.length === 1 && sourceState(candidates[0], date) !== 'current reference') return { unavailable: true };
    if (candidates.length === 1) return { source: candidates[0], route: candidates[0].routes.find(r => r.category === category) };
  }
  return null;
}
export function searchSources(sources, { query = '', scope = '', status = '', kind = '', category = '' } = {}, date = today()) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return sources.filter(s => (!scope || s.scope === scope) && (!status || sourceState(s, date) === status)
    && (!kind || s.kind === kind) && (!category || !s.routes?.length || s.routes.some(r => r.category === category))
    && words.every(w => [s.title, s.authority, s.jurisdiction, s.kind,
      ...(s.routes || []).flatMap(r => [r.category, r.firstOffice, r.grievanceOffice, r.appealOffice])]
      .join(' ').toLowerCase().includes(w)))
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}
export const emptyDraft = () => ({ schemaVersion: 1, category: 'academic', institution: 'state', state: '', institutionKey: '', events: [], reminder: '', notes: '', summary: '' });
export function validateDraft(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return ['Invalid draft.'];
  const errors = [];
  if (d.schemaVersion !== 1 || !routeFor(d.category, d.institution)) errors.push('Choose a valid category and institution.');
  if (typeof d.state !== 'string' || d.state.length > 60 || typeof d.institutionKey !== 'string' || !/^[a-z0-9-]{0,60}$/.test(d.institutionKey) || typeof d.notes !== 'string' || d.notes.length > 1200 || typeof d.summary !== 'string' || d.summary.length > 4000) errors.push('Invalid text length.');
  if (d.state && !STATES.includes(d.state)) errors.push('Choose a listed state or union territory.');
  if (d.reminder && !isRealDate(d.reminder)) errors.push('Invalid reminder date.');
  if (!Array.isArray(d.events) || d.events.length > 50 || d.events.some(e => !e || !Object.hasOwn(STAGES, e.stage) || !isRealDate(e.date) || e.date > today() || typeof e.id !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(e.id))) errors.push('Invalid timeline event.');
  if (Array.isArray(d.events) && new Set(d.events.map(e => e?.id)).size !== d.events.length) errors.push('Duplicate event.');
  if (!scanSensitiveStudentInput({ state: d.state, notes: d.notes, summary: d.summary }).safe) errors.push('Remove sensitive identifiers, contact details or credentials.');
  return errors;
}
export function cleanDraft(d) {
  return { schemaVersion: 1, category: d.category, institution: d.institution, state: d.state,
    institutionKey: d.institutionKey, events: d.events.map(({ id, stage, date }) => ({ id, stage, date })),
    reminder: d.reminder || '', notes: d.notes, summary: d.summary };
}
export function sortedEvents(events) { return [...events].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)); }
export function referenceDates(events, source, date = today()) {
  if (sourceState(source, date) !== 'current reference' || source.kind !== 'official' || source.id !== SEED_SOURCES[0].id || source.version !== 1) return [];
  return sortedEvents(events).flatMap(e => {
    if (e.stage === 'acknowledged') return [{ label: 'SGRC report preferred target (15 weekdays, holidays not excluded)', date: addDays(e.date, 15, true), source: source.detailUrl }];
    if (e.stage === 'decision') return [{ label: 'Appeal reference (15 days from receipt of SGRC decision)', date: addDays(e.date, 15), source: source.detailUrl }];
    if (e.stage === 'appeal') return [{ label: 'Ombudsperson effort target (30 days from receipt of appeal)', date: addDays(e.date, 30), source: source.appealUrl }];
    return [];
  });
}
export function buildSummary(d, source, date = today(), configured = null) {
  const route = routeFor(d.category, d.institution, d.state);
  return [
    'Private grievance preparation summary · ' + date,
    'Category: ' + CATEGORIES[d.category], 'Jurisdiction: ' + route.jurisdiction,
    'Suggested first contact: ' + (configured?.route?.firstOffice || route.first),
    'Next: ' + (configured?.route?.grievanceOffice || route.next),
    'Appeal: ' + (configured?.route?.appealOffice || route.appeal),
    ...(configured?.route ? ['Published channel: ' + configured.route.submissionUrl, citationFooter(configured.source, date)] : []),
    ...(configured?.conflict ? ['Conflicting local routes. Confirm with the institution.'] : []),
    ...(configured?.unavailable ? ['Local source is not current. Confirm with the institution.'] : []),
    route.caution, 'Confirm the published university procedure. No application has been filed.',
    'Action checklist:', '- [ ] Check the published first office and submission channel.',
    '- [ ] Record the receipt date and retain a redacted acknowledgement.',
    '- [ ] Review the decision and confirm any appeal period.',
    '- [ ] Review this summary before sharing externally.',
    'Timeline (user recorded):', ...sortedEvents(d.events).map(e => e.date + ' · ' + STAGES[e.stage]),
    ...(configured?.conflict || configured?.unavailable ? [] : referenceDates(d.events, source, date)).map(r => r.date + ' · ' + r.label + ' · ' + r.source),
    'Reminder: ' + (d.reminder || 'None'), 'Private notes: ' + d.notes,
    'Source: ' + source.title + ' · ' + source.url,
    'Details: ' + source.detailUrl + ' · ' + source.appealUrl,
    'Published ' + source.publishedOn + ' · verified ' + source.verifiedOn + ' · ' + sourceState(source, date),
  ].join('\n');
}

export function citationFooter(source, date = today()) {
  return ['Source citation · ' + date, source.title, source.authority + ' · ' + source.jurisdiction,
    'Published ' + source.publishedOn + ' · verified ' + source.verifiedOn + ' · ' + sourceState(source, date),
    source.url, source.detailUrl, source.appealUrl].join('\n');
}
export function dateStatus(date, current = today()) {
  if (!isRealDate(date)) return 'unknown';
  return date < current ? 'past reference date' : date === current ? 'today' : 'upcoming';
}
