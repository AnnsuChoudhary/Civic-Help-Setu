import { parseDay } from '../../services/issue2356ScholarshipAlertService.js';
import { CITIES } from './catalog.js';

export const CATEGORIES = { construction: 'Construction', roads: 'Roads and dust', waste: 'Waste', monitoring: 'Monitoring' };
export const OBSERVATIONS = { seen: 'A measure was visible', notSeen: 'A measure was not visible', unclear: 'Unable to tell' };
export const EVIDENCE = { found: 'I found a published ward update', missing: 'I could not find a ward update', unsure: 'Not checked or unclear' };
export const CHECKS = { source: 'Read the linked plan and its date.', scope: 'Check whether the location and department match.',
  evidence: 'Compare any published ward update with your observation.' };
const NEXT = { start: ['observed'], observed: ['followup'], followup: ['observed'] };
export const STAGES = { observed: 'Record a private observation', followup: 'Plan an official follow-up' };
export const createCase = () => ({ stage: 'start', history: [], checks: [] });
export const validWard = (city, ward) => {
  const entry = CITIES.find(c => c.id === city);
  return !!entry && (ward === 'unknown' || entry.wards.includes(ward));
};
export const nextSteps = state => NEXT[state?.stage] || [];
export function transition(state, stage, input, today, city) {
  if (!nextSteps(state).includes(stage)) return { error: 'Choose an available next step.' };
  if (!parseDay(input.date) || !parseDay(today) || input.date > today || input.date < (state.history.at(-1)?.date || '')) {
    return { error: 'Enter a valid date up to today, in chronological order.' };
  }
  if (!validWard(city, input.ward) || (stage === 'observed' && (!Object.hasOwn(OBSERVATIONS, input.observation) || !Object.hasOwn(EVIDENCE, input.evidence)))) {
    return { error: 'Choose a matching ward or unknown and an observation category.' };
  }
  if (stage === 'followup' && input.ward !== state.history.at(-1)?.ward) return { error: 'Keep the same ward for this follow-up.' };
  if (stage === 'followup' && !Object.keys(CHECKS).every(id => state.checks.includes(id))) {
    return { error: 'Complete the local review checklist before planning follow-up.' };
  }
  const event = { stage, date: input.date, ward: input.ward, observation: stage === 'observed' ? input.observation : null,
    evidence: stage === 'observed' ? input.evidence : null };
  return { state: { ...state, stage, history: [...state.history, event] } };
}
export function exportSummary(record, city, state, sourceStatus, review) {
  return ['Private air action plan preparation · not an official finding or submission',
    `City: ${city.label}, ${city.state} · ${city.district} · Plan topic: ${record.title}`, `Published scope: ${record.scope}`,
    `Source: ${record.source.title} · ${record.locator}`, `Authority: ${record.source.authority}`,
    `Publication: ${record.source.published || 'not provided'} · checked ${review?.checked || record.source.checked} · source status ${sourceStatus}`,
    record.source.url, 'Local checklist', ...Object.entries(CHECKS).map(([id, text]) => `${state.checks.includes(id) ? '[x]' : '[ ]'} ${text}`),
    'Private observations and planned actions · self-reported', ...state.history.map(h => `${h.date} · ${STAGES[h.stage]} · ward ${h.ward} · ${OBSERVATIONS[h.observation] || 'No observation'} · ${EVIDENCE[h.evidence] || 'No evidence check'}`),
    'A ward observation cannot establish plan completion or a change in air quality. Confirm published outcomes with the authority.'].join('\n');
}
