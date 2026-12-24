export const kinds = ['project', 'tender', 'award', 'work_order', 'variation', 'inspection', 'completion'];
export const states = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];
export const tracked = ['amount', 'date', 'scope', 'contractor'];
export const nhaiUrl = 'https://nhai.gov.in/nhai/sites/default/files/mix_file/MIS_Awarded_year_03-02-2025.pdf';

// NHAI award report, page 1, row 1. Hash calculated from the retrieved PDF.
export const seed = [{
  id: 'nhai-2025-row-1', series: 'nhai-2025-row-1', project: 'NH-16 maintenance, Andhra Pradesh',
  kind: 'award', date: '2024-07-02', amount: 78.15, currency: 'INR crore',
  scope: 'Strengthening and major maintenance of Anandapuram–Visakhapatnam–Anakapalle and Ranastalam portions',
  contractor: 'Shiva Buildtech Pvt. Ltd.', state: 'Andhra Pradesh',
  source: { url: nhaiUrl, authority: 'National Highways Authority of India', locator: 'Page 1, row 1',
    sha256: '6f030911d5dff9b8c8e7ca0f79b7f28440b035de281169793f2f05785a983296',
    retrieved: '2026-12-24T10:47:59Z' },
  relationship: 'inferred', origin: 'curated',
}];

function publicUrl(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && !url.username && !url.password &&
      /(^|\.)(gov\.in|nic\.in)$/.test(url.hostname);
  } catch { return false; }
}

const short = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 500;
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export function validateRecord(r) {
  if (!r || !['id', 'series', 'project', 'state'].every(key => short(r[key])) ||
      !states.includes(r.state) || !kinds.includes(r.kind) || !date(r.date) || !['verified', 'inferred'].includes(r.relationship) ||
      !r.source || !publicUrl(r.source.url) || !short(r.source.authority) || !short(r.source.locator) ||
      !/^[a-f0-9]{64}$/.test(r.source.sha256) || !short(r.source.retrieved) ||
      Number.isNaN(Date.parse(r.source.retrieved)) ||
      (r.amount != null && (!Number.isFinite(r.amount) || r.amount < 0 || r.currency !== 'INR crore')) ||
      ['scope', 'contractor'].some(key => r[key] != null && !short(r[key]))) return null;
  // Keep only the documented fields. Imported relationship assertions require review.
  return {
    id: r.id, series: r.series, project: r.project, kind: r.kind, date: r.date,
    amount: r.amount ?? null, currency: r.amount == null ? null : r.currency,
    scope: r.scope ?? null, contractor: r.contractor ?? null, state: r.state,
    source: { url: r.source.url, authority: r.source.authority, locator: r.source.locator,
      sha256: r.source.sha256, retrieved: r.source.retrieved },
    relationship: 'inferred', origin: 'imported',
  };
}

export function differences(previous, next) {
  if (!previous || previous.series !== next.series || previous.kind !== next.kind) return [];
  return tracked.filter(key => (previous[key] ?? null) !== (next[key] ?? null))
    .map(key => ({ field: key, before: previous[key] ?? null, after: next[key] ?? null }));
}

export function previousVersion(records, record) {
  const versions = records.filter(r => r.id !== record.id && r.series === record.series &&
    r.kind === record.kind && r.project === record.project &&
    Date.parse(r.source.retrieved) < Date.parse(record.source.retrieved));
  return versions.sort((a, b) => Date.parse(b.source.retrieved) - Date.parse(a.source.retrieved))[0];
}

export function addRecord(records, record) {
  if (records.some(r => r.id === record.id)) throw new Error('Duplicate record ID');
  return [...records, record];
}

export function sourceBundle(records, reviews) {
  return { schemaVersion: 1, exportedAt: new Date().toISOString(), records,
    reviews: reviews.filter(review => records.some(r => r.id === review.recordId)) };
}

export async function hashDocument(file) {
  const bytes = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
