export const storageKey = 'chs.adEvidence.v1';
export const checklist = {
  source:
    'Identify the advertiser, platform, date and placement. Keep the public link if available.',
  full: 'Preserve the whole ad, including visuals, audio, timestamp and fine print.',
  quote: 'Quote the claim exactly. Separate your observations from the advertiser’s words.',
  comparison: 'Keep the offer terms, product label or receipt that supports your comparison.',
  impact: 'Explain who could be affected and what you want reviewed.',
  privacy:
    'Remove personal details from copies. Keep originals privately and verify the recipient.',
};
export const limits = { url: 2048, advertiser: 150, claim: 2000, context: 1500, references: 800 };
export const initial = {
  url: '',
  advertiser: '',
  date: '',
  claim: '',
  context: '',
  references: '',
  checked: [],
};
export function todayLocal(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
export function problem(data, today = todayLocal()) {
  if (
    !data ||
    Object.entries(limits).some(
      ([k, max]) => typeof data[k] !== 'string' || data[k].length > max,
    ) ||
    typeof data.date !== 'string' ||
    !Array.isArray(data.checked) ||
    data.checked.some((k) => typeof k !== 'string' || !Object.hasOwn(checklist, k))
  )
    return 'These notes are incomplete or damaged.';
  if (data.url.trim()) {
    try {
      const url = new URL(data.url);
      if (
        !/^https?:\/\//i.test(data.url.trim()) ||
        url.username ||
        url.password ||
        /\s/.test(data.url.trim())
      )
        return 'Use a public HTTP or HTTPS link without sign-in details or spaces.';
    } catch {
      return 'Enter a full public link starting with https:// or http://.';
    }
  }
  if (data.date) {
    const day = new Date(data.date + 'T00:00:00Z');
    if (
      !Number.isFinite(day.getTime()) ||
      day.toISOString().slice(0, 10) !== data.date ||
      data.date > today
    )
      return 'Use a valid date no later than today.';
  }
  return '';
}
export function readNotes(raw) {
  const data = JSON.parse(raw);
  if (problem(data)) throw Error('Invalid notes');
  return Object.fromEntries(Object.keys(initial).map((key) => [key, data[key]]));
}
export function buildDraft(data) {
  if (
    problem(data) ||
    !data.claim.trim() ||
    !data.date ||
    !(data.url.trim() || data.advertiser.trim())
  )
    return '';
  return [
    'Subject: Request to review an advertisement',
    'I saw the following advertisement on ' + data.date + '.',
    data.advertiser.trim() && 'Advertiser or placement: ' + data.advertiser.trim(),
    data.url.trim() && 'Ad URL: ' + data.url.trim(),
    'Exact wording: “' + data.claim.trim() + '”',
    data.context.trim() && 'My observations: ' + data.context.trim(),
    data.references.trim() && 'Evidence references: ' + data.references.trim(),
    'Please review the claim in its full context, including any qualifications, and advise on appropriate next steps.',
  ]
    .filter(Boolean)
    .join('\n\n');
}
