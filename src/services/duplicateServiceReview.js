const text = (value) => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const compact = (value) => text(value).replace(/\s+/g, '');
const tokens = (value) => new Set(text(value).split(/\s+/).filter((part) => part.length > 1));
const jaccard = (left, right) => {
  const a = tokens(left); const b = tokens(right);
  if (!a.size || !b.size) return 0;
  let overlap = 0; for (const token of a) if (b.has(token)) overlap += 1;
  return overlap / (a.size + b.size - overlap);
};
const sourceUrls = (service) => (Array.isArray(service?.officialSources) ? service.officialSources : [])
  .map((source) => { try { const url = new URL(source?.url); return `${url.hostname.toLowerCase()}:${url.pathname.replace(/\/+$/, '')}`; } catch { return ''; } })
  .filter(Boolean);
const sameCategory = (a, b) => text(a?.category) && text(a?.category) === text(b?.category);
const stableIdentity = (a, b) => Boolean(a?.id && b?.id && a.id === b.id);
export function scoreDuplicatePair(a, b, { titleThreshold = 0.82 } = {}) {
  if (!a || !b || a === b || stableIdentity(a, b)) return null;
  const sharedSources = sourceUrls(a).filter((url) => sourceUrls(b).includes(url));
  const titleSimilarity = jaccard(a.name, b.name);
  const exactTitle = compact(a.name) && compact(a.name) === compact(b.name);
  const categoryMatch = sameCategory(a, b);
  const sharedDepartment = text(a.department) && text(a.department) === text(b.department);
  const reasons = [];
  if (sharedSources.length) reasons.push('shared-official-source');
  if (exactTitle) reasons.push('exact-normalized-title');
  else if (titleSimilarity >= titleThreshold) reasons.push('similar-title');
  if (categoryMatch) reasons.push('same-category');
  if (sharedDepartment) reasons.push('same-department');
  const confidence = Math.min(1, (sharedSources.length ? 0.55 : 0) + (exactTitle ? 0.35 : titleSimilarity * 0.3) + (categoryMatch ? 0.07 : 0) + (sharedDepartment ? 0.03 : 0));
  if (!sharedSources.length && titleSimilarity < titleThreshold) return null;
  return { ids: [a.id, b.id], confidence: Number(confidence.toFixed(3)), reasons, sharedSources, reviewOnly: true };
}
export function findPotentialDuplicateServices(services = [], options = {}) {
  if (!Array.isArray(services)) return [];
  const records = services.filter((service) => service && typeof service.id === 'string' && service.id.trim());
  const pairs = [];
  for (let left = 0; left < records.length; left += 1) {
    for (let right = left + 1; right < records.length; right += 1) {
      const match = scoreDuplicatePair(records[left], records[right], options);
      if (match) pairs.push({ ...match, records: [records[left], records[right]] });
    }
  }
  return pairs.sort((a, b) => b.confidence - a.confidence || a.ids.join(':').localeCompare(b.ids.join(':')));
}
export function summarizeDuplicateReview(pairs = []) {
  return { total: pairs.length, highConfidence: pairs.filter((pair) => pair.confidence >= 0.8).length,
    mediumConfidence: pairs.filter((pair) => pair.confidence >= 0.55 && pair.confidence < 0.8).length,
    lowConfidence: pairs.filter((pair) => pair.confidence < 0.55).length,
    automaticChanges: 0, requiresHumanReview: true };
}
export function filterDuplicateReview(pairs = [], query = '') {
  const needle = text(query);
  if (!needle) return pairs;
  return pairs.filter((pair) => pair.records.some((record) => [record.id, record.name, record.department].some((field) => text(field).includes(needle))));
}
