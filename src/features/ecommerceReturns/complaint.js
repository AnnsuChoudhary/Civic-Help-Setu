export const storageKey = 'chs.ecommerceReturns.v1';
export const reasons = {
  defect: 'Damaged or defective item',
  mismatch: 'Wrong item or different from listing',
  late: 'Late delivery',
  change: 'Change of mind or fit',
  other: 'Other issue',
};
export const replies = {
  silent: 'No reply yet',
  accepted: 'Accepted the request',
  rejected: 'Declined the request',
  inspection: 'Requested a return or inspection',
  processing: 'Reported processing or dispatch',
  redirected: 'Referred me to the platform',
};
export const promises = {
  refund: 'Full refund',
  partial: 'Partial refund',
  replacement: 'Replacement',
  unknown: 'No clear promise',
};
export const evidence = {
  order: 'Order confirmation, invoice and payment proof with sensitive details masked',
  terms: 'Listing and seller terms at checkout, including the category exception and return window',
  delivery: 'Delivery tracking, item photos and packaging if relevant',
  response: 'Support ticket, seller reply and dated promise showing amount or replacement terms',
  pickup: 'Pickup receipt, return tracking and inspection result if applicable',
  status: 'Redacted payment history or replacement tracking showing what remains outstanding',
};
export const empty = {
  ordered: '',
  delivered: '',
  reason: '',
  reply: '',
  promise: '',
  due: '',
  amount: '',
  checked: [],
};
const choices = { reason: reasons, reply: replies, promise: promises };
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
export function validate(data, today = localDay()) {
  if (
    !data ||
    Object.keys(empty).some((k) => k !== 'checked' && typeof data[k] !== 'string') ||
    !Array.isArray(data.checked) ||
    data.checked.some((k) => typeof k !== 'string' || !Object.hasOwn(evidence, k)) ||
    Object.entries(choices).some(([k, options]) => data[k] && !Object.hasOwn(options, data[k]))
  )
    return 'Invalid saved details.';
  for (const key of ['ordered', 'delivered', 'due'])
    if (data[key] && !validDate(data[key])) return 'Check the dates.';
  if (data.ordered > today || data.delivered > today)
    return 'Order and actual delivery dates cannot be in the future.';
  if (data.delivered && data.delivered < data.ordered)
    return 'Delivery cannot be before the order.';
  if (data.due && data.due < data.ordered) return 'The promised date cannot be before the order.';
  if (data.amount && (!/^\d{1,9}(\.\d{1,2})?$/.test(data.amount) || Number(data.amount) <= 0))
    return 'Enter a positive refund amount with at most two decimal places.';
  return '';
}
export function restore(raw) {
  const parsed = JSON.parse(raw);
  if (validate(parsed)) throw Error('Invalid save');
  return Object.fromEntries(Object.keys(empty).map((k) => [k, parsed[k]]));
}
export function draft(data, today = localDay()) {
  if (validate(data, today) || !data.ordered || !data.reason || !data.reply || !data.promise)
    return '';
  const promised = data.promise !== 'unknown';
  const refund = ['refund', 'partial'].includes(data.promise);
  const overdue = promised && data.due && data.due < today;
  return [
    'Subject: Follow-up on my online order dated ' + data.ordered,
    'Issue: ' +
      reasons[data.reason] +
      '. ' +
      (data.delivered ? 'Delivered on ' + data.delivered + '.' : 'Delivery date not recorded.'),
    'Seller response: ' + replies[data.reply] + '.',
    'Resolution discussed: ' +
      promises[data.promise] +
      (refund && data.amount ? ' (₹' + data.amount + ')' : '') +
      (promised && data.due ? ' by ' + data.due : '') +
      '.',
    overdue
      ? 'The promised date has passed. Please investigate the outstanding resolution.'
      : 'Please confirm the current status and expected timeline.',
    refund
      ? 'If the refund was issued, please provide its date and transaction reference.'
      : data.promise === 'replacement'
        ? 'Please confirm pickup arrangements and provide dispatch tracking when available.'
        : 'Please explain the available return, refund or replacement options.',
    'If you decline my request, please identify the applicable terms and explain the reason in writing. Please provide a complaint reference.',
    data.checked.length
      ? 'Records I can provide: ' + data.checked.map((k) => evidence[k]).join(' • ')
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}
