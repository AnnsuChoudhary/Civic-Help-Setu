import { CHECKLIST, HEADS, JURISDICTIONS, NATIONAL_REFERENCE, NOTICE_TYPES, SCHOOL_TYPES, SOURCES } from './catalog.js';
import { redactSensitiveText } from '../schoolFeeReceiptDisputeWorkspace/privacy.js';

const has = (obj, key) => typeof key === 'string' && Object.hasOwn(obj, key);
export function validDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
}
export function officialUrl(s) {
  try {
    const u = new URL(s);
    const safeQuery = [...u.searchParams].every(([key,value]) =>
      ['actid','filename','type'].includes(key) && /^[a-zA-Z0-9_.-]{1,150}$/.test(value));
    return safeQuery && u.protocol === 'https:' && !u.username && !u.password && !u.port && !u.hash &&
      /(?:^|\.)(?:gov\.in|nic\.in)$/.test(u.hostname);
  } catch { return false; }
}
const HOSTS = {
  'IN-UP': ['upload.indiacode.nic.in','madhyamikshiksha.upsdc.gov.in'],
  'IN-MH': ['www.indiacode.nic.in','education.maharashtra.gov.in'],
  'IN-TN': ['stationeryprinting.tn.gov.in','www.tn.gov.in'],
};
function jurisdictionUrl(url, jurisdiction) {
  return officialUrl(url) && HOSTS[jurisdiction]?.includes(new URL(url).hostname);
}
export function validateSource(s) {
  if (!s || typeof s !== 'object') return false;
  const safe = v => typeof v === 'string' && v.length > 0 && v.length <= 240 &&
    !/[<>\n\r]/.test(v) && !redactSensitiveText(v).redactedCategories.length;
  return typeof s.id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(s.id) && s.schemaVersion === 1 &&
    Number.isSafeInteger(s.version) && s.version > 0 && has(JURISDICTIONS,s.jurisdiction) &&
    ['title','authority','authorityRoute','scope','note'].every(k => safe(s[k])) &&
    jurisdictionUrl(s.url,s.jurisdiction) && jurisdictionUrl(s.channel,s.jurisdiction) && validDate(s.publishedOn) && validDate(s.verifiedOn) &&
    s.publishedOn <= s.verifiedOn && ['reference','uncertain','conflicting','unavailable','retired'].includes(s.status) &&
    ['statute','fee-order','circular'].includes(s.kind) &&
    ['state','district'].includes(s.level) && typeof s.district === 'string' &&
    (s.level === 'state' ? s.district === '' : /^[a-z0-9-]{1,60}$/.test(s.district)) &&
    (s.effectiveFrom === '' || validDate(s.effectiveFrom)) && (s.effectiveTo === '' || validDate(s.effectiveTo)) &&
    (!s.effectiveFrom || !s.effectiveTo || s.effectiveFrom <= s.effectiveTo) && Number.isInteger(s.refreshDays) && s.refreshDays >= 1 && s.refreshDays <= 365;
}
export function isStale(s, today = new Date().toISOString().slice(0,10)) {
  return !validDate(s?.verifiedOn) || !validDate(today) || s.verifiedOn > today ||
    (Date.parse(today) - Date.parse(s.verifiedOn)) / 86400000 > s.refreshDays;
}
export function sourceHealth(s, today = new Date().toISOString().slice(0,10)) {
  if (!validateSource(s) || !validDate(today) || s.verifiedOn > today) return 'unverified';
  if (s.status !== 'reference') return s.status;
  if (s.effectiveTo && s.effectiveTo < today) return 'expired';
  if (s.effectiveFrom && s.effectiveFrom > today) return 'not yet effective';
  return (Date.parse(today) - Date.parse(s.verifiedOn)) / 86400000 > s.refreshDays ? 'stale' : 'dated reference';
}
export function searchSources(sources = SOURCES, { query = '', jurisdiction = '', status = '', district = '' } = {}, today) {
  const terms = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  return sources.filter(s => (!jurisdiction || s.jurisdiction === jurisdiction) &&
    (!status || (status === 'stale' ? isStale(s,today) : sourceHealth(s,today) === status)) &&
    (!district || s.level === 'state' || s.district === district) &&
    terms.every(term => [s.title,s.authority,s.scope,s.authorityRoute,s.district,JURISDICTIONS[s.jurisdiction]].join(' ').toLowerCase().includes(term)))
    .sort((a,b) => a.jurisdiction.localeCompare(b.jurisdiction) || a.id.localeCompare(b.id));
}
export function classifyNotice({ jurisdiction, schoolType, head, noticeAmount, receiptAmount, sameScope }) {
  if (!has(JURISDICTIONS,jurisdiction) || !has(SCHOOL_TYPES,schoolType) || !has(HEADS,head))
    return { state: 'incomplete', message: 'Select the jurisdiction, school type and fee category.' };
  const money = v => typeof v === 'string' && /^\d{1,8}(?:\.\d{1,2})?$/.test(v);
  if (!sameScope || !money(noticeAmount) || !money(receiptAmount))
    return { state: 'unconfirmed', message: 'Confirm the same school, academic period and fee head, and enter both amounts.' };
  const paise = v => Math.round(Number(v) * 100);
  const difference = (paise(receiptAmount) - paise(noticeAmount)) / 100;
  return { state: difference > 0 ? 'higher' : difference < 0 ? 'lower' : 'equal', difference,
    message: difference > 0 ? 'Receipt amount is higher than the entered notice amount. Ask for clarification.'
      : difference < 0 ? 'Receipt amount is lower than the entered notice amount.' : 'Entered amounts match.' };
}
export function cleanDraft(input) {
  const out = { jurisdiction: '', schoolType: 'unknown', head: 'tuition', checks: [] };
  if (has(JURISDICTIONS,input?.jurisdiction)) out.jurisdiction = input.jurisdiction;
  if (has(SCHOOL_TYPES,input?.schoolType)) out.schoolType = input.schoolType;
  if (has(HEADS,input?.head)) out.head = input.head;
  if (Array.isArray(input?.checks)) out.checks = Object.keys(CHECKLIST).filter(k => input.checks.includes(k));
  return out;
}
export function validAcademicYear(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}$/.test(value) &&
    Number(value.slice(5)) === (Number(value.slice(0,4)) + 1) % 100;
}
export function makeSummary(input, sources, date = new Date().toISOString().slice(0,10)) {
  const result = classifyNotice(input);
  const refs = sources.filter(s => s.jurisdiction === input.jurisdiction);
  return [`School fee clarification summary — ${date}`,
    `Jurisdiction: ${JURISDICTIONS[input.jurisdiction] || (input.jurisdiction === 'other' ? 'Other state or territory' : 'Not selected')}`,
    `School type: ${SCHOOL_TYPES[input.schoolType] || 'Not selected'}`,
    `Fee category: ${HEADS[input.head] || 'Not selected'}`,
    `Notice type: ${NOTICE_TYPES[input.noticeType] || 'Not known'}`,
    `Notice date: ${validDate(input.noticeDate) ? input.noticeDate : 'Not provided'}`,
    `Academic period: ${validAcademicYear(input.academicYear) ? input.academicYear : 'Not provided'}`, result.message,
    ...(result.difference === undefined ? [] : [`Entered notice ₹${input.noticeAmount}; receipt ₹${input.receiptAmount}; difference ₹${result.difference}.`]),
    'These are user-entered observations. No legal finding has been made.',
    'Request: Please clarify the applicable fee order, fee head and billing period.',
    ...Object.entries(CHECKLIST).map(([k,label]) => `${input.checks?.includes(k) ? '[x]' : '[ ]'} ${label}`),
    'Reference sources', ...refs.map(s => `${s.title} | ${s.authority} | ${s.jurisdiction} | published ${s.publishedOn} | verified ${s.verifiedOn} | ${sourceHealth(s,date)}${isStale(s,date) ? ' / verification overdue' : ''} | ${s.url}`),
    `${NATIONAL_REFERENCE.title} | ${NATIONAL_REFERENCE.authority} | published ${NATIONAL_REFERENCE.publishedOn} | verified ${NATIONAL_REFERENCE.verifiedOn} | ${NATIONAL_REFERENCE.url}`,
  ].join('\n');
}

export function sourceIdentity(s) {
  return [s.jurisdiction,s.level,s.district,s.url,s.title.trim().toLowerCase(),s.effectiveFrom,s.effectiveTo].join('|');
}
export function mergeSources(base, updates) {
  const byId = new Map(base.map(s => [s.id,s]));
  for (const s of updates) if (validateSource(s) && (!byId.has(s.id) || s.version > byId.get(s.id).version)) byId.set(s.id,s);
  return [...byId.values()];
}
export function diffVersions(before, after) {
  return [...new Set([...Object.keys(before || {}),...Object.keys(after || {})])].sort()
    .filter(k => before?.[k] !== after?.[k]).map(k => ({ field:k,before:before?.[k] ?? null,after:after?.[k] ?? null }));
}

export function overlappingOrders(sources) {
  const overlaps = new Set();
  const orders = sources.filter(s => s.kind === 'fee-order' && s.status !== 'retired' && s.effectiveFrom && s.effectiveTo);
  for (const a of orders) for (const b of orders) {
    if (a.id !== b.id && a.jurisdiction === b.jurisdiction && a.level === b.level &&
        a.district === b.district && a.scope === b.scope &&
        a.effectiveFrom <= b.effectiveTo && b.effectiveFrom <= a.effectiveTo) {
      overlaps.add(a.id); overlaps.add(b.id);
    }
  }
  return overlaps;
}
