export const authorities = {
  dda: ['Delhi Development Authority', 'Institutional', 'Delhi', 'dda.gov.in'],
  mpcb: ['Maharashtra Pollution Control Board', 'State', 'Latur, Maharashtra', 'mpcb.gov.in'],
  thane: ['Thane District', 'District', 'Desai, Thane, Maharashtra', 'thane.nic.in']
};

// Manually transcribed public facts only. Increment revision whenever source content changes.
export const notices = [
  {
    schema: 1, id: 'dda-mpd2041', revision: 1, owner: 'dda', title: 'Delhi draft master plan 2041',
    source: 'DDA Advisory Council minutes · 11 April 2022',
    url: 'https://dda.gov.in/sites/default/files/RTI/Minutes%20of%20Advisory%20Council%20of%20DDA%2011.04.2022.pdf#page=2',
    checked: '2026-12-23T03:28:30Z', issued: '2021-06-09', start: '2021-06-09', end: '2021-08-23',
    wording: 'The last date for filing objections/ suggestions was 23.08.2021.'
  },
  {
    schema: 1, id: 'mpcb-7181', revision: 1, owner: 'mpcb', title: 'Shaktipeet Expressway · Package II',
    source: 'MPCB public hearing announcement 7181', url: 'https://mpcb.gov.in/en/node/7181',
    checked: '2026-12-23T03:29:00Z', hearing: '2025-12-23',
    wording: 'The Public hearing is scheduled on 23.12.2025 at 11.30 a.m. At Collector Office, Latur.'
  },
  {
    schema: 1, id: 'thane-desai-2026', revision: 1, owner: 'thane', title: 'Airoli–Katai road · Desai land acquisition',
    source: 'Thane district land acquisition notice',
    url: 'https://thane.nic.in/en/notice/notice-inviting-claims-objections-and-suggestions-from-the-land-owner-or-interested-person-for-land-acquisition-in-the-area-of-mouje-desai-tal-dist-thane-45-00-meter-wide-airoli-katai-road-projec/',
    checked: '2026-12-23T03:28:30Z', listed: '2026-06-16', delisted: '2027-01-15',
    wording: 'Notice inviting claims, objections and suggestions from the land owner or interested person'
  }
];

export const actions = {
  pending: ['approved', 'correction', 'rejected'],
  correction: ['pending', 'rejected'],
  approved: ['correction', 'retired', 'pending'],
  rejected: ['pending'], retired: ['pending']
};

export function validDate(day) {
  return typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}

export function validNotice(n) {
  try {
    const url = new URL(n.url);
    return n.schema === 1 && Number.isSafeInteger(n.revision) && n.revision > 0 &&
      /^[a-z][a-z0-9-]+$/.test(n.id) && Object.hasOwn(authorities, n.owner) &&
      url.protocol === 'https:' && url.host === authorities[n.owner][3] && !url.username && !url.password &&
      [n.title, n.source, n.wording].every(x => typeof x === 'string' && x.trim()) &&
      typeof n.checked === 'string' && validDate(n.checked.slice(0, 10)) && n.checked.endsWith('Z') &&
      Number.isFinite(Date.parse(n.checked)) &&
      [n.issued, n.start, n.end, n.listed, n.delisted, n.hearing].every(d => d === undefined || validDate(d)) &&
      Boolean(n.issued || n.listed || n.hearing) &&
      (!n.end || (n.start && n.start <= n.end)) && (!n.delisted || (n.listed && n.listed <= n.delisted)) &&
      (!n.issued || !n.end || n.issued <= n.end);
  } catch { return false; }
}

export function ingest(records) {
  const seen = new Map();
  for (const item of records) {
    if (!validNotice(item)) throw Error('Invalid source');
    const canonical = item.url.split('#')[0];
    const prior = [...seen.values()].find(n => n.id === item.id || n.url.split('#')[0] === canonical);
    if (!prior) seen.set(item.id, { ...item });
    else if (prior.end !== item.end || prior.start !== item.start || prior.hearing !== item.hearing ||
      prior.owner !== item.owner || prior.url !== item.url || prior.wording !== item.wording ||
      prior.listed !== item.listed || prior.delisted !== item.delisted || prior.issued !== item.issued) prior.conflict = true;
  }
  return [...seen.values()];
}

export function today(now) {
  return new Date(now + 19800000).toISOString().slice(0, 10);
}

export function describe(n, review, now) {
  const date = today(now);
  const days = (n.end || n.hearing || n.delisted) < date ? 90 : 7;
  const flags = [];
  if (n.conflict) flags.push('Conflicting sources');
  if (!n.issued) flags.push('Issue date unknown');
  if (!n.start || !n.end) flags.push('Objection window unknown');
  if (review !== 'approved') flags.push('Review status — ' + review);
  const age = now - Date.parse(n.checked);
  if (age < 0 || age >= days * 86400000) flags.push('Stale or inconsistent check date');
  if (n.end && n.end < date) flags.push('Historical deadline');
  if (n.hearing && n.hearing < date) flags.push('Past hearing');
  if (!flags.length) flags.push(date < n.start ? 'Before window' : date === n.end ? 'Closing date today — check cutoff time' : 'Within recorded dates');
  return flags.join(' · ') + ' · Review interval ' + days + ' days';
}

export function citation(n, status) {
  const [authority, level, place] = authorities[n.owner];
  return [n.title, authority + ' · ' + level + ' · ' + place, n.source, n.url,
    'Issued ' + (n.issued || 'unknown') + ' · Last checked ' + n.checked,
    n.listed && 'Listing only ' + n.listed + ' to ' + n.delisted,
    n.hearing && 'Scheduled hearing ' + n.hearing,
    n.conflict ? 'Window disputed — confirm directly' : 'Objection dates ' + (n.start || 'unknown') + ' to ' + (n.end || 'unknown'),
    n.wording, status].filter(Boolean).join('\n');
}

export function filterNotices(records, { term, owner, place, from, to, order }) {
  const key = n => n.issued || n.listed || n.hearing;
  return records.filter(n => (!owner || n.owner === owner) && (!place || authorities[n.owner][2] === place) &&
    (!from || key(n) >= from) && (!to || key(n) <= to) &&
    citation(n, '').toLowerCase().includes(term.trim().toLowerCase()))
    .sort((a, b) => order === 'deadline' ? (a.end || 'z').localeCompare(b.end || 'z') :
      key(b).localeCompare(key(a)));
}

export async function readEvidence(file) {
  if (!file || file.size > 8192 || !file.size || file.type !== 'text/plain' || !/\.txt$/i.test(file.name)) throw Error();
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()).trim();
  if (!text || /[<>\p{Cc}]/u.test(text.replace(/[\r\n\t]/g, ''))) throw Error();
  return text;
}

export const worksLabels = {
  en: 'Works & objections', hi: 'निर्माण और आपत्तियाँ', bn: 'নির্মাণ ও আপত্তি', ta: 'பணிகள் மற்றும் ஆட்சேபனைகள்'
};
