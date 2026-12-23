import { topics } from './catalog';
import { evaluateSourceFreshness, scanSensitiveConsultationInput } from '../../services/environmentalConsultationService';

export const blank = { topic: 'boundary', stage: 'prepare', check: 'unknown', date: '', lat: '', lon: '', notes: '', done: [] };
export const stages = ['prepare', 'compare', 'contacted', 'followup', 'closed'];
export const checks = ['unknown', 'compared', 'failed', 'conflict'];

function validDay(day) {
  return typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day;
}

export function freshness(site, now = new Date()) {
  if (!validDay(site.checked)) return 'unknown';
  const day = now.toISOString().slice(0, 10);
  if (site.validFrom && (!validDay(site.validFrom) || site.validFrom > day)) return 'unknown';
  if (site.validTo && (!validDay(site.validTo) || site.validTo < day)) return 'expired';
  return evaluateSourceFreshness(site.checked, now).freshness;
}

export function validPoint(lat, lon) {
  const coordinate = (value, max) => typeof value === 'string' &&
    /^-?\d{1,3}(\.\d{1,6})?$/.test(value) && Math.abs(Number(value)) <= max;
  return (lat === '' && lon === '') || (coordinate(lat, 90) && coordinate(lon, 180));
}

export function validate(draft) {
  if (!draft || !topics.includes(draft.topic) || !stages.includes(draft.stage) || !checks.includes(draft.check) ||
      !Array.isArray(draft.done) || draft.done.length > 3 || !draft.done.every(i => [0, 1, 2].includes(i))) return 'invalid';
  if (!validPoint(draft.lat, draft.lon)) return 'point';
  if (draft.date !== '' && (!validDay(draft.date) || draft.date > new Date(Date.now() + 19800000).toISOString().slice(0, 10))) return 'date';
  if (typeof draft.notes !== 'string' || draft.notes.length > 800 || scanSensitiveConsultationInput(draft.notes).blocked ||
      /biometric|fingerprint|(?:\d[ -]*){10}/i.test(draft.notes)) return 'sensitive';
  return '';
}

export function offlineFile(site, draft) {
  if (validate(draft)) throw Error('Invalid draft');
  return JSON.stringify({ schema: 1, id: site.id, source: JSON.stringify(site), draft });
}

export function restore(text, site) {
  const saved = JSON.parse(text);
  if (saved?.schema !== 1 || saved.id !== site.id || validate(saved.draft)) throw Error('Invalid file');
  const draft = Object.fromEntries(Object.keys(blank).map(key => [key, saved.draft[key]]));
  const changed = saved.source !== JSON.stringify(site);
  return { changed, draft: changed ? { ...draft, check: 'unknown', stage: 'compare', done: [] } : draft };
}

export function summary(site, draft, tasks) {
  return ['Wetland review · unverified citizen observation · no official submission',
    site.state, site.district, site.name, site.authority, site.portal, site.registry, site.map,
    'Checked ' + site.checked + ' · ' + freshness(site) + ' · revision ' + site.revision,
    'Validity ' + (site.validFrom || 'unknown') + ' / ' + (site.validTo || 'unknown'),
    'Boundary unconfirmed. No determination of encroachment, eligibility or compensation.',
    draft.topic, draft.stage, draft.check, 'Observation date ' + (draft.date || 'unknown'),
    ...tasks.map((task, i) => (draft.done.includes(i) ? '[x] ' : '[ ] ') + task)].join('\n');
}
