import { validDate, today } from './catalog';
export const personal = ['Unsure', 'Not ready', 'Ready', 'Sent with receipt'];
export const responses = ['No update', 'Requested', 'Marked missing', 'Acknowledged'];
export const stages = [
  'Preparing',
  'Submitted',
  'Correction requested',
  'Refused',
  'Payment pending',
  'Closed',
];
export const benefits = ['Not specified', 'Education', 'Maternity', 'Accident', 'Pension', 'Other'];
const lists = {
  Registration: ['Age proof', 'Address proof', 'Work certificate'],
  Renewal: ['Previous membership', 'Current work certificate', 'Renewal receipt'],
  Benefits: ['Membership record', 'Scheme-specific evidence', 'Claim receipt'],
  'Follow-up': ['Application receipt', 'Board notice', 'Correction receipt'],
  Fees: ['Fee notice', 'Payment receipt'],
};
export function documents(row) {
  const labels = lists[row.topic];
  return row.id === 'mh-register' ? [...labels, 'Identity proof', 'Photographs'] : labels;
}
export function startComparison(row) {
  return {
    stage: stages[0],
    benefit: benefits[0],
    submitted: '',
    reply: '',
    evidence: documents(row).map((label) => ({ label, mine: personal[0], board: responses[0] })),
  };
}
export function validComparison(row, draft, day = today()) {
  const labels = documents(row);
  return (
    stages.includes(draft.stage) &&
    benefits.includes(draft.benefit) &&
    [draft.submitted, draft.reply].every(
      (date) => date === '' || (validDate(date) && date <= day),
    ) &&
    (!draft.submitted || !draft.reply || draft.submitted <= draft.reply) &&
    Array.isArray(draft.evidence) &&
    draft.evidence.length === labels.length &&
    draft.evidence.every(
      (item, i) =>
        item?.label === labels[i] && personal.includes(item.mine) && responses.includes(item.board),
    )
  );
}
export function compare({ mine, board }) {
  if (board === 'Acknowledged')
    return mine === 'Not ready'
      ? 'Check which version the board recorded.'
      : 'Keep the acknowledgement. It does not establish approval.';
  if (board === 'Marked missing' || board === 'Requested') {
    if (mine === 'Sent with receipt')
      return 'Records differ. Ask the board to match the receipt and document version before resending.';
    if (mine === 'Ready')
      return 'Check the requested format, deadline and official correction route.';
    return 'Ask what is missing and whether the board accepts alternative proof.';
  }
  if (mine === 'Sent with receipt') return 'Keep the receipt and check the board’s status channel.';
  return 'Confirm whether this item is required for your case.';
}
export const followUp = {
  Preparing: 'Read the current board checklist before applying.',
  Submitted: 'Check the application status against your receipt. Avoid duplicate submissions.',
  'Correction requested':
    'Compare the notice with your receipt and confirm the correction deadline.',
  Refused: 'Request written reasons and confirm review options and deadlines with the board.',
  'Payment pending':
    'Compare the sanction notice with payment status. Contact the board without sharing bank details here.',
  Closed: 'Keep the closure notice. Ask for clarification if it differs from your records.',
};
