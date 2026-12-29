import { authorities, kinds, medicines, recordStatuses } from './catalog.js';

/** @typedef {{authority:string,state:string,district:string,municipality:string,facility:string,medicine:string}} Scope */
/** @typedef {{scope:Scope,kind:string,reference:string,sourceTitle:string,url:string,published:string|null,effective:string|null,expires:string|null,observed:string|null,status:string,quantity:number|null,related:string|null,batch:string|null,outcome:string|null}} RecordInput */
export const REVIEW_DAYS = 90;
export const STOCK_DAYS = 30;
export const DAY_MS = 86400000;
export const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value + 'T00:00:00Z')) &&
  new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
export const dayNumber = value => validDay(value) ? Date.parse(value + 'T00:00:00Z') / DAY_MS : null;
export const today = () => new Date().toISOString().slice(0, 10);
const label = value => typeof value === 'string' && /^[\p{L}][\p{L}\p{M} .'-]{1,79}$/u.test(value);
const title = value => typeof value === 'string' && value.trim().length >= 3 &&
  value.length <= 160 && !/[<>@]/.test(value) && Array.from(value).every(c => c.charCodeAt(0) >= 32);
const code = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,59}$/.test(value);
const optionalDay = value => value === null || validDay(value);
export const validQuantity = n => Number.isSafeInteger(n) && n >= 0 && n <= 1000000000;
const exact = (obj, keys) => obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).every(key => keys.includes(key));

export function officialUrl(value, authority) {
  try {
    if (typeof value !== 'string' || value.length > 1000 || !Object.hasOwn(authorities, authority)) return false;
    const url = new URL(value);
    return url.protocol === 'https:' && authorities[authority].hosts.includes(url.hostname) &&
      !url.port && !url.username && !url.password && url.pathname !== '/' &&
      [...url.searchParams].every(([key, val]) => /^(id|page|tenderId)$/i.test(key) && /^\d{1,15}$/.test(val)) &&
      (!url.hash || /^#page=[1-9]\d*$/.test(url.hash));
  } catch { return false; }
}

export function validScope(scope) {
  return exact(scope, ['authority', 'state', 'district', 'municipality', 'facility', 'medicine']) &&
    Object.hasOwn(authorities, scope.authority) && authorities[scope.authority].state === scope.state &&
    label(scope.district) && label(scope.municipality) && code(scope.facility) &&
    Object.hasOwn(medicines, scope.medicine);
}

export function validateRecord(record, day = today()) {
  if (!exact(record, ['scope', 'kind', 'reference', 'sourceTitle', 'url', 'published', 'effective',
    'expires', 'observed', 'status', 'quantity', 'related', 'batch', 'outcome'])) return false;
  if (!validScope(record.scope) || !kinds.includes(record.kind) || !recordStatuses.includes(record.status) ||
    !code(record.reference) || !title(record.sourceTitle) || !officialUrl(record.url, record.scope.authority) ||
    !validDay(day) || ![record.published, record.effective, record.expires, record.observed].every(optionalDay) ||
    (record.published && record.published > day) || (record.observed && record.observed > day) ||
    (record.observed && record.published && record.observed > record.published) ||
    (record.effective && record.expires && record.expires < record.effective) ||
    !(record.quantity === null || validQuantity(record.quantity)) ||
    !(record.related === null || (typeof record.related === 'string' && /^[a-f0-9]{64}$/.test(record.related))) ||
    !(record.batch === null || code(record.batch)) ||
    (record.kind === 'quality' ? !['not-stated', 'pending', 'released', 'rejected', 'recalled'].includes(record.outcome) : record.outcome !== null)) return false;
  if (record.status === 'published' && (!record.published || !record.effective)) return false;
  if (record.kind === 'stock' && record.status === 'published' && (!record.observed || record.quantity === null)) return false;
  if (record.kind === 'order' && record.related) return false;
  return record.kind === 'stock' || !record.observed;
}

export function validLink(record, target) {
  const preceding = { order: [], receipt: ['order'], quality: ['receipt'],
    stock: ['receipt', 'quality'], notice: ['order', 'receipt', 'quality', 'stock'] };
  return !!target && sameScope(record.scope, target.scope) && preceding[record.kind]?.includes(target.kind) &&
    (!record.batch || !target.batch || record.batch.toLowerCase() === target.batch.toLowerCase());
}

export function scopeKey(scope) {
  return [scope.authority, scope.state, scope.district.trim().toLowerCase(),
    scope.municipality.trim().toLowerCase(), scope.facility.toLowerCase(), scope.medicine].join('|');
}

export function sameScope(a, b) {
  return validScope(a) && validScope(b) && scopeKey(a) === scopeKey(b);
}

export function sourceState(record, day = today()) {
  if (!record || !validDay(day) || !validDay(record.checked)) return 'unavailable';
  if (record.status !== 'published') return record.status;
  if (record.effective > day) return 'future';
  if (record.expires && record.expires < day) return 'expired';
  if (record.checked > day) return 'conflicting';
  if (dayNumber(day) - dayNumber(record.checked) > REVIEW_DAYS) return 'stale';
  if (record.kind === 'stock' && record.observed && dayNumber(day) - dayNumber(record.observed) > STOCK_DAYS) return 'stale';
  return 'published';
}

// A planning scenario assumes constant use and no replenishment. It is never a clinical prediction.
export function estimate(stock, daily, observed, day = today()) {
  if (!validQuantity(stock) || !Number.isFinite(daily) || daily <= 0 || daily > 1000000000 ||
    !validDay(observed) || !validDay(day)) return null;
  const age = dayNumber(day) - dayNumber(observed);
  if (age < 0 || age > STOCK_DAYS) return null;
  return { daysFromObservation: stock / daily, daysFromToday: Math.max(0, stock / daily - age),
    elapsedDays: age, assumption: 'Constant daily use and no deliveries since the observation.' };
}

export function compareVersions(previous, current) {
  if (!previous || !current) return [];
  return ['status', 'url', 'published', 'effective', 'expires', 'observed', 'quantity', 'related', 'sourceTitle', 'batch', 'outcome']
    .filter(key => previous[key] !== current[key]);
}

export function filterRecords(rows, filters) {
  const q = (filters.query || '').trim().toLowerCase();
  return rows.filter(row => {
    const { scope } = row;
    return (!filters.state || scope.state === filters.state) &&
      (!filters.district || scope.district.toLowerCase() === filters.district.toLowerCase()) &&
      (!filters.municipality || scope.municipality.toLowerCase() === filters.municipality.toLowerCase()) &&
      (!filters.medicine || scope.medicine === filters.medicine) &&
      (!filters.kind || row.kind === filters.kind) &&
      (!filters.status || sourceState(row, filters.day) === filters.status) &&
      [scope.state, scope.district, scope.municipality, scope.facility, medicines[scope.medicine]?.name,
        authorities[scope.authority]?.name, row.reference, row.sourceTitle, row.kind].join(' ').toLowerCase().includes(q);
  }).sort((a, b) => filters.sort === 'oldest'
    ? (a.published || '').localeCompare(b.published || '') || a.id.localeCompare(b.id)
    : (b.published || '').localeCompare(a.published || '') || a.id.localeCompare(b.id));
}
