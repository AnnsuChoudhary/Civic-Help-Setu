import { GUIDE_SOURCE_MAX_AGE_DAYS, INTERNATIONAL_GUIDES } from '../data/internationalServicesGuidesData';

export function getInternationalGuides({ query = '', jurisdiction = 'all', service = 'all' } = {}) {
  const needle = String(query).trim().toLowerCase();
  return INTERNATIONAL_GUIDES.filter((guide) => {
    const matchesText = !needle || [guide.title, guide.summary, guide.warning, ...guide.checklist, ...guide.authorities.map((item) => item.name)]
      .join(' ').toLowerCase().includes(needle);
    const matchesJurisdiction = jurisdiction === 'all' || guide.authorities.some((item) => item.jurisdiction === jurisdiction);
    const matchesService = service === 'all' || guide.id === service;
    return matchesText && matchesJurisdiction && matchesService;
  });
}

export function getGuideProgress(guide, completed = []) {
  const valid = new Set(guide.checklist.map((_, index) => index));
  const done = new Set(completed.filter((index) => valid.has(index)));
  return { completed: done.size, total: guide.checklist.length, percent: guide.checklist.length ? Math.round(done.size / guide.checklist.length * 100) : 0 };
}

export function isGuideSourceStale(lastVerified, now = new Date(), maxAgeDays = GUIDE_SOURCE_MAX_AGE_DAYS) {
  if (!lastVerified) return true;
  const date = new Date(lastVerified);
  if (Number.isNaN(date.getTime()) || date > now) return true;
  return (now.getTime() - date.getTime()) / 86400000 > maxAgeDays;
}

export function isSafeOfficialUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}
