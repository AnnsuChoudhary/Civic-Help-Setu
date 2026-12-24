import {
  scanSensitiveConsultationInput,
  submitHumanReviewItem,
} from '../../services/environmentalConsultationService';

export const airTabs = {
  en: 'Air grievances',
  hi: 'वायु प्रदूषण शिकायत',
  bn: 'বায়ু দূষণের অভিযোগ',
  ta: 'காற்று மாசு புகார்',
};
export const categories = ['dust', 'burning', 'industry', 'vehicle'];
export const stages = ['draft', 'checked', 'contacted', 'followUp', 'closed'];
export const reasons = ['incomplete_record', 'correction', 'source_conflict'];
const checked = '2026-12-23';
export const sources = [
  {
    state: 'Delhi',
    districts: ['New Delhi', 'South Delhi'],
    authority: 'GNCTD · Green Delhi',
    url: 'https://aqi.delhi.gov.in/',
    checked,
    from: null,
    until: null,
    referral: 'Delhi PGMS',
    help: 'https://pgms.delhi.gov.in/',
  },
  {
    state: 'Tamil Nadu',
    districts: ['Chennai', 'Coimbatore'],
    authority: 'Tamil Nadu Pollution Control Board · OLGPRS',
    url: 'https://www.tnpcb.gov.in/helpdesk.php',
    checked,
    from: null,
    until: null,
    referral: 'Tamil Nadu CM Helpline · TNeGA',
    help: 'https://cmhelpline.tnega.org/portal/en/kb/articles/about-us',
  },
];
export const sensor = {
  authority: 'US EPA · Air sensor FAQ',
  url: 'https://www.epa.gov/air-sensor-toolbox/frequent-questions-about-air-sensors',
  checked,
};

export function stale(source, now = Date.now()) {
  const time = Date.parse(source.checked + 'T00:00:00Z');
  const day = new Date(now).toISOString().slice(0, 10);
  return (
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== source.checked ||
    time > now ||
    now - time >= 30 * 86400000 ||
    Boolean((source.from && day < source.from) || (source.until && day > source.until))
  );
}

export function lookup(state, district, kind, records = sources) {
  if (!state || !district || !kind) return 'empty';
  if (!categories.includes(kind) || !Array.isArray(records)) return 'failed';
  const matches = records.filter(
    (r) => r?.state === state && Array.isArray(r.districts) && r.districts.includes(district),
  );
  if (!matches.length) return 'unknown';
  if (matches.length > 1) return 'conflict';
  const r = matches[0];
  if (
    ![r.url, r.help].every(
      (url) =>
        typeof url === 'string' &&
        /^https:\/\/(?:[a-z.]+\.gov\.in|cmhelpline\.tnega\.org)\//.test(url),
    ) ||
    !r.authority ||
    !r.referral
  )
    return 'failed';
  if (state === 'Delhi' && kind === 'vehicle')
    return {
      ...r,
      district,
      kind,
      indirect: true,
      authority: 'Delhi Transport Department · Pollution Control Division',
      url: 'https://transport.delhi.gov.in/transport/whos-who',
    };
  if (state === 'Delhi' && ['dust', 'burning'].includes(kind))
    return {
      ...r,
      district,
      kind,
      indirect: false,
      referral: 'Delhi Pollution Control Committee · DPCC',
      help: 'https://environment.delhi.gov.in/environment/ambient-air-quality',
      alternate: true,
    };
  return { ...r, district, kind, indirect: kind === 'vehicle' || state === 'Tamil Nadu' };
}

export function revision(r) {
  return [r.authority, r.url, r.referral, r.help, r.checked, r.from, r.until].join('|');
}

export function add(log, { when, note }, now = Date.now()) {
  const time = Date.parse(when + 'Z');
  if (
    typeof when !== 'string' ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(when) ||
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 16) !== when ||
    time - 330 * 60000 > now ||
    typeof note !== 'string' ||
    !note.trim() ||
    note.length > 300 ||
    scanSensitiveConsultationInput(note).blocked ||
    /@|\d{8}/.test(note) ||
    log.length >= 100
  )
    throw Error('invalid');
  if (log.some((e) => e.when === when)) throw Error('duplicate');
  return [...log, { when, note: note.trim() }].sort((a, b) => a.when.localeCompare(b.when));
}

export function draft(route, log, stage) {
  const { state, district, kind } = route;
  return JSON.stringify({
    version: 1,
    state,
    district,
    kind,
    revision: revision(route),
    stage,
    log,
  });
}

export function restore(route, text) {
  const d = JSON.parse(text);
  if (
    d.version !== 1 ||
    d.state !== route.state ||
    d.district !== route.district ||
    d.kind !== route.kind ||
    !stages.includes(d.stage) ||
    !Array.isArray(d.log) ||
    typeof d.revision !== 'string'
  )
    throw Error('invalid');
  const changed = d.revision !== revision(route);
  return {
    log: d.log.reduce((list, e) => add(list, e), []),
    stage: changed ? 'draft' : d.stage,
    changed,
  };
}

export function summary(r, log, stage) {
  return [
    r.state,
    r.district,
    r.kind,
    'Personal status: ' + stage,
    'Unverified observations (IST). No violation established.',
    ...log.map((e) => e.when),
    'Official channels checked ' + r.checked,
    stale(r) ? 'Recheck stale sources' : 'Confirm jurisdiction before filing',
    r.authority,
    r.url,
    r.referral,
    r.help,
    'Nothing submitted by this tool.',
  ].join('\n');
}

export function queue(route, reason, storage) {
  if (!reasons.includes(reason)) throw Error('invalid');
  const task = {
    incomplete_record: 'Confirm district coverage',
    correction: 'Check portal correction',
    source_conflict: 'Compare contradictory sources',
  };
  return submitHumanReviewItem(
    {
      jurisdictionCode: 'AIR-' + route.state + '-' + route.district + '-' + route.kind,
      impactDomain: 'air',
      targetType: reason,
      summary: [task[reason], route.district, route.kind, route.checked].join(' · '),
      officialSourceUrl: route.url,
    },
    storage,
  );
}
