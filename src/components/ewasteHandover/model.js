import {
  containsSensitiveIdentifier,
  parseStrictIsoDate,
} from '../../services/ewasteCollectionService';
import {
  scanSensitiveConsultationInput,
  submitHumanReviewItem,
} from '../../services/environmentalConsultationService';

const checked = '2026-12-23';
const maharashtra = {
  state: 'Maharashtra',
  authority: 'MPCB',
  edition: 'March 2024',
  checked,
  url: 'https://www.mpcb.gov.in/sites/default/files/Establishment%20of%20MPCB/Seniority%20list/2014/Authorised_E-Waste_Recyclers_%26_Refurbishers-March-2024.pdf#page=2',
};
export const areas = [
  {
    ...maharashtra,
    district: 'Nagpur',
    name: 'Suritex Pvt. Ltd. · 15',
    issued: '2021-12-28',
    until: '2026-02-28',
  },
  {
    ...maharashtra,
    district: 'Pune',
    name: 'Sayma E-Waste Solutions · 17',
    issued: '2022-11-16',
    until: '2027-09-30',
  },
  {
    state: 'Tamil Nadu',
    district: 'Chennai',
    authority: 'TNPCB',
    edition: '2025',
    checked,
    name: 'E Cycle Solutions Private Limited · 4',
    issued: null,
    until: null,
    url: 'https://tnpcb.gov.in/PDF/Updates/Whats_New/Recyclers_Directory_2025.pdf#page=63',
  },
];
export const channels = [
  { id: 'recycler' },
  { id: 'lg', name: 'LG India', checked, url: 'https://www.lg.com/in/recycling/' },
  {
    id: 'samsung',
    name: 'Samsung India',
    checked,
    url: 'https://www.samsung.com/in/sustainability/environment/',
  },
];
export const registry = {
  name: 'CPCB · EPR FAQ',
  checked,
  url: 'https://eprewastecpcb.in/assets/PDF/faqewaste.pdf#page=7',
};
export const stages = ['draft', 'contacted', 'handed', 'followup', 'closed'];
export const reasons = ['incomplete_record', 'source_conflict', 'correction'];
export const receipt = ['date', 'recipient', 'items', 'reference'];
export const checklist = (id) => [id === 'recycler' ? 'facility' : 'brand', 'agent', ...receipt];

export function lookup(state, district, id, records = areas) {
  if (!state || !district || !id) return 'empty';
  const channel = channels.find((c) => c.id === id);
  if (!channel || !Array.isArray(records)) return 'failed';
  const matches = records.filter((r) => r?.state === state && r.district === district);
  if (matches.length !== 1) return matches.length ? 'conflict' : 'unknown';
  const area = matches[0];
  if (
    !area.name ||
    !area.authority ||
    !/^https:\/\/(www\.mpcb\.gov\.in|tnpcb\.gov\.in)\//.test(area.url)
  )
    return 'failed';
  return { area, channel };
}

export function freshness(source, now = Date.now()) {
  const today = new Date(now + 330 * 60000).toISOString().slice(0, 10);
  const age = parseStrictIsoDate(today) - parseStrictIsoDate(source.checked);
  if (!Number.isFinite(age) || age < 0 || age >= 90 * 86400000) return 'stale';
  return 'dated';
}

export function validity(area, now = Date.now()) {
  const today = new Date(now + 330 * 60000).toISOString().slice(0, 10);
  if (
    ![area.issued, area.until].every((d) => Number.isFinite(parseStrictIsoDate(d))) ||
    area.issued > area.until ||
    area.issued > today
  )
    return 'unknown';
  return area.until < today ? 'expired' : 'unconfirmed';
}

export function sources({ area, channel }) {
  return channel.id === 'recycler' ? [area, registry] : [area, registry, channel];
}

export function revision(route) {
  return JSON.stringify(sources(route));
}
export function blank() {
  return { stage: 'draft', checks: [], note: '', warning: false };
}
export function validate(data, route) {
  const { stage, checks, note, warning } = data;
  if (
    !stages.includes(stage) ||
    !Array.isArray(checks) ||
    checks.some((k) => !checklist(route.channel.id).includes(k)) ||
    new Set(checks).size !== checks.length ||
    typeof warning !== 'boolean' ||
    typeof note !== 'string' ||
    note.length > 400 ||
    containsSensitiveIdentifier(note) ||
    scanSensitiveConsultationInput(note).blocked ||
    /\d{8}|@|\b(imei|password|otp|serial)\b/i.test(note)
  )
    throw Error('invalid');
  return { stage, checks, note, warning };
}

export function snapshot(data, route) {
  const { area, channel } = route;
  return JSON.stringify({
    version: 1,
    state: area.state,
    district: area.district,
    id: channel.id,
    revision: revision(route),
    data: validate(data, route),
  });
}

export function restore(text, route) {
  const d = JSON.parse(text);
  if (
    d.version !== 1 ||
    typeof d.revision !== 'string' ||
    d.state !== route.area.state ||
    d.district !== route.area.district ||
    d.id !== route.channel.id
  )
    throw Error('invalid');
  const data = validate(d.data, route);
  const changed = d.revision !== revision(route);
  return { changed, data: changed ? { ...data, checks: [], stage: 'draft' } : data };
}

export function summary(data, route, labels) {
  const { area, channel } = route;
  const { stage, checks, warning } = validate(data, route);
  return [
    area.state,
    area.district,
    channel.name || labels.recycler,
    labels[stage],
    labels.personal,
    ...checklist(channel.id).map((k) => (checks.includes(k) ? '[x] ' : '[ ] ') + labels[k]),
    warning ? labels.pause : '',
    labels.caution,
    area.name,
    labels[validity(area)],
    area.issued,
    area.until,
    ...sources(route).map((s) =>
      [s.authority || s.name, s.checked, labels[freshness(s)], s.url].join(' · '),
    ),
  ]
    .filter(Boolean)
    .join('\n');
}

export function requestReview({ area, channel }, reason, storage) {
  if (!reasons.includes(reason)) throw Error('invalid');
  const requests = {
    incomplete_record: 'Verify collection location availability',
    source_conflict: 'Resolve contradictory directory sources',
    correction: 'Check listing for correction',
  };
  return submitHumanReviewItem(
    {
      jurisdictionCode: 'EWASTE-' + area.state + '-' + area.district + '-' + channel.id,
      targetType: reason,
      impactDomain: 'waste',
      officialSourceUrl: area.url,
      summary: [requests[reason], area.district, channel.id, area.checked].join(' · '),
    },
    storage,
  );
}
