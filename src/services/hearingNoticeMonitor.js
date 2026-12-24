export const NOTICE_MONITOR_SOURCES = [
  {
    id: 'dda-mpd-board-2021', revision: 1, supersedes: null,
    title: 'Draft Master Plan for Delhi 2041 — Board hearing notice',
    authority: 'Delhi Development Authority',
    url: 'https://dda.gov.in/sites/default/files/planning%20files/DDA_8_12_English_12-10-2113102021.pdf',
    catalogueUrl: 'https://www.dda.gov.in/public-notice-draft-master-plan-delhi-mpd-2041',
    issued: '2021-10-12', checked: '2026-12-24',
    hearingDate: null, venue: null, deadline: null, accessibility: null,
    participation: 'Online Board hearing for people who had filed objections or suggestions; individual schedules were to be communicated by DDA.',
    excerpt: 'The proposed schedule for Board of Enquiry & Hearing shall be available on the DDA website',
    summary: {
      en: 'Historical notice about a Board hearing for the draft Delhi master plan.',
      hi: 'दिल्ली की मसौदा मास्टर योजना की सुनवाई से संबंधित पुरानी सूचना।',
      bn: 'দিল্লির খসড়া মাস্টার প্ল্যানের শুনানি সম্পর্কিত পুরোনো বিজ্ঞপ্তি।',
      ta: 'டெல்லி வரைவு பெருந்திட்ட விசாரணை தொடர்பான பழைய அறிவிப்பு.',
    },
  },
  {
    id: 'mpcb-nar-par-girna-2026', revision: 1, supersedes: null,
    title: 'Nar-Par-Girna River-Linking Project — public hearing panel order',
    authority: 'Maharashtra Pollution Control Board',
    url: 'https://www.mpcb.gov.in/sites/default/files/public_hearing/hearing_order/2026-12/Girna_River_Basin_Project_Office_Order.pdf',
    catalogueUrl: 'https://www.mpcb.gov.in/en/node/7513',
    issued: null, checked: '2026-12-24',
    hearingDate: '2026-12-21', venue: 'Antodaya Hall, Signal Point, Chhatrapati Shivaji Maharaj Chowk, Chalisgaon, Jalgaon',
    deadline: null, accessibility: null,
    participation: 'The order names a hearing panel. Check the accompanying public advertisement for participation instructions.',
    excerpt: 'Public Hearing scheduled on Date-21.12.2026, Time-12.00 Noon',
    summary: {
      en: 'Panel order for the proposed Nar-Par-Girna river-linking hearing. The scheduled date has passed.',
      hi: 'प्रस्तावित नदी जोड़ परियोजना की सुनवाई के पैनल का आदेश। निर्धारित तिथि बीत चुकी है।',
      bn: 'প্রস্তাবিত নদী সংযোগ প্রকল্পের শুনানি প্যানেলের আদেশ। নির্ধারিত তারিখ পেরিয়েছে।',
      ta: 'முன்மொழியப்பட்ட நதி இணைப்புத் திட்ட விசாரணைக் குழு ஆணை. திட்டமிட்ட தேதி கடந்துவிட்டது.',
    },
  },
  {
    id: 'thane-desai-airoli-katai', revision: 1, supersedes: null,
    title: 'Airoli–Katai road — Mouje Desai land acquisition notice',
    authority: 'Thane District Administration',
    url: 'https://thane.nic.in/en/notice/notice-inviting-claims-objections-and-suggestions-from-the-land-owner-or-interested-person-for-land-acquisition-in-the-area-of-mouje-desai-tal-dist-thane-45-00-meter-wide-airoli-katai-road-projec/',
    catalogueUrl: 'https://thane.nic.in/en/notice/notice-inviting-claims-objections-and-suggestions-from-the-land-owner-or-interested-person-for-land-acquisition-in-the-area-of-mouje-desai-tal-dist-thane-45-00-meter-wide-airoli-katai-road-projec/',
    issued: null, checked: '2026-12-24', sourceKind: 'listing', listingFrom: '2026-06-16', listingTo: '2027-01-15',
    hearingDate: null, venue: null, deadline: null, accessibility: null,
    participation: 'The listing invites claims, objections and suggestions from land owners or interested persons. Confirm the procedure in the notice.',
    excerpt: 'Notice inviting claims, objections and suggestions from the land owner or interested person for land acquisition',
    summary: {
      en: 'District listing about the Airoli–Katai road land acquisition in Mouje Desai.',
      hi: 'मौजे देसाई में ऐरोली–कटाई सड़क के भूमि अधिग्रहण की जिला सूचना।',
      bn: 'মৌজে দেশাইয়ে ঐরোলি–কাটাই সড়কের জমি অধিগ্রহণের জেলা বিজ্ঞপ্তি।',
      ta: 'மௌஜே தேசாயில் ஐரோலி–கடாய் சாலை நிலம் கையகப்படுத்தல் குறித்த மாவட்ட அறிவிப்பு.',
    },
  },
];

const nonempty = value => typeof value === 'string' && Boolean(value.trim());
export function validNoticeDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
export function officialNoticeLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      /(?:^|\.)(?:gov|nic)\.in$/i.test(url.hostname);
  } catch { return false; }
}

export function validSnapshot(item) {
  return Boolean(item && nonempty(item.id) && Number.isSafeInteger(item.revision) && item.revision > 0 &&
    (item.supersedes === null || Number.isSafeInteger(item.supersedes)) &&
    [item.title, item.authority, item.excerpt, item.participation].every(nonempty) &&
    officialNoticeLink(item.url) && officialNoticeLink(item.catalogueUrl) &&
    nonempty(item.summary?.en) &&
    validNoticeDate(item.checked) && [item.issued, item.hearingDate, item.deadline].every(d => d === null || validNoticeDate(d)) &&
    [item.listingFrom, item.listingTo].every(d => d === undefined || validNoticeDate(d)) &&
    (!item.listingTo || (item.listingFrom && item.listingFrom <= item.listingTo)) &&
    (item.venue === null || nonempty(item.venue)) &&
    (item.accessibility == null || nonempty(item.accessibility)));
}

export function snapshotChanges(previous, current) {
  if (!previous || !current) return [];
  return ['title', 'authority', 'url', 'catalogueUrl', 'sourceKind', 'issued', 'hearingDate', 'venue', 'deadline',
    'participation', 'accessibility', 'excerpt', 'listingFrom', 'listingTo'].filter(key => previous[key] !== current[key])
    .map(key => ({ field: key, before: previous[key] ?? null, after: current[key] ?? null }));
}

// Keep immutable copies of each published revision. Ambiguous chains have no
// current snapshot, so a disputed deadline cannot become a displayed cutoff.
export function catalogueSnapshots(records = NOTICE_MONITOR_SOURCES) {
  const groups = new Map();
  for (const record of records) {
    if (!validSnapshot(record)) throw Error('Incomplete or invalid source snapshot.');
    const group = groups.get(record.id) || { id: record.id, snapshots: [], conflict: false };
    const existing = group.snapshots.find(s => s.revision === record.revision);
    if (existing) {
      if (JSON.stringify(existing) !== JSON.stringify(record)) group.conflict = true;
    } else group.snapshots.push({ ...record });
    groups.set(record.id, group);
  }
  const result = [...groups.values()];
  for (const group of result) {
    group.snapshots.sort((a, b) => a.revision - b.revision);
    group.snapshots.forEach((s, i) => {
      if (i === 0 ? s.supersedes !== null : s.supersedes !== group.snapshots[i - 1].revision)
        group.conflict = true;
    });
  }
  for (let i = 0; i < result.length; i++) for (let j = i + 1; j < result.length; j++) {
    if (result[i].snapshots.some(a => result[j].snapshots.some(b => a.url.split('#')[0] === b.url.split('#')[0])))
      result[i].conflict = result[j].conflict = true;
  }
  return result.map(g => ({ ...g, current: g.conflict ? null : g.snapshots.at(-1) }));
}

export function noticeTiming(snapshot, today) {
  if (!snapshot || !validNoticeDate(today)) return 'unknown';
  if (snapshot.deadline) return snapshot.deadline < today ? 'past deadline' : snapshot.deadline === today ?
    'deadline today — confirm cutoff time' : 'published future deadline';
  if (snapshot.hearingDate && snapshot.hearingDate < today) return 'past scheduled hearing';
  return 'deadline unknown';
}

// This is a review interval, not an official deadline or a guarantee of currency.
export function snapshotFreshness(checked, today, reviewDays = 90) {
  if (!validNoticeDate(checked) || !validNoticeDate(today) ||
      !Number.isSafeInteger(reviewDays) || reviewDays < 1 || checked > today) return 'unknown';
  return (Date.parse(today) - Date.parse(checked)) / 86400000 > reviewDays ? 'review due' : 'within review interval';
}

export function buildSubmissionDraft(snapshot, { reference = '', grounds = '', request = '' } = {}) {
  if (!validSnapshot(snapshot) || ![reference, grounds, request].every(nonempty) ||
      reference.length > 240 || grounds.length > 4000 || request.length > 4000)
    return { ok: false, error: 'Enter a source reference, grounds and requested action.' };
  return { ok: true, text: [
    'Citizen comment — editable draft, not submitted', snapshot.title,
    'Source: ' + snapshot.url, 'Reference: ' + reference.trim(),
    'Grounds: ' + grounds.trim(), 'Requested action: ' + request.trim(),
  ].join('\n') };
}

export function validateMonitorCorrection(input = {}) {
  if (!['amendment', 'broken', 'conflict', 'other'].includes(input.reason) ||
      !officialNoticeLink(input.url) || !nonempty(input.note) || input.note.length > 600)
    return { ok: false, error: 'Add a reason, official source link and brief correction note.' };
  return { ok: true, value: { reason: input.reason, url: input.url, note: input.note.trim() } };
}

export function validateProof(input = {}, today) {
  if (!validNoticeDate(input.date) || !['portal', 'counter', 'post', 'email', 'other'].includes(input.channel) ||
      (today && (!validNoticeDate(today) || input.date > today)) ||
      typeof input.suffix !== 'string' || !/^[a-z0-9]{0,8}$/i.test(input.suffix))
    return { ok: false, error: 'Enter a valid past or current date, channel and at most eight reference characters.' };
  return { ok: true, value: { date: input.date, channel: input.channel, suffix: input.suffix } };
}
