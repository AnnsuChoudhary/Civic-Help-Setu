import { inspectStringForPII } from '../../services/piiLeakageGuardService';
import { areas, validDate, today } from './catalog';

export const sites = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', (letter) => 'Site ' + letter);
export const categories = [
  'Stagnant water',
  'Possible mosquito breeding',
  'Mosquito nuisance',
  'Blocked drain',
  'Water-holding container',
];
export const events = [
  'Observed',
  'Inspection requested',
  'Source reduction requested',
  'Fogging requested',
  'Acknowledgement received',
  'Visit reported',
  'Action reported',
  'Closure reported',
  'No standing water observed',
];
export const evidence = [
  'No evidence recorded',
  'Dated note',
  'Redacted photograph',
  'Complaint receipt',
  'Municipal reply',
  'Action record',
];
export const checklist = {
  dates: 'Check the dates and issue categories against your own notes.',
  evidence: 'Check the evidence inventory and remove identifying details.',
  destination: 'Check the official destination for this municipality.',
  response: 'Compare any reported municipal action with the next observation.',
};
export const assessments = ['Unreviewed', 'Agrees with my notes', 'Disputed by resident'];
export const defaultNote =
  'Please inspect the reported site, check the source of standing water and confirm any action taken.';
export const cleanNote = (text, maxLength = 800) =>
  typeof text === 'string' &&
  text.length <= maxLength &&
  !/(@|\d{5}|\b(?:otp|password|aadhaar)\b)/i.test(text) &&
  inspectStringForPII(text).clean;
export const entry = () => ({
  date: today(),
  kind: events[0],
  category: categories[0],
  proof: evidence[0],
});
export function ordered(entries) {
  return [...entries].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      events.indexOf(a.kind) - events.indexOf(b.kind) ||
      categories.indexOf(a.category) - categories.indexOf(b.category),
  );
}
export function validate(entries) {
  if (!Array.isArray(entries) || entries.length > 100)
    throw Error('Use up to 100 events per site.');
  const keys = new Set();
  for (const item of entries) {
    if (
      !item ||
      Object.keys(item).length !== 4 ||
      !validDate(item.date) ||
      item.date > today() ||
      !events.includes(item.kind) ||
      !categories.includes(item.category) ||
      !evidence.includes(item.proof)
    )
      throw Error('Check event type, category, evidence and date. Future dates are not accepted.');
    const key = [item.date, item.kind, item.category].join('|');
    if (keys.has(key))
      throw Error(
        'This event is already recorded. Edit the existing entry to change its evidence.',
      );
    keys.add(key);
  }
  return ordered(entries);
}
export function recover(data) {
  if (
    ![1, 2].includes(data?.version) ||
    typeof data.area !== 'string' ||
    !Object.hasOwn(areas, data.area) ||
    !sites.includes(data.site) ||
    !cleanNote(data.note) ||
    !Array.isArray(data.entries) ||
    (data.version === 1 && !data.entries.length)
  )
    throw Error('Invalid site draft.');
  const checks = data.version === 1 ? [] : data.checks;
  const assessment = data.version === 1 ? assessments[0] : data.assessment;
  if (!Array.isArray(checks) || !checks.every((id) => typeof id === 'string' && Object.hasOwn(checklist, id)) ||
      new Set(checks).size !== checks.length || !assessments.includes(assessment)) {
    throw Error('Invalid checklist or assessment.');
  }
  return { area: data.area, site: data.site, note: data.note, entries: validate(data.entries), checks, assessment };
}
export function followUp(entries) {
  const sorted = ordered(entries);
  const observations = sorted.filter((item) => item.kind === 'Observed');
  const days = new Set(observations.map((item) => item.date)).size;
  const last = observations.at(-1)?.date;
  const closure = sorted.findLast((item) =>
    ['Action reported', 'Closure reported'].includes(item.kind),
  );
  const clear = sorted.findLast((item) => item.kind === 'No standing water observed');
  let advice = 'Record what you observed, then request an inspection through the official channel.';
  const needsStatus = sorted.some(({ kind }) =>
    kind.endsWith(' requested') || ['Acknowledgement received', 'Visit reported', 'Action reported', 'Closure reported'].includes(kind),
  );
  if (needsStatus)
    advice = 'Use the municipal status channel. Keep the official reference private.';
  if (closure)
    advice =
      'Check the reported action against a later observation. A closure message alone does not verify the site.';
  if (days > 1 && !closure)
    advice = 'Repeat site. Ask the municipality to link the dates and check the underlying source.';
  if (closure && last > closure.date)
    advice =
      'Observation after reported action. Ask for a reinspection and reference the earlier response privately.';
  if (clear && (!last || clear.date > last))
    advice =
      'No standing water was last observed. Keep the timeline for comparison. This is not verified resolution.';
  if (last && clear?.date === last)
    advice = 'Observations differ on the same date. Check the records before drawing conclusions.';
  return { days, advice, topic: needsStatus || days > 1 ? 'Follow-up' : 'Report' };
}
export function summaryBody(draft) {
  const { days, advice } = followUp(draft.entries);
  return [
    'Private municipal follow-up · unverified observations',
    areas[draft.area] + ' · ' + draft.site,
    'Prepared ' + today(),
    'Observation days · ' + days,
    ...ordered(draft.entries).map((e) => [e.date, e.category, e.kind, e.proof].join(' · ')),
    'Suggested follow-up · ' + advice,
    'Resident assessment · ' + (draft.assessment || assessments[0]),
    draft.note,
    'Preparation checklist',
    ...Object.entries(checklist).map(([id, label]) => (draft.checks?.includes(id) ? '[x] ' : '[ ] ') + label),
  ].join('\n');
}
export function summary(draft, references, body = summaryBody(draft)) {
  return [body, 'Official references', ...references, 'Nothing was filed by Civic Help Setu.'].join('\n');
}
