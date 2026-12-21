import {
  FILTER_OPTIONS,
  MAX_ELIGIBILITY_LENGTH,
  MAX_SEARCH_LENGTH,
  SORT_KEYS,
  isSensitiveShareText,
  normalizeText,
} from './searchParams';

const ALLOWED = {
  cat: (value, options) => options.categories.has(value),
  dept: (value, options) => options.departments.has(value),
  mode: (value) => FILTER_OPTIONS.mode.includes(value),
  diff: (value) => FILTER_OPTIONS.diff.includes(value),
  fee: (value) => FILTER_OPTIONS.fee.includes(value),
  speed: (value) => FILTER_OPTIONS.speed.includes(value),
  sort: (value) => SORT_KEYS.includes(value),
  state: (value, options) => options.states.has(value),
  district: (value, options) => options.districts.has(value),
};
const FREE_TEXT_LIMITS = { q: MAX_SEARCH_LENGTH, elig: MAX_ELIGIBILITY_LENGTH };

function makeCatalogueOptions(catalogue = {}) {
  return {
    categories: new Set(Array.isArray(catalogue.categories) ? catalogue.categories : []),
    departments: new Set(Array.isArray(catalogue.departments) ? catalogue.departments : []),
    states: new Set(Array.isArray(catalogue.states) ? catalogue.states : []),
    districts: new Set(Array.isArray(catalogue.districts) ? catalogue.districts : []),
  };
}

export function sanitizeServiceFilterParams(searchParams, catalogue = {}) {
  const rawSearch = typeof searchParams === 'object' && searchParams?.search !== undefined ? searchParams.search : searchParams;
  const source = rawSearch instanceof URLSearchParams
    ? rawSearch
    : new URLSearchParams(typeof rawSearch === 'string' ? rawSearch.replace(/^\?/, '') : '');
  const options = makeCatalogueOptions(catalogue);
  const result = new URLSearchParams();

  for (const [key, rawValue] of source.entries()) {
    if (Object.hasOwn(FREE_TEXT_LIMITS, key)) {
      const value = normalizeText(rawValue, FREE_TEXT_LIMITS[key]);
      if (value && !isSensitiveShareText(value)) result.set(key, value);
      continue;
    }
    if (!Object.hasOwn(ALLOWED, key)) continue;
    const value = rawValue.trim();
    if (value && ALLOWED[key](value, options)) result.set(key, value);
  }
  return result;
}

export function readServiceFilterUrl(locationLike, catalogue = {}) {
  return Object.fromEntries(sanitizeServiceFilterParams(locationLike, catalogue).entries());
}

export function writeServiceFilterUrl(currentSearch, patch = {}, catalogue = {}) {
  const params = sanitizeServiceFilterParams(currentSearch, catalogue);
  for (const [key, rawValue] of Object.entries(patch)) {
    if (!Object.hasOwn(ALLOWED, key) && !Object.hasOwn(FREE_TEXT_LIMITS, key)) continue;
    if (rawValue === null || rawValue === undefined || rawValue === '' || rawValue === 'All'
      || (key === 'sort' && rawValue === 'relevance')) {
      params.delete(key);
      continue;
    }
    params.set(key, String(rawValue));
  }
  return sanitizeServiceFilterParams(params, catalogue).toString();
}

export function getFilterAnnouncement(filters = {}) {
  const labels = Object.entries(filters)
    .filter(([, value]) => value && value !== 'All' && value !== 'relevance')
    .map(([key, value]) => `${key}: ${value}`);
  return labels.length ? `Filters updated. ${labels.join(', ')}.` : 'All service filters cleared.';
}

export function areFilterStatesEqual(left, right) {
  const a = left instanceof URLSearchParams ? left : new URLSearchParams(String(left || '').replace(/^\?/, ''));
  const b = right instanceof URLSearchParams ? right : new URLSearchParams(String(right || '').replace(/^\?/, ''));
  const keys = [...new Set([...a.keys(), ...b.keys()])].sort();
  return keys.every((key) => {
    const leftValues = a.getAll(key).slice().sort();
    const rightValues = b.getAll(key).slice().sort();
    return leftValues.length === rightValues.length && leftValues.every((value, index) => value === rightValues[index]);
  });
}
