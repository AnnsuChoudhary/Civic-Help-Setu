export const IMPACT_TOPICS = [
  ['water', 'Water'], ['air', 'Air'], ['biodiversity', 'Biodiversity'],
  ['traffic', 'Traffic'], ['livelihood', 'Livelihood'], ['health', 'Health'],
];

export const DOCUMENT_KINDS = [
  ['notice', 'Project or hearing notice'], ['summary', 'EIA summary'],
  ['eia', 'EIA report or annexure'], ['corrigendum', 'Corrigendum'],
];

export const EIA_REFERENCES = [
  {
    title: 'EIA Notification, 2006 — paragraph 7 and Appendix IV',
    url: 'https://cpc.parivesh.nic.in/writereaddata/ENV/EnvironmentalImpactAssessmentNotification-2006/so1533.pdf',
    note: 'The original notification describes public consultation and hearing procedures. Check amendments and the project notice.',
  },
  {
    title: 'MoEFCC circular on conduct of public hearings, 9 October 2014',
    url: 'https://parivesh.nic.in/publicdocument/UPLOAD_OM_NOTIFICATION/IA_DOCS/Manual/168_OM_09_10_2014.pdf',
    note: 'The circular describes the hearing role of the concerned state board or UT committee. Confirm current instructions with the authority.',
  },
];

const trim = value => typeof value === 'string' ? value.trim() : '';
const validTopic = value => IMPACT_TOPICS.some(([id]) => id === value);
const validKind = value => DOCUMENT_KINDS.some(([id]) => id === value);

export function isPublicNoticeUrl(value) {
  try {
    const url = new URL(trim(value));
    return url.protocol === 'https:' && !url.username && !url.password &&
      /(?:^|\.)(?:gov|nic)\.in$/i.test(url.hostname);
  } catch {
    return false;
  }
}

export function validDocumentReference(page, section) {
  const p = trim(page);
  const s = trim(section);
  return (!p || /^[1-9]\d{0,6}$/.test(p)) && s.length <= 240 && Boolean(p || s);
}

export function validatePassage(input = {}) {
  const title = trim(input.title);
  const quote = trim(input.quote);
  if (!title || title.length > 200 || !validKind(input.kind) || !isPublicNoticeUrl(input.url))
    return { ok: false, error: 'Enter a document title, type and official HTTPS source link.' };
  if (!validDocumentReference(input.page, input.section))
    return { ok: false, error: 'Enter a positive page number or a section reference.' };
  if (trim(input.pdfPage) && !/^[1-9]\d{0,6}$/.test(trim(input.pdfPage)))
    return { ok: false, error: 'Enter a positive PDF viewer page number.' };
  if (!quote || quote.length > 20000)
    return { ok: false, error: 'Enter the source passage, up to 20,000 characters.' };
  return { ok: true, value: { title, kind: input.kind, url: trim(input.url),
    page: trim(input.page), section: trim(input.section), pdfPage: trim(input.pdfPage), quote } };
}

export function validateEvidence(input = {}) {
  const label = trim(input.label);
  if (!label || label.length > 160 || !validDocumentReference(input.page, input.section))
    return { ok: false, error: 'Enter a private evidence label and a page or section reference.' };
  return { ok: true, value: { label, page: trim(input.page), section: trim(input.section) } };
}

export function referenceLabel(item) {
  return [item.page && 'p. ' + item.page, item.section && 'section ' + item.section].filter(Boolean).join(', ');
}

export function passageLink(passage) {
  const url = new URL(passage.url);
  if (/\.pdf$/i.test(url.pathname) && !url.hash && passage.pdfPage) url.hash = 'page=' + passage.pdfPage;
  return url.toString();
}

export function createCommentDraft({ passage, topic, concern, question, evidence = [] } = {}) {
  if (!passage || !validatePassage(passage).ok || !validTopic(topic) || !trim(concern) || !trim(question) ||
      trim(concern).length > 4000 || trim(question).length > 4000)
    return { ok: false, error: 'Select a source passage and enter your concern and question.' };
  const topicLabel = IMPACT_TOPICS.find(([id]) => id === topic)[1];
  return { ok: true, text: [
    'Impact topic: ' + topicLabel,
    'Source: ' + passage.title + ' (' + referenceLabel(passage) + ')',
    'Source link: ' + passageLink(passage),
    'My concern: ' + trim(concern),
    'My question: ' + trim(question),
    ...evidence.map(e => 'Private evidence reference: ' + e.label + ' (' + referenceLabel(e) + ')'),
  ].join('\n') };
}

export function validateHearingRecord(input = {}) {
  const date = trim(input.date);
  const channel = trim(input.channel);
  const acknowledgement = trim(input.acknowledgement);
  if (!['notice', 'corrigendum'].includes(input.kind) || !isPublicNoticeUrl(input.url) ||
      (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date)) ||
      channel.length > 300 || acknowledgement.length > 300)
    return { ok: false, error: 'Check the notice link, date and record fields.' };
  return { ok: true, value: { kind: input.kind, url: trim(input.url), date, channel, acknowledgement } };
}
