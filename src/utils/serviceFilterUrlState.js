const ALLOWED = {
  cat: (value, options) => options.categories.has(value),
  dept: (value, options) => options.departments.has(value),
  mode: (value) => ['Online', 'Offline', 'Online / Offline', 'Assisted'].includes(value),
  diff: (value) => ['Easy', 'Medium', 'Hard'].includes(value),
  fee: (value) => ['free', 'paid', 'variable'].includes(value),
  speed: (value) => ['fast', 'medium', 'slow'].includes(value),
  sort: (value) => ['relevance', 'name', 'popular', 'fee', 'speed'].includes(value),
  state: (value, options) => options.states.has(value),
  district: (value, options) => options.districts.has(value),
};
const FREE_TEXT = new Set(['q', 'elig']);
const MAX_TEXT = 120;
export function sanitizeServiceFilterParams(searchParams, catalogue = {}) {
  const source = searchParams instanceof URLSearchParams ? searchParams : new URLSearchParams(searchParams || '');
  const options = {
    categories: new Set(catalogue.categories || []), departments: new Set(catalogue.departments || []),
    states: new Set(catalogue.states || []), districts: new Set(catalogue.districts || []),
  };
  const result = new URLSearchParams();
  for (const [key, raw] of source.entries()) {
    if (FREE_TEXT.has(key)) {
      const value = raw.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, MAX_TEXT);
      if (value && !looksSensitive(value)) result.set(key, value);
      continue;
    }
    if (!Object.hasOwn(ALLOWED, key)) continue;
    const value = raw.trim();
    if (value && ALLOWED[key](value, options)) result.set(key, value);
  }
  return result;
}
function looksSensitive(value) {
  return /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(value)
    || /(?:\+?\d[\s-]?){9,}/.test(value)
    || /\b\d{12}\b/.test(value);
}
export function readServiceFilterUrl(locationLike, catalogue) {
  const params = sanitizeServiceFilterParams(locationLike?.search || '', catalogue);
  return Object.fromEntries(params.entries());
}
export function writeServiceFilterUrl(currentSearch, patch, catalogue) {
  const params = sanitizeServiceFilterParams(currentSearch, catalogue);
  for (const [key, value] of Object.entries(patch || {})) {
    if (value === null || value === undefined || value === '' || value === 'All' || value === 'relevance') params.delete(key);
    else params.set(key, String(value));
  }
  return sanitizeServiceFilterParams(params, catalogue).toString();
}
export function getFilterAnnouncement(filters = {}) {
  const labels = Object.entries(filters).filter(([, value]) => value && value !== 'All' && value !== 'relevance')
    .map(([key, value]) => `${key}: ${value}`);
  return labels.length ? `Filters updated. ${labels.join(', ')}.` : 'All service filters cleared.';
}
export function areFilterStatesEqual(left, right) {
  const a = new URLSearchParams(left || ''); const b = new URLSearchParams(right || '');
  const keys = [...new Set([...a.keys(), ...b.keys()])].sort();
  return keys.every((key) => a.getAll(key).join('|') === b.getAll(key).join('|'));
}
