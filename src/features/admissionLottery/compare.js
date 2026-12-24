import { inspectStringForPII } from '../../services/piiLeakageGuardService';
import { validDate, today } from './catalog';

export const results = [
  'Unavailable',
  'Provisional selection',
  'Waitlisted',
  'Not selected',
  'Verification pending',
  'Refusal notice',
];
export const checks = ['Not checked', 'Matches', 'Different', 'Missing'];
export const fields = [
  'School and session',
  'Entry class',
  'Priority or quota',
  'Round and list date',
  'Receipt reference',
];
export const evidence = [
  'Submission receipt',
  'Original notice',
  'Own result extract',
  'Correction acknowledgement',
  'Written reply',
];
export const decisions = ['No written decision', 'School reply', 'Local authority decision'];
export const purposes = [
  'School clarification',
  'Written RTE complaint',
  'Section 32 appeal preparation',
];
export const templates = [
  'Please confirm which notice, priority rule and draw round were used. Please provide any correction or review procedure and its deadline in writing.',
  'To the competent local authority, please examine the RTE concern described below against the published notice and provide a reasoned written decision.',
  'To the competent child rights commission or prescribed authority, please review the local authority decision and the supporting records below. I request a written explanation and appropriate correction if warranted.',
];
export const safeNote = (text) =>
  typeof text === 'string' &&
  text.length <= 1200 &&
  inspectStringForPII(text).clean &&
  !/(@|\d{5}|\b(?:password|otp|aadhaar)\b)/i.test(text);
export function blank() {
  return {
    version: 1,
    date: today(),
    submitted: '',
    purpose: purposes[0],
    decided: '',
    published: '',
    round: 'Unknown',
    result: results[0],
    decision: decisions[0],
    checks: fields.map(() => checks[0]),
    evidence: [],
    note: templates[0],
  };
}
export const rounds = ['Unknown', 'First list', 'Later list', 'Waiting list'];
export function validRecord(d, day = today()) {
  return (
    d?.version === 1 &&
    validDate(d.date) &&
    d.date <= day &&
    [d.submitted, d.published, d.decided].every((x) => x === '' || (validDate(x) && x <= d.date)) &&
    (!d.submitted || !d.published || d.submitted <= d.published) &&
    (!d.submitted || !d.decided || d.submitted <= d.decided) &&
    purposes.includes(d.purpose) &&
    (d.purpose !== purposes[2] || d.decision === decisions[2]) &&
    results.includes(d.result) &&
    decisions.includes(d.decision) &&
    rounds.includes(d.round) &&
    Array.isArray(d.checks) &&
    d.checks.length === fields.length &&
    d.checks.every((c) => checks.includes(c)) &&
    Array.isArray(d.evidence) &&
    d.evidence.length === new Set(d.evidence).size &&
    d.evidence.every((x) => evidence.includes(x)) &&
    safeNote(d.note)
  );
}
const steps = {
  Unavailable:
    'Ask the school when and where the applicable list was posted. An absent result is inconclusive.',
  'Provisional selection':
    'Confirm reporting and document verification steps. A provisional entry does not guarantee admission.',
  Waitlisted: 'Check for a dated vacancy update and the next list. A waitlist is not an offer.',
  'Not selected':
    'Ask which priority group and draw list were used. Non-selection alone does not show an error.',
  'Verification pending': 'Request the exact deficiency, accepted evidence and correction window.',
  'Refusal notice':
    'Keep the written reasons and confirm any review authority and deadline in the notice.',
};
export function questions(d) {
  const actions = [steps[d.result]];
  if (d.purpose === purposes[2]) {
    if (!d.evidence.includes('Written reply') || !d.decided)
      actions.push(
        'Locate the written local authority decision and check its date before proceeding.',
      );
    actions.push(
      'Describe the disputed finding, the supporting record and the remedy sought. Omit identifying details here.',
    );
  }
  if (!d.evidence.includes(evidence[0]))
    actions.push('Ask the school how to retrieve proof of submission before comparing lists.');
  d.checks.forEach((value, i) => {
    if (value === 'Different')
      actions.push(fields[i] + ' differs. Please reconcile the receipt with the dated list.');
    if (value === 'Missing')
      actions.push(fields[i] + ' is missing. Please confirm the official entry.');
  });
  actions.push(
    d.decision === 'Local authority decision'
      ? 'If this is a decision on a Section 32 complaint, confirm the appeal body and filing deadline with the relevant state authority.'
      : 'Confirm any school-level review first. A school result alone is not a local authority decision under Section 32.',
  );
  return actions;
}
