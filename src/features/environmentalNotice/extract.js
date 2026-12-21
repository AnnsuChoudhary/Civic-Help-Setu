// Keep the surrounding line, including negations, qualifiers and the document it came from.
export const headings = {
  issuer: 'Issuing authority',
  dates: 'Dates and time periods',
  law: 'Cited provisions',
  actions: 'Requested actions',
  route: 'Review or appeal wording',
};
export const maxLength = 30000;
const month =
  '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
const calendar = new RegExp(
  String.raw`\b(?:\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[-./]\d{1,2}[-./]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?[\s-]+${month}[,\s-]+\d{4}|${month}\s+\d{1,2}(?:st|nd|rd|th)?[,\s]+\d{4})\b`,
  'gi',
);
const period =
  /\b(?:within|before|after|from)\s+(?:\d+|[a-z]+)\s+(?:working\s+|calendar\s+)?(?:hours?|days?|weeks?|months?)\b|\b\d+\s+(?:working\s+|calendar\s+)?(?:hours?|days?|weeks?|months?)\b/gi;
const issuerLabel =
  /^(?:issuing authority|issued by|issuer|authority|office of)(?:\s*[:–—-]\s*|\s+)\S|^from\s*:\s*\S/i;
const letterhead =
  /\b(?:pollution control (?:board|committee)|CPCB|SPCB|PCC|national green tribunal|district magistrate|district collector)\b/i;
const provision =
  /\b(?:(?:sections?|sec\.?|rules?|regulations?|clauses?|paragraphs?|para\.?)\s*\(?\d|u\/s\s*\d|[a-z]+\s+act,?\s+\d{4})/i;
const action =
  /\b(?:submit|furnish|reply|respond|appear|attend|show cause|pay|deposit|produce|provide|file a response|comply|directed to|called upon to|explain|hearing|take corrective action)\b/i;
const review =
  /\b(?:appeals?|appealable|appellate|review|reconsideration|revision|objections?|remedy|remedies)\b/i;

export function extract(notice, order) {
  const rows = Object.fromEntries(Object.keys(headings).map((key) => [key, []]));
  const flags = [];
  if (!notice.trim())
    flags.push('Notice missing. Check the original for service details and requested actions.');
  if (!order.trim())
    flags.push('Governing order missing. A review route cannot be verified from the notice alone.');
  for (const [source, text] of [
    ['Notice', notice],
    ['Order', order],
  ]) {
    text.split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line) return;
      const entry = { source, line, number: i + 1 };
      if (
        issuerLabel.test(line) ||
        (line.length <= 180 &&
          letterhead.test(line) &&
          !review.test(line) &&
          !action.test(line) &&
          !/^(?:to|copy|cc|before)\b/i.test(line))
      )
        rows.issuer.push(entry);
      const matches = [...line.matchAll(calendar), ...line.matchAll(period)]
        .sort((a, b) => a.index - b.index)
        .map((m) => m[0]);
      if (matches.length) rows.dates.push({ ...entry, values: matches });
      if (provision.test(line)) rows.law.push(entry);
      if (action.test(line)) rows.actions.push(entry);
      if (review.test(line)) rows.route.push(entry);
    });
  }
  if (!rows.issuer.some((r) => r.source === 'Notice'))
    flags.push('Notice issuer unclear. Check the letterhead, signature and designation.');
  if (rows.issuer.length > 1)
    flags.push(
      'Multiple authority references. Confirm which office signed each document and which receives the reply.',
    );
  if (rows.dates.flatMap((r) => r.values).length > 1)
    flags.push(
      'Several dates or periods appear. Distinguish issue, receipt, hearing and response dates before acting.',
    );
  if (!rows.dates.length)
    flags.push(
      'No date or time period recognised. Check the original and proof of receipt promptly.',
    );
  if (
    notice.trim() &&
    rows.dates.length &&
    !rows.dates.some(
      (r) =>
        r.source === 'Notice' && r.values.some((v) => !/(?:hours?|days?|weeks?|months?)$/i.test(v)),
    )
  )
    flags.push(
      'Notice date unclear. An order date or relative period cannot establish the issue date.',
    );
  if (rows.dates.some((r) => r.values.some((v) => /\d[./-]\d/.test(v))))
    flags.push(
      'Confirm numeric date formats and validity against the original. Do not assume day and month order.',
    );
  if (rows.dates.some((r) => r.values.some((v) => /hours?|days?|weeks?|months?/i.test(v))))
    flags.push(
      'Relative period found. Verify its starting event, counting rules and service date. No deadline has been calculated.',
    );
  if (!rows.law.length)
    flags.push(
      'No cited provision recognised. Request the complete legal reference and any annexures.',
    );
  if (!rows.actions.some((r) => r.source === 'Notice'))
    flags.push('Response action unclear. Check the operative paragraphs and hearing instructions.');
  if (!rows.route.some((r) => r.source === 'Order'))
    flags.push(
      'No review clause recognised in the order. Ask for the applicable provision and forum. Silence does not rule out a remedy.',
    );
  if (rows.route.length > 1)
    flags.push(
      'Multiple review references. Compare the wording, amendments and scope. Do not choose a forum by keyword.',
    );
  if (rows.route.length)
    flags.push(
      'Review references are unverified. Check whether they name a forum, apply to this decision or contain exclusions.',
    );
  return { rows, flags };
}
