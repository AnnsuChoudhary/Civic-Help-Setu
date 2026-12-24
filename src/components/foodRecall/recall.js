export const FDA_FEED = 'https://api.fda.gov/food/enforcement.json?limit=20&sort=report_date:desc';
export const FDA_SOURCE = 'https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts';
export const FSSAI_SOURCE = 'https://foscos.fssai.gov.in/food-recall';

const clean = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
const normal = value => clean(value).toLowerCase().normalize('NFKC');
const code = value => {
  const s = clean(value);
  return /^\d{8}$/.test(s) ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6) : '';
};

export function normalizeNotice(raw) {
  const id = clean(raw.recall_number);
  if (!id) return null;
  return {
    id, product: clean(raw.product_description), firm: clean(raw.recalling_firm),
    category: clean(raw.product_type),
    codes: [clean(raw.code_info), clean(raw.more_code_info)].filter(Boolean).join(' · '),
    reason: clean(raw.reason_for_recall), status: clean(raw.status) || 'Unknown',
    published: code(raw.report_date), initiated: code(raw.recall_initiation_date),
    terminated: code(raw.termination_date), authority: 'US Food and Drug Administration',
    source: 'https://api.fda.gov/food/enforcement.json?search=' + encodeURIComponent('recall_number:"' + id + '"'),
  };
}

export function compareLabel(label, notice) {
  const product = normal(label.product);
  const batch = normal(label.batch);
  const words = product.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const description = normal(notice.product);
  const productHits = words.filter(word => description.split(/[^\p{L}\p{N}]+/u).includes(word)).length;
  const escapedBatch = batch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const batchHit = Boolean(batch && new RegExp('(^|[^\\p{L}\\p{N}])' + escapedBatch + '(?=$|[^\\p{L}\\p{N}])', 'u').test(normal(notice.codes)));
  const productHit = words.length > 0 && productHits / words.length >= 0.5;
  const productScore = words.length ? Math.round(50 * productHits / words.length) : 0;
  return {
    score: productScore + (batchHit ? 50 : 0),
    productHit, batchHit,
    possible: productHit || batchHit,
  };
}

export function mergeHistory(previous, incoming, checkedAt) {
  const result = { ...previous };
  for (const notice of incoming) {
    const old = result[notice.id];
    if (!old) result[notice.id] = { notice, versions: [{ checkedAt, notice }] };
    else if (JSON.stringify(old.notice) !== JSON.stringify(notice)) {
      result[notice.id] = { notice, versions: [...old.versions, { checkedAt, notice }] };
    }
  }
  return result;
}

export function noticeState(notice) {
  const status = normal(notice.status);
  if (status === 'withdrawn') return 'Withdrawn · archived';
  if (status === 'terminated' || notice.terminated) return 'Terminated · archived';
  if (status === 'ongoing') return 'Ongoing in FDA record';
  return 'Status requires confirmation';
}

// Only public regulator records are persisted. Label inputs never enter this store.
export const ARCHIVE_KEY = 'civic-public-food-notices-v1';

export function readArchive(storage) {
  try {
    const data = JSON.parse(storage.getItem(ARCHIVE_KEY) || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(([id, entry]) =>
      entry?.notice?.id === id && typeof entry.notice.product === 'string' &&
      Array.isArray(entry.versions) && entry.versions.length > 0));
  } catch { return {}; }
}

export function saveArchive(storage, history) {
  try {
    const entries = Object.entries(history).slice(-200).map(([id, entry]) =>
      [id, { notice: entry.notice, versions: entry.versions.slice(-10) }]);
    storage.setItem(ARCHIVE_KEY, JSON.stringify(Object.fromEntries(entries)));
    return true;
  } catch { return false; }
}
