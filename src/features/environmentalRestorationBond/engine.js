import { AUTHORITIES, DOCUMENTS, DOCUMENT_TYPES, PROJECTS, SCHEMA_VERSION, SOURCES, SOURCE_STALE_DAYS } from './catalog.js';

const OFFICIAL_HOSTS = new Set(['environmentclearance.nic.in', 'parivesh.nic.in', 'cpc.parivesh.nic.in', 'moef.gov.in', 'www.tourism.rajasthan.gov.in']);
const ID = /^[a-z][a-z0-9-]{2,79}$/;
export const FLAG_REASONS = ['broken-link', 'date-or-version', 'conflicting-records', 'sensitive-content', 'other'];
export const REVIEW_DECISIONS = ['needs-follow-up', 'dismissed', 'correction-requested'];
export const DISCLAIMER = 'This explorer describes published records. Recommendations and requests do not establish release, compliance or approval. Confirm the original documents with the issuing authority.';

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validTimestamp(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value) &&
    validDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 19) === value.slice(0, 19);
}

export function officialUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !OFFICIAL_HOSTS.has(url.hostname) || url.username || url.password || url.port || url.search) return '';
    if (url.hash && !/^#page=[1-9]\d*$/.test(url.hash)) return '';
    return url.toString();
  } catch { return ''; }
}

export function sourceHealth(source, now = new Date().toISOString(), probe = null) {
  if (probe?.state === 'changed') return { state: 'changed', label: 'Source content changed; review required' };
  if (probe?.state === 'unavailable') return { state: 'unavailable', label: 'Source access failed at last check' };
  if (!source || !officialUrl(source.url) || !validTimestamp(source.lastVerifiedAt) || !validTimestamp(now)) {
    return { state: 'missing', label: 'Source metadata incomplete' };
  }
  const age = (Date.parse(now) - Date.parse(source.lastVerifiedAt)) / 86400000;
  if (age < 0) return { state: 'missing', label: 'Verification date is in the future' };
  if (age > SOURCE_STALE_DAYS) return { state: 'stale', label: 'Source review overdue' };
  return { state: 'dated', label: 'Source metadata checked; confirm current notice' };
}

export function validateBundle(bundle) {
  const errors = [];
  if (!bundle || bundle.schemaVersion !== SCHEMA_VERSION ||
      !['authorities', 'projects', 'sources', 'documents'].every(key => Array.isArray(bundle[key]) && bundle[key].length <= 500)) {
    return { valid: false, errors: ['Expected a version 1 bundle with authority, project, source and document arrays.'] };
  }
  for (const key of ['authorities', 'projects', 'sources', 'documents']) {
    const ids = new Set();
    for (const item of bundle[key]) {
      if (!item || !ID.test(item.id || '') || ids.has(item.id)) errors.push('Invalid or duplicate ID in ' + key + '.');
      else ids.add(item.id);
    }
  }
  if (errors.length) return { valid: false, errors };
  const authorities = new Set(bundle.authorities.map(x => x.id));
  const projects = new Set(bundle.projects.map(x => x.id));
  const sources = new Set(bundle.sources.map(x => x.id));
  const docs = new Map(bundle.documents.map(x => [x.id, x]));
  const label = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 500;
  for (const a of bundle.authorities) if (!label(a.name)) errors.push('Authority name is missing.');
  for (const p of bundle.projects) if (![p.name, p.state, p.district].every(label)) errors.push('Project location or name is missing.');
  for (const s of bundle.sources) {
    if (!label(s.title) || !officialUrl(s.url) || !validDate(s.documentDate) ||
        !validTimestamp(s.lastVerifiedAt) || !validTimestamp(s.retrievedAt) ||
        (s.publicationDate != null && !validDate(s.publicationDate)) ||
        (s.checksum != null && !/^[a-f0-9]{64}$/.test(s.checksum)) || !label(s.locator)) {
      errors.push('Invalid source metadata: ' + s.id);
    }
  }
  for (const d of bundle.documents) {
    if (!projects.has(d.projectId) || !authorities.has(d.authorityId) || !sources.has(d.sourceId) ||
        !Object.hasOwn(DOCUMENT_TYPES, d.type) || !validDate(d.date) || !label(d.dateKind) ||
        !label(d.title) || !label(d.summary) || !Number.isSafeInteger(d.version) || d.version < 1 ||
        !Array.isArray(d.relatedIds) || d.relatedIds.some(id => !docs.has(id) || id === d.id) ||
        (d.quote != null && !label(d.quote)) ||
        (d.effectiveFrom != null && !validDate(d.effectiveFrom)) ||
        (d.effectiveTo != null && !validDate(d.effectiveTo)) ||
        (d.effectiveFrom && d.effectiveTo && d.effectiveTo < d.effectiveFrom)) {
      errors.push('Invalid document or relationship: ' + d.id);
      continue;
    }
    if (d.relatedIds.some(id => docs.get(id)?.projectId !== d.projectId)) errors.push('Cross-project link: ' + d.id);
    const previous = docs.get(d.supersedesId);
    if (d.version === 1 ? d.supersedesId != null : !previous || previous.projectId !== d.projectId || previous.type !== d.type || previous.version !== d.version - 1) {
      errors.push('Invalid version chain: ' + d.id);
    }
  }
  const successors = new Set();
  for (const d of bundle.documents.filter(d => d.supersedesId)) {
    if (successors.has(d.supersedesId)) errors.push('Multiple versions supersede ' + d.supersedesId + '.');
    successors.add(d.supersedesId);
  }
  return { valid: errors.length === 0, errors };
}

export const CATALOG = { schemaVersion: SCHEMA_VERSION, authorities: AUTHORITIES, projects: PROJECTS, sources: SOURCES, documents: DOCUMENTS };

// An imported bundle is a private preview. Matching government URLs cannot establish authorship.
export function ingestBundle(existing, incoming) {
  const check = validateBundle(incoming);
  if (!check.valid) return { valid: false, errors: check.errors, bundle: existing };
  const merged = { schemaVersion: SCHEMA_VERSION };
  for (const key of ['authorities', 'projects', 'sources', 'documents']) {
    const byId = new Map(existing[key].map(item => [item.id, item]));
    for (const item of incoming[key]) {
      if (byId.has(item.id) && JSON.stringify(byId.get(item.id)) !== JSON.stringify(item)) {
        return { valid: false, errors: ['Conflicting existing ID: ' + item.id + '. Use a new version ID.'], bundle: existing };
      }
      byId.set(item.id, item);
    }
    merged[key] = [...byId.values()];
  }
  const result = validateBundle(merged);
  return { ...result, bundle: result.valid ? merged : existing };
}

export function selectDocuments(bundle, filters = {}) {
  const projects = new Map(bundle.projects.map(p => [p.id, p]));
  const sources = new Map(bundle.sources.map(s => [s.id, s]));
  const authorities = new Map(bundle.authorities.map(a => [a.id, a]));
  const query = String(filters.query || '').toLowerCase().trim();
  return bundle.documents.map(d => ({ ...d, project: projects.get(d.projectId), source: sources.get(d.sourceId), authority: authorities.get(d.authorityId) }))
    .filter(d => (!filters.state || d.project.state === filters.state) &&
      (!filters.project || d.projectId === filters.project) && (!filters.type || d.type === filters.type) &&
      (!filters.authority || d.authorityId === filters.authority) &&
      (!query || [d.title, d.summary, d.project.name, d.project.district, d.project.state, d.authority.name, DOCUMENT_TYPES[d.type]].join(' ').toLowerCase().includes(query)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

export function releaseLabel(documents, projectId, trustedIds = new Set()) {
  const orders = documents.filter(d => d.projectId === projectId && d.type === 'release-order' && trustedIds.has(d.id));
  return orders.length ? 'Release order indexed; inspect its scope and date' : 'No authority release order indexed';
}

export function buildExport(bundle, filters = {}, now = new Date().toISOString(), trustedIds = new Set()) {
  const selected = selectDocuments(bundle, filters);
  const documents = new Map(bundle.documents.map(d => [d.id, d]));
  const included = new Set();
  const include = id => {
    if (!id || included.has(id) || !documents.has(id)) return;
    included.add(id);
    const doc = documents.get(id);
    [...doc.relatedIds, doc.supersedesId].forEach(include);
  };
  selected.forEach(d => include(d.id));
  const linked = bundle.documents.filter(d => included.has(d.id));
  const referenced = key => new Set(linked.map(d => d[key]));
  const projectIds = referenced('projectId');
  const authorityIds = referenced('authorityId');
  const sourceIds = referenced('sourceId');
  return {
    schemaVersion: SCHEMA_VERSION, exportedAt: now, disclaimer: DISCLAIMER,
    methodology: 'Chronological source references. Recommendations do not establish release. Imported records remain unverified.',
    authorities: bundle.authorities.filter(a => authorityIds.has(a.id)),
    projects: bundle.projects.filter(p => projectIds.has(p.id)),
    sources: bundle.sources.filter(s => sourceIds.has(s.id)),
    documents: linked,
    records: selected.map(d => ({
      ...d, provenance: trustedIds.has(d.id) ? 'curated source reference' : 'unverified local import',
      sourceHealth: sourceHealth(d.source, now).state,
    })),
  };
}
