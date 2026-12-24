import {
  scanSensitiveConsultationInput,
  submitHumanReviewItem,
} from '../../services/environmentalConsultationService';

const goa = {
  state: 'Goa',
  notice: 'https://dip.goa.gov.in/govt-permits-loudspeakers-in-night-hours-on-special-days/',
  complaint: 'https://citizen.goapolice.gov.in/citizen-services',
  checked: '2026-12-23',
  period: '2026',
};
export const districts = [
  {
    ...goa,
    district: 'North Goa',
    authority: 'Collector / Sub-Divisional Officer',
    office: 'https://northgoa.gov.in/service/sound-permission/',
  },
  {
    ...goa,
    district: 'South Goa',
    authority: 'South Goa Collector',
    office: 'https://www.goa.gov.in/wp-content/uploads/2026/05/Citizen-Charter-SGD.pdf#page=49',
  },
  {
    state: 'Delhi',
    district: 'New Delhi',
    authority: 'Sub-Divisional Police Officer',
    notice:
      'https://environment.delhi.gov.in/sites/default/files/environment/circulars-orders/16.10.2025_noise_doe_broucher.pdf#page=1',
    office: 'https://ngms.delhi.gov.in/pdf_files/noise_rules_2000.pdf',
    complaint: 'https://ngms.delhi.gov.in/EntryComplaint.aspx',
    checked: '2026-12-23',
    period: null,
  },
];

export function lookup(state, district, records = districts) {
  if (!state || !district) return 'incomplete';
  if (!Array.isArray(records)) return 'failed';
  const matches = records.filter((r) => r.state === state && r.district === district);
  if (matches.length > 1) return 'conflict';
  return matches[0] || 'unknown';
}

export function stale(date, now = Date.now()) {
  const time = Date.parse(date + 'T00:00:00Z');
  return (
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== date ||
    now < time ||
    now - time >= 30 * 86400000
  );
}

export const occasions = [
  '09-15',
  '09-18',
  '09-24',
  '10-20',
  '11-07',
  '12-24',
  '12-25',
  '12-26',
  '12-27',
  '12-28',
  '12-29',
  '12-30',
  '12-31',
];
export function overlapsSpecialWindow(route, event) {
  return (
    route.state === 'Goa' &&
    event.kind === 'speaker' &&
    occasions.some(
      (day) => event.start < '2026-' + day + 'T24:00' && event.end > '2026-' + day + 'T22:00',
    )
  );
}

export const stages = ['draft', 'checking', 'contacted', 'closed'];
export const kinds = ['speaker', 'equipment'];
function instant(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return NaN;
  const wall = Date.parse(value + 'Z');
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 16) !== value) return NaN;
  return wall - 330 * 60000;
}

export function add(events, event, now = Date.now()) {
  const { start, end, kind, note } = event;
  if (
    !kinds.includes(kind) ||
    !(instant(start) < instant(end) && instant(end) <= now) ||
    typeof note !== 'string' ||
    note.length > 400 ||
    scanSensitiveConsultationInput(note).blocked ||
    /@|\d{8}/.test(note) ||
    events.length >= 100
  )
    throw Error('invalid');
  if (events.some((e) => e.start === start && e.end === end && e.kind === kind))
    throw Error('duplicate');
  return [...events, { start, end, kind, note }].sort((a, b) => a.start.localeCompare(b.start));
}

export function revision(route) {
  return [
    route.checked,
    route.notice,
    route.office,
    route.complaint,
    route.authority,
    route.period,
  ].join('|');
}

export function restore(raw, route) {
  const data = JSON.parse(raw);
  if (
    data.version !== 1 ||
    data.district !== route.district ||
    data.state !== route.state ||
    !stages.includes(data.stage) ||
    !Array.isArray(data.events) ||
    typeof data.revision !== 'string'
  )
    throw Error('invalid');
  const changed = data.revision !== revision(route);
  return {
    changed,
    stage: changed ? 'checking' : data.stage,
    events: data.events.reduce((list, event) => add(list, event), []),
  };
}

export function summary(route, events, stage) {
  return [
    route.state,
    route.district,
    route.authority,
    'My status: ' + stage,
    'Unverified observations (IST). Event permission unknown.',
    ...events.map((e) => [e.start, e.end, e.kind].join(' — ')),
    'Checked ' + route.checked,
    'Notice period: ' + (route.period || 'end unknown'),
    stale(route.checked)
      ? 'Stale or uncertain date. Recheck the official source.'
      : 'Confirm with the issuing office.',
    route.notice,
    route.office,
    route.complaint,
  ].join('\n');
}

export const reasons = {
  incomplete_record: 'Check district boundaries and responsible office',
  correction: 'Correct inaccurate portal or authority listing',
  source_conflict: 'Resolve contradictory permission notices',
};
export function review(route, targetType, storage) {
  return submitHumanReviewItem(
    {
      targetType,
      impactDomain: 'noise',
      jurisdictionCode: 'NOISE-' + route.district,
      summary: reasons[targetType] + ' · ' + route.district + ' · ' + route.checked,
      officialSourceUrl: route.notice,
    },
    storage,
  );
}
