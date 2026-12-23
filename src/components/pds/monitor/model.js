import { VERIFIED_PDS_SHOPS } from '../../../data/pdsShops.js';

export const routes = {
  Delhi: { code: 'DL', period: '2026-12', distribution: 'https://epos.delhi.gov.in/',
    notice: 'https://fsd.delhi.gov.in/sites/default/files/FS/circulars-orders/appeal_no_062022.pdf' },
  Karnataka: { code: 'KA' },
  Maharashtra: { code: 'MH', stock: 'https://www.mahaepos.gov.in/FPS_Stock.jsp',
    registry: 'https://mahaepos.gov.in/dfso_fps_details' },
  'Uttar Pradesh': { code: 'UP' }
};

export const checked = '2026-12-23';
export const categories = ['allocation', 'dealer', 'stock', 'denial'];
export const reasons = ['location', 'correction', 'conflict', 'denial'];
export const statuses = ['draft', 'checked', 'contacted', 'waiting', 'closed'];

export function stale(date, now = Date.now()) {
  const stamp = Date.parse(date);
  return !Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== date ||
    stamp > now || now - stamp >= 30 * 86400000;
}

export function locate(shops, id) {
  if (!Array.isArray(shops) || !shops.length) return { error: 'missing' };
  const matches = shops.filter(shop => !id || shop.id === id);
  if (matches.length !== 1 || !id) return { error: matches.length ? 'choose' : 'missing' };
  const shop = matches[0];
  const route = routes[shop.state];
  if (!route?.code || !shop.district || !shop.auditMetadata) return { error: 'missing' };
  return { shop, route, nfsa: 'https://nfsa.gov.in/State/' + route.code };
}

export function revision(shop) {
  const { sourceUrl, lastVerified, effectiveDate } = shop.auditMetadata;
  const route = routes[shop.state];
  return JSON.stringify([shop.state, shop.district, shop.fpsId, shop.dealerName, sourceUrl,
    lastVerified, effectiveDate, checked, route]);
}

export function validMonth(value, now = Date.now()) {
  return typeof value === 'string' && /^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(value) &&
    value <= new Date(now + 19800000).toISOString().slice(0, 7);
}

export function reportKey(body) {
  const { shop } = locate(VERIFIED_PDS_SHOPS, body?.shopId);
  if (!shop || body.consent !== true || Object.keys(body).length !== 5 ||
      !categories.includes(body.category) || !reasons.includes(body.reason) || !validMonth(body.month) ||
      (body.reason === 'denial' && body.category !== 'denial')) return null;
  return [shop.id, body.month, body.category, body.reason].join('_');
}

export function personal(text) {
  return /@|(?:\d[\s-]*){8}|\b[A-Z]{5}\d{4}[A-Z]\b|\b(?:otp|password|aadhaar|fingerprint|biometric)\b/i.test(text);
}

export const blank = { category: 'allocation', published: '', month: '', progress: 'draft', notes: '', done: [], lookup: 'unknown' };

export function readDraft(text, shop) {
  const data = JSON.parse(text);
  if (data?.schema !== 1 || data.shopId !== shop.id || !categories.includes(data.category) ||
    (data.published !== '' && !validMonth(data.published)) || !statuses.includes(data.progress) || (data.month !== '' && !validMonth(data.month)) ||
    !['unknown', 'found', 'failed', 'conflict'].includes(data.lookup) ||
    typeof data.notes !== 'string' || data.notes.length > 800 || personal(data.notes) ||
    !Array.isArray(data.done) || !data.done.every(i => [0, 1, 2].includes(i))) throw Error('Invalid draft');
  const changed = revision(shop) !== data.revision;
  return { changed, draft: {
    category: data.category, published: data.published, month: data.month, notes: data.notes,
    progress: changed ? 'draft' : data.progress, lookup: changed ? 'unknown' : data.lookup,
    done: changed ? [] : [...new Set(data.done)]
  } };
}
