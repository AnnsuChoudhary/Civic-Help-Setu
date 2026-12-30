import { parseIsoDate } from '../forestRightsClaimGuide/schema.js';
import { DISTRICTS, STATES } from './catalog.js';

export const CLAIMS = { ifr: 'Individual forest rights · Form A', cr: 'Community rights · Form B',
  cfr: 'Community forest resource · Form C', unsure: 'Not sure' };
export const GAPS = { acknowledgement: 'Acknowledgement missing', reasons: 'Reasons or order missing',
  evidence: 'Evidence not considered', map: 'Map or extent unclear', other: 'Other or unclear' };
export const EVIDENCE = { records: 'Public or government records', physical: 'Physical features or improvements',
  oral: 'Statements from people familiar with the claim', research: 'Research or customary records', maps: 'Maps or other supporting records' };
export const CHECKS = { pathway: 'Identify the claim or decision type.', reasons: 'Check whether a written acknowledgement or reasons are available.',
  source: 'Confirm the current procedure with the responsible office.' };
export const STAGES = { submitted: 'Submission recorded by you', deficiency: 'Evidence gap recorded by you',
  response: 'Response recorded by you', gram: 'Gram Sabha decision recorded by you',
  sdlc: 'SDLC decision recorded by you', dlc: 'DLC decision recorded by you',
  petition: 'Petition preparation planned locally', followup: 'Follow-up planned locally' };
export const NEXT_GUIDANCE = {
  start: { source: 'submission', text: 'Check the applicable form with the Forest Rights Committee and ask how to obtain a written acknowledgement.' },
  submitted: { source: 'submission', text: 'Keep the acknowledgement privately and ask the committee how to check the next stage.' },
  deficiency: { source: 'evidence', text: 'Ask for the gap and reasons in writing. Discuss available evidence categories and request clarification before responding.' },
  response: { source: 'evidence', text: 'Keep a record of what you provided and ask the responsible committee for its written response.' },
  gram: { source: 'appeal', text: 'Read the written Gram Sabha resolution and check the SDLC petition procedure promptly.' },
  sdlc: { source: 'appeal', text: 'Read the written SDLC decision and check the DLC petition procedure promptly.' },
  dlc: { source: 'appeal', text: 'Seek qualified advice on the written DLC order and any applicable state-specific route.' },
  petition: { source: 'appeal', text: 'Review the draft with the appropriate authority or legal aid. Use the official channel yourself.' },
  followup: { source: 'submission', text: 'Keep any acknowledgement or response privately and verify the next step with the issuing office.' },
};
const NEXT = { start: ['submitted', 'deficiency', 'gram', 'sdlc', 'dlc'], submitted: ['deficiency', 'gram', 'sdlc', 'dlc'],
  deficiency: ['response', 'gram', 'sdlc', 'dlc'], response: ['gram', 'sdlc', 'dlc', 'followup'],
  gram: ['petition', 'sdlc', 'followup'], sdlc: ['petition', 'dlc', 'followup'], dlc: ['petition', 'followup'],
  petition: ['followup', 'sdlc', 'dlc'], followup: [] };
export const createJourney = () => ({ stage: 'start', history: [], evidence: [], checks: [], gap: '', claim: 'unsure' });
export const nextStages = (journey, location = {}) => (NEXT[journey?.stage] || []).filter(stage =>
  !(journey.stage === 'dlc' && stage === 'petition' && !(location.state === 'Maharashtra' && location.scheduled === 'yes')));

export function advance(journey, stage, date, today, location = {}) {
  if (!nextStages(journey, location).includes(stage)) return { error: 'Choose an available next step.' };
  const time = parseIsoDate(date), limit = parseIsoDate(today);
  if (time === null || limit === null || time > limit || date < (journey.history.at(-1)?.date || '')) {
    return { error: 'Enter a valid activity date up to today, in chronological order.' };
  }
  if (stage === 'deficiency' && !Object.hasOwn(GAPS, journey.gap)) return { error: 'Choose the type of missing information.' };
  if (stage === 'petition' && !Object.keys(CHECKS).every(id => journey.checks.includes(id))) {
    return { error: 'Complete the local preparation checklist before planning a petition.' };
  }
  return { journey: { ...journey, stage, history: [...journey.history, { stage, date }] } };
}

export function validLocation(state, district) {
  return STATES.includes(state) && (district === 'other' || (DISTRICTS[state] || []).includes(district));
}

// The national Act and the Maharashtra Scheduled Area notification have different routes.
export function appealRoute({ state, scheduled, decision }) {
  if (decision === 'gram') return { source: 'appeal', target: 'Sub-Divisional Level Committee',
    note: 'Section 6(2) describes a petition against a Gram Sabha resolution. Confirm the decision date and procedure promptly.' };
  if (decision === 'sdlc') return { source: 'appeal', target: 'District Level Committee',
    note: 'Section 6(4) describes a petition against an SDLC decision. Confirm the decision date and procedure promptly.' };
  if (decision === 'dlc' && state === 'Maharashtra' && scheduled === 'yes') return { source: 'mh-scheduled-appeal',
    target: 'Divisional Level Committee · confirm applicability', note: 'A 2020 Maharashtra Scheduled Area notification described this route. Confirm the current notification and coverage with the authority.' };
  if (decision === 'dlc') return { source: 'appeal', target: 'Seek official or legal-aid confirmation',
    note: state === 'Maharashtra' && scheduled === 'unknown' ? 'A Maharashtra Scheduled Area exception may apply. Confirm the area before choosing a route.' :
      'The national Act describes the DLC decision as final. Ask qualified legal aid about any applicable state provision or other remedy.' };
  return { source: null, target: 'Identify the written decision first', note: 'A missing acknowledgement or evidence request is not automatically a rejection or appeal.' };
}

export function summary(journey, location, records) {
  return ['Private forest-rights preparation summary · not an official submission',
    `State: ${location.state || 'Not selected'} · District: ${location.district === 'other' ? 'Not indexed' : location.district || 'Not selected'}`,
    `Claim: ${CLAIMS[journey.claim] || CLAIMS.unsure}`, `Gap category: ${GAPS[journey.gap] || 'Not recorded'}`,
    'Local preparation checks', ...Object.entries(CHECKS).map(([id, label]) => `${journey.checks.includes(id) ? '[x]' : '[ ]'} ${label}`),
    `Evidence categories to discuss: ${journey.evidence.map(id => EVIDENCE[id]).filter(Boolean).join(', ') || 'None selected'}`,
    'Local activity history', ...journey.history.map(h => `${h.date} · ${STAGES[h.stage]} (self-reported)`),
    'Official sources', ...records.map(r => `${r.source.title} · ${r.source.locator} · published ${r.source.published || 'unknown'} · checked ${r.review?.checked || r.source.checked} · editorial ${r.review?.publication || 'unavailable'}${r.review?.pending.length ? ' · correction pending' : ''} · ${r.source.url}`),
    'Confirm the current procedure with the issuing authority or qualified legal aid. No claim or petition was filed here.'].join('\n');
}
