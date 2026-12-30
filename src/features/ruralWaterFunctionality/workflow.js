import { istDay, parseDay } from '../../services/issue2356ScholarshipAlertService.js';
import { DISTRICTS, RECORDS, sourceHealth, STATES, validDistrict, validRecord } from './catalog.js';

export const ISSUES = { no_supply: 'No supply observed', irregular: 'Irregular supply observed', leak: 'Visible leak',
  quality: 'Water quality concern', source: 'Source information needs correction', conflict: 'Conflicting information' };
export const CHECKS = { location: 'Confirm the village and Panchayat with the local office.',
  issue: 'Note the dates and type of problem without personal details.', channel: 'Check the official repair or grievance channel.' };
export const STAGES = { prepared: 'Preparation completed', contacted: 'Official channel contacted by you', followup: 'Follow-up planned' };
const NEXT = { start: ['prepared'], prepared: ['contacted', 'followup'], contacted: ['followup'], followup: ['contacted'] };
export const STORAGE_KEY = 'chs.rural-water-functionality.draft.v1';
export const newDraft = () => ({ version: 1, state: '', district: '', body: 'rural', village: '', issue: '', date: '', checks: [], history: [], stage: 'start' });
export const nextStages = draft => NEXT[draft.stage] || [];
const villageValid = v => typeof v === 'string' && (v === '' || (v.length <= 70 && /^[\p{L}\p{M} .'-]+$/u.test(v) && v.trim().length >= 2));
export function validDraft(d, today = istDay(new Date())) {
  if (!d || d.version !== 1 || !['rural', 'urban'].includes(d.body) || !villageValid(d.village) ||
      !(d.state === '' || STATES.includes(d.state)) || !(d.district === '' || validDistrict(d.state, d.district)) ||
      !(d.issue === '' || Object.hasOwn(ISSUES, d.issue)) || !(d.date === '' || !!parseDay(d.date)) ||
      !Array.isArray(d.checks) || d.checks.some(x => !Object.hasOwn(CHECKS, x)) || new Set(d.checks).size !== d.checks.length ||
      !Array.isArray(d.history) || d.history.length > 50 || !Object.hasOwn(NEXT, d.stage)) return false;
  let stage = 'start', previousDate = '';
  for (const event of d.history) {
    if (!event || !NEXT[stage].includes(event.stage) || !parseDay(event.date) || event.date > today || event.date < previousDate) return false;
    stage = event.stage; previousDate = event.date;
  }
  return stage === d.stage && (!d.history.length || (Object.keys(CHECKS).every(id => d.checks.includes(id)) &&
    STATES.includes(d.state) && validDistrict(d.state, d.district) && d.body === 'rural' && Object.hasOwn(ISSUES, d.issue)));
}
export function advance(draft, stage, today = istDay(new Date())) {
  if (!validDraft(draft, today) || !nextStages(draft).includes(stage)) return { error: 'Choose an available next step.' };
  if (!STATES.includes(draft.state) || !validDistrict(draft.state, draft.district) || draft.body !== 'rural' || !Object.hasOwn(ISSUES, draft.issue)) {
    return { error: 'Choose a state, district, rural service and issue first.' };
  }
  if (!parseDay(draft.date) || draft.date > today || draft.date < (draft.history.at(-1)?.date || '') || draft.history.length >= 50) {
    return { error: 'Enter a valid date up to today, in chronological order.' };
  }
  if (stage === 'prepared' && !Object.keys(CHECKS).every(id => draft.checks.includes(id))) return { error: 'Complete the local preparation checklist first.' };
  return { draft: { ...draft, stage, history: [...draft.history, { stage, date: draft.date }] } };
}
// Persist only the known fields. Unknown properties from storage are discarded.
export function cleanDraft(raw, today = istDay(new Date())) {
  if (!validDraft(raw, today)) return null;
  const { version, state, district, body, village, issue, date, stage } = raw;
  return { version, state, district, body, village, issue, date, stage, checks: [...raw.checks], history: raw.history.map(({ stage: s, date: d }) => ({ stage: s, date: d })) };
}
export function draftSummary(draft, includeVillage = false, reviews = {}, today = istDay(new Date())) {
  const lines = ['Private rural water repair preparation · not an official complaint',
    `State: ${draft.state || 'Not selected'} · District: ${draft.district || 'Not selected'}`,
    `Village / Panchayat: ${includeVillage && draft.village ? draft.village : 'Omitted'}`,
    `Issue: ${ISSUES[draft.issue] || 'Not selected'}`, 'Local checklist',
    ...Object.entries(CHECKS).map(([id, text]) => `${draft.checks.includes(id) ? '[x]' : '[ ]'} ${text}`),
    'Self-reported activity', ...draft.history.map(h => `${h.date} · ${STAGES[h.stage]}`), 'Source references'];
  for (const r of RECORDS.filter(r => (r.state === 'India' || r.state === draft.state) && !RECORDS.some(n => n.previous === r.id))) {
    lines.push(`${r.source.title} · ${r.locator} · ${r.state} · published ${r.source.published || 'unknown'} · checked ${reviews[r.id]?.checked || r.source.checked} · ${sourceHealth(r, today, reviews[r.id])} · ${r.source.url}`);
  }
  lines.push('Confirm current local instructions. This tool does not submit or verify repairs.');
  return lines.join('\n');
}
export function validReport(input, today = istDay(new Date())) {
  return !!input && typeof input === 'object' && !Array.isArray(input) &&
    Object.keys(input).sort().join() === 'consent,district,issue,observedOn,recordId,state' && input.consent === true &&
    Object.hasOwn(DISTRICTS, input.state) && DISTRICTS[input.state].includes(input.district) &&
    Object.hasOwn(ISSUES, input.issue) && !!parseDay(input.observedOn) && input.observedOn <= today &&
    RECORDS.some(r => validRecord(r, today) && r.id === input.recordId && !RECORDS.some(n => n.previous === r.id) &&
      ['published', 'historical'].includes(r.status) && (r.state === 'India' || r.state === input.state) && (!r.district || r.district === input.district));
}
export const REPORT_DECISIONS = ['reviewed', 'rejected'];
