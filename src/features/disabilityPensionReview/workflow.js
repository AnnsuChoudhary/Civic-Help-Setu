import { parseDay } from '../../services/issue2356ScholarshipAlertService.js';

export const CHECKS = [
  { id: 'notice', text: 'Read the notice and identify the issuing office.', needed: true },
  { id: 'route', text: 'Confirm the review or appeal route with that office.', needed: true },
  { id: 'copies', text: 'List the documents the notice actually requests.', needed: true },
  { id: 'access', text: 'Consider an accessible venue, communication or support person.', needed: false },
];
export const SUPPORT = { 'step-free': 'Step-free venue', interpreter: 'Interpreter or communication support',
  'large-print': 'Large print or accessible documents', remote: 'Remote participation if offered', companion: 'Support person if permitted' };
export const STAGES = { draft: 'Not started', reviewed: 'Notice reviewed locally',
  'access-planned': 'Access request planned locally', 'hearing-confirmed': 'Hearing confirmation recorded by you',
  'response-recorded': 'Response recorded by you' };
const NEXT = { draft: ['reviewed'], reviewed: ['access-planned', 'hearing-confirmed', 'response-recorded'],
  'access-planned': ['hearing-confirmed', 'response-recorded'], 'hearing-confirmed': ['response-recorded'], 'response-recorded': [] };
export const createPlan = () => ({ stage: 'draft', checked: [], history: [], noticeDate: null, hearingDate: null,
  preferredDate: null, hearingTime: null, support: [] });
export const nextStages = plan => NEXT[plan?.stage] || [];

export function advance(plan, target, input, today) {
  if (!nextStages(plan).includes(target)) return { error: 'Choose an available next step.' };
  const { date, noticeDate, hearingDate, hearingTime, preferredDate, support = [], confirmed } = input || {};
  if (!parseDay(today) || !parseDay(date) || date > today || date < (plan.history.at(-1)?.date || '')) {
    return { error: 'Use a valid activity date up to today, in chronological order.' };
  }
  if (target === 'reviewed' && (!parseDay(noticeDate) || noticeDate > date)) {
    return { error: 'Enter the notice date shown on your notice, no later than the activity date.' };
  }
  if (target === 'access-planned' && !CHECKS.filter(c => c.needed).every(c => plan.checked.includes(c.id))) {
    return { error: 'Complete the preparation checks first.' };
  }
  if (target === 'access-planned' && ((!Array.isArray(support) || !support.every(s => Object.hasOwn(SUPPORT, s))) ||
      (preferredDate && (!parseDay(preferredDate) || preferredDate < date)))) {
    return { error: 'Check the optional preferred date and access choices.' };
  }
  if (target === 'hearing-confirmed' && (!confirmed || !parseDay(hearingDate) || hearingDate < date)) {
    return { error: 'Enter the hearing date confirmed by the office and confirm that you checked it.' };
  }
  if (target === 'hearing-confirmed' && hearingTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(hearingTime)) {
    return { error: 'Use a valid hearing time or leave it blank.' };
  }
  return { plan: { ...plan, stage: target, noticeDate: target === 'reviewed' ? noticeDate : plan.noticeDate,
    hearingDate: target === 'hearing-confirmed' ? hearingDate : plan.hearingDate,
    hearingTime: target === 'hearing-confirmed' ? hearingTime || null : plan.hearingTime,
    preferredDate: target === 'access-planned' ? preferredDate || null : plan.preferredDate,
    support: target === 'access-planned' ? [...new Set(support)] : plan.support,
    history: [...plan.history, { stage: target, date }] } };
}

export function makeSummary(plan, { state, district }, records, reviewStatus) {
  return [ 'Private preparation summary · not an official submission', `Jurisdiction: ${state || 'Not selected'} / ${district || 'Not selected'}`,
    `Notice date entered locally: ${plan.noticeDate || 'Not recorded'}`, `Hearing date entered locally: ${plan.hearingDate || 'Not confirmed'}`,
    `Hearing time entered locally (IST): ${plan.hearingTime || 'Not recorded'}`, `Preferred date (not booked): ${plan.preferredDate || 'Not recorded'}`,
    `Access preferences: ${plan.support.map(s => SUPPORT[s]).join(', ') || 'Not recorded'}`,
    `Preparation stage: ${STAGES[plan.stage]}`, ...CHECKS.map(c => `${plan.checked.includes(c.id) ? '[x]' : '[ ]'} ${c.text}`),
    'Local activity history', ...plan.history.map(h => `${h.date} · ${STAGES[h.stage]} (self-reported)`),
    'Official reference links', ...records.map(r => `${r.source.title} · ${r.source.url} · Published ${r.source.published || 'unknown'} · Checked ${r.source.checked}`),
    `Editorial service: ${reviewStatus}. Confirm all details with the issuing office. No request has been submitted.` ].join('\n');
}
