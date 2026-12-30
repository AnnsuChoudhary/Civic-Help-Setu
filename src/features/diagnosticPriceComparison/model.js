import { CATEGORIES, CHECKLIST, EVIDENCE, FACILITIES, LOCATIONS, RECORDS, SOURCES, TESTS, POLICY } from './catalog.js';

export const FILTERS = { query:'', location:'', facility:'', test:'', category:'' };
export const SOURCE_STATES = ['historical','undated','verified','unverified','conflicting','unavailable','retired'];
export const REASONS = { stale:'Outdated information', missing:'Missing information', conflict:'Conflicting information', correction:'Other correction' };
const has = (obj,k) => typeof k === 'string' && Object.hasOwn(obj,k);
export function validDate(d) {
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d;
}
export function officialUrl(value, facility) {
  try {
    const u = new URL(value);
    const hosts = { 'aiims-delhi':['www.aiims.edu','aiims.edu'], 'jipmer-puducherry':['jipmer.edu.in','www.jipmer.edu.in'] };
    return u.protocol === 'https:' && !u.username && !u.password && !u.port && !u.search && !u.hash &&
      Boolean(hosts[facility]?.includes(u.hostname));
  } catch { return false; }
}
export function validateSource(s) {
  return Boolean(s && typeof s.id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(s.id) &&
    has(FACILITIES,s.facility) && FACILITIES[s.facility].jurisdiction === s.jurisdiction &&
    typeof s.title === 'string' && s.title.length > 0 && s.title.length <= 140 && !/[<>\n\r@]|\d{7,}/.test(s.title) &&
    s.authority === FACILITIES[s.facility].authority && officialUrl(s.url,s.facility) &&
    (s.publishedOn === null || validDate(s.publishedOn)) && (s.documentDate === null || validDate(s.documentDate)) &&
    validDate(s.verifiedOn) && (!s.publishedOn || s.publishedOn <= s.verifiedOn) &&
    (!s.documentDate || s.documentDate <= s.verifiedOn) &&
    s.schemaVersion === 1 && Number.isSafeInteger(s.version) && s.version > 0 &&
    Number.isInteger(s.refreshDays) && s.refreshDays >= 1 && s.refreshDays <= 365 &&
    SOURCE_STATES.includes(s.status) &&
    (s.status !== 'verified' || (validDate(s.publishedOn) && validDate(s.effectiveFrom) &&
      validDate(s.effectiveTo) && s.effectiveFrom <= s.effectiveTo)) &&
    (s.effectiveFrom == null || validDate(s.effectiveFrom)) && (s.effectiveTo == null || validDate(s.effectiveTo)) &&
    (!s.effectiveFrom || !s.effectiveTo || s.effectiveFrom <= s.effectiveTo) && typeof s.context === 'string' && s.context.length > 0 &&
    s.context.length <= 240 && !/[<>\n\r@]|\d{7,}/.test(s.context));
}
export function validateRecord(r, sources = SOURCES) {
  return Boolean(r && typeof r.id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(r.id) &&
    r.schemaVersion === 1 && Number.isSafeInteger(r.version) && r.version > 0 &&
    sources.some(s => s.id === r.sourceId && validateSource(s)) && has(TESTS,r.test) &&
    has(CATEGORIES,r.category) && (r.price === null || (Number.isSafeInteger(r.price) && r.price >= 0 && r.price <= 1000000)) &&
    ['unknown','listed','not-offered'].includes(r.serviceAvailability) &&
    ['listed','retired'].includes(r.availability) && r.scope === 'Patient category not specified');
}
export function health(s, today = new Date().toISOString().slice(0,10)) {
  if (!validateSource(s) || !validDate(today) || s.verifiedOn > today) return 'unverified';
  if (['retired','unavailable','conflicting'].includes(s.status)) return s.status;
  if ((Date.parse(today)-Date.parse(s.verifiedOn))/86400000 > s.refreshDays) return 'stale';
  if (s.status === 'verified') {
    if (today < s.effectiveFrom) return 'not yet effective';
    if (today > s.effectiveTo) return 'expired';
    return 'dated reference';
  }
  return s.status;
}
export function search(records = RECORDS, sources = SOURCES, filters = FILTERS) {
  const terms = String(filters.query || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  return records.filter(r => validateRecord(r,sources)).filter(r => {
    const s = sources.find(x => x.id === r.sourceId);
    const f = FACILITIES[s.facility];
    return (!filters.location || s.jurisdiction === filters.location) &&
      (!filters.facility || s.facility === filters.facility) && (!filters.test || r.test === filters.test) &&
      (!filters.category || r.category === filters.category) &&
      terms.every(t => [r.id,TESTS[r.test],CATEGORIES[r.category],f.name,LOCATIONS[s.jurisdiction],s.title,s.authority].join(' ').toLowerCase().includes(t));
  }).sort((a,b) => a.test.localeCompare(b.test) || a.id.localeCompare(b.id));
}
export function conflicts(records, sources) {
  const groups = new Map();
  for (const r of records.filter(r => validateRecord(r,sources))) {
    const s = sources.find(x => x.id === r.sourceId);
    if (s.status === 'retired' || r.availability === 'retired') continue;
    const key = [s.facility,r.test,r.scope,s.documentDate || s.publishedOn || 'unknown-period'].join('|');
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(r);
  }
  return new Set([...groups.values()].filter(g =>
    new Set(g.map(r => r.price).filter(p => p !== null)).size > 1 ||
    new Set(g.map(r => r.serviceAvailability).filter(a => a !== 'unknown')).size > 1
  ).flatMap(g => g.map(r => r.id)));
}
export function serviceLabel(record, source, conflicting = false, today = new Date().toISOString().slice(0,10)) {
  if (conflicting || source.status === 'conflicting') return 'Availability conflicting';
  if (record.availability === 'retired' || health(source,today) !== 'dated reference' || record.serviceAvailability === 'unknown')
    return 'Current availability unknown';
  return record.serviceAvailability === 'listed' ? 'Source lists service for this period' : 'Source states service not offered for this period';
}
export function priceLabel(price) { return price === null ? 'Charge unknown' : '₹'+price.toLocaleString('en-IN'); }
export function cleanDraft(input) {
  return { filters:Object.fromEntries(Object.entries({ location:LOCATIONS,facility:FACILITIES,test:TESTS,category:CATEGORIES })
    .map(([k,options]) => [k,has(options,input?.filters?.[k]) ? input.filters[k] : ''])),
    checks:Object.keys(CHECKLIST).filter(k => Array.isArray(input?.checks) && input.checks.includes(k)),
    evidence:Object.keys(EVIDENCE).filter(k => Array.isArray(input?.evidence) && input.evidence.includes(k)) };
}
export function summary(records, sources, checks, date = new Date().toISOString().slice(0,10), allRecords = records, observation = {}) {
  const flagged = conflicts(allRecords,sources);
  return [`Diagnostic price information summary — ${date}`,
    'Published listings only. Confirm current price, eligibility and availability with the facility.',
    `Issue category: ${REASONS[observation.reason] || 'Not selected'}`,
    `Observation date: ${validDate(observation.date) ? observation.date : 'Not provided'}`,
    ...records.map(r => {
      const s = sources.find(x => x.id === r.sourceId);
      return `${TESTS[r.test]} | ${FACILITIES[s.facility].name} | ${priceLabel(r.price)} | ${r.availability === 'retired' ? 'retired' : flagged.has(r.id) ? 'conflicting' : health(s)} | ${r.scope} | ${serviceLabel(r,s,flagged.has(r.id))}`;
    }),
    ...Object.entries(CHECKLIST).map(([k,label]) => `${checks.includes(k) ? '[x]' : '[ ]'} ${label}`),
    'Evidence inventory (self-reported)', ...(observation.evidence || []).map(k => EVIDENCE[k]).filter(Boolean),
    'Sources', ...[...new Set(records.map(r => r.sourceId))].map(id => {
      const s = sources.find(x => x.id === id);
      return `${s.title} | ${s.authority} | ${LOCATIONS[s.jurisdiction]} | published ${s.publishedOn || 'unknown'} | verified ${s.verifiedOn} | document date ${s.documentDate || 'unknown'} | effective ${s.effectiveFrom || 'unknown'} to ${s.effectiveTo || 'unknown'} | ${s.url}`;
    }), `National guidance: ${POLICY.title} | ${POLICY.authority} | published unknown | verified ${POLICY.verifiedOn} | ${POLICY.url}`].join('\n');
}
export function mergeVersions(base, updates) {
  const byId = new Map(base.map(r => [r.id,r]));
  for (const r of updates) if (!byId.has(r.id) || r.version > byId.get(r.id).version) byId.set(r.id,r);
  return [...byId.values()];
}
export function identity(r) { return [r.sourceId,r.test,r.category,r.scope].join('|'); }
