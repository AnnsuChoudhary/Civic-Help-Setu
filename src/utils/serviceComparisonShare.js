const MAX_IDS = 3;
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safeList = (value) => Array.isArray(value) ? value : [];

export function encodeServiceComparisonIds(ids = [], availableIds = []) {
  const allowed = new Set(safeList(availableIds));
  const unique = [...new Set(safeList(ids).filter((id) =>
    typeof id === 'string' && ID_PATTERN.test(id) && allowed.has(id)))];
  return unique.slice(0, MAX_IDS);
}

export function buildServiceComparisonUrl(ids, { availableIds = [] } = {}) {
  const safeIds = encodeServiceComparisonIds(ids, availableIds);
  if (safeIds.length < 2) {
    return { url: null, ids: safeIds, error: 'Choose at least two available services to create a comparison link.' };
  }
  const params = new URLSearchParams();
  params.set('compare', safeIds.join(','));
  return { url: `/services?${params.toString()}`, ids: safeIds, error: null };
}

export function parseServiceComparisonUrl(input, availableIds = []) {
  let params;
  try {
    const parsed = new URL(input, 'https://local.invalid');
    params = parsed.searchParams;
  } catch {
    return { ids: [], invalid: ['url'], valid: false };
  }
  const raw = params.get('compare') || params.get('services') || '';
  const requested = raw.split(',').filter(Boolean);
  const allowed = new Set(safeList(availableIds));
  const ids = [];
  const invalid = [];
  for (const id of requested) {
    if (!ID_PATTERN.test(id) || !allowed.has(id)) {
      invalid.push(id);
      continue;
    }
    if (!ids.includes(id) && ids.length < MAX_IDS) ids.push(id);
  }
  return { ids, invalid, valid: ids.length >= 2 };
}

export function removeServiceFromComparisonUrl(input, serviceId) {
  const parsed = new URL(input, 'https://local.invalid');
  const remaining = (parsed.searchParams.get('compare') || parsed.searchParams.get('services') || '')
    .split(',').filter((id) => id && id !== serviceId);
  parsed.searchParams.delete('services');
  if (remaining.length) parsed.searchParams.set('compare', remaining.join(','));
  else parsed.searchParams.delete('compare');
  return parsed.pathname + (parsed.search ? parsed.search : '');
}

export function getComparisonShareAnnouncement(result) {
  if (!result?.url) return result?.error || 'A comparison link could not be created.';
  return `Comparison link ready for ${result.ids.length} services.`;
}
