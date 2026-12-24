import { inspectStringForPII } from '../../services/piiLeakageGuardService';
import { areas, today, validDate } from './catalog';
export const fields = {
  issue: [
    'Vehicle or owner mismatch',
    'Signage or location',
    'Payment discrepancy',
    'Duplicate notice',
    'Other clarification',
  ],
  offence: ['Not recorded', 'Speed', 'Signal', 'Parking', 'Helmet or seat belt', 'Other'],
  ownership: ['Not compared', 'Matches record', 'Details differ', 'Transfer needs checking'],
  location: ['Not compared', 'Matches route', 'Different road or direction', 'Unclear'],
  signage: ['Not recorded', 'Visible', 'Obstructed', 'Not seen', 'Unclear'],
  payment: ['Unknown', 'Unpaid', 'Pending', 'Paid', 'Deducted without receipt'],
  court: ['Unknown', 'No referral shown', 'Listed on Virtual Courts', 'Other court named'],
};
export const evidence = [
  'Notice and offence description',
  'Photo or camera timestamp',
  'Vehicle registration or ownership record',
  'Transfer or sale record',
  'Signage and visibility',
  'Road, direction and location context',
  'Payment receipt',
  'Transaction status',
  'Court referral or acknowledgement',
];
export const blank = {
  version: 1,
  incident: '',
  notice: '',
  paidOn: '',
  issue: fields.issue[0],
  offence: fields.offence[0],
  ownership: fields.ownership[0],
  location: fields.location[0],
  signage: fields.signage[0],
  payment: 'Unknown',
  court: 'Unknown',
  items: [],
  note: 'Please check the recorded details and clarify the next step.',
};
export function validate(d) {
  if (
    d?.version !== 1 ||
    typeof d.area !== 'string' ||
    !Object.hasOwn(areas, d.area) ||
    Object.keys(d).some((k) => !Object.hasOwn(blank, k) && k !== 'area') ||
    Object.entries(fields).some(([k, choices]) => !choices.includes(d[k])) ||
    !Array.isArray(d.items) ||
    d.items.some((i) => !evidence.includes(i)) ||
    new Set(d.items).size !== d.items.length
  )
    return 'Invalid checklist or issuer.';
  if (
    [d.incident, d.notice, d.paidOn].some(
      (date) => date !== '' && (!validDate(date) || date > today()),
    )
  )
    return 'Check the dates. Future or invalid dates cannot be saved.';
  if (
    typeof d.note !== 'string' ||
    d.note.length > 600 ||
    /@|\d{5}|\b(?:otp|password|aadhaar)\b/i.test(d.note) ||
    !inspectStringForPII(d.note).clean
  )
    return 'Remove sensitive details or shorten the request.';
  return '';
}
export function advice(d) {
  const lines = [];
  if (!d.incident || !d.notice) lines.push('Dates incomplete. Check the original notice.');
  if (d.incident && [d.notice, d.paidOn].some((x) => x && x < d.incident))
    lines.push('Dates conflict. Compare the originals before proceeding.');
  if (d.payment === 'Unpaid' && (d.paidOn || d.items.includes('Payment receipt')))
    lines.push('Payment records conflict. Check the receipt against this notice.');
  if (
    d.payment === 'Pending' ||
    d.payment === 'Deducted without receipt' ||
    d.issue === 'Payment discrepancy'
  )
    lines.push('Check the transaction with the original payment service before retrying.');
  if (d.court === 'Listed on Virtual Courts')
    lines.push('Check the listed case for a contest option. Keep any acknowledgement.');
  else if (d.court === 'Other court named')
    lines.push('Confirm the procedure with the named court registry.');
  else lines.push('Confirm referral status with the issuer before choosing a grievance route.');
  lines.push(
    {
      'Vehicle or owner mismatch':
        'Compare the vehicle image with registration and transfer records for the incident date.',
      'Signage or location':
        'Compare direction of travel, road markings and visible signs at the recorded time.',
      'Duplicate notice': 'Compare offence, location and time on both notices.',
    }[d.issue] || 'Ask the issuing department to check any differences.',
  );
  return lines;
}
export function summary(d, refs) {
  return [
    'Private checklist · unverified observations · ' + today(),
    areas[d.area],
    d.issue,
    'Notice category · ' + d.offence,
    'Ownership comparison · ' + d.ownership,
    'Location comparison · ' + d.location,
    'Signage · ' + d.signage,
    'Incident · ' + (d.incident || 'Unknown'),
    'Notice · ' + (d.notice || 'Unknown'),
    'Payment · ' + d.payment + ' · ' + (d.paidOn || 'Date unknown'),
    'Court · ' + d.court,
    ...evidence.map((item) => (d.items.includes(item) ? '[x] ' : '[ ] ') + item),
    'Personal request',
    d.note,
    'Preparation tips',
    ...advice(d),
    'Official references',
    ...refs,
    'No payment, grievance or court request was submitted here.',
  ].join('\n');
}
