export const areas = { IN: 'India', BR: 'Bihar', TN: 'Tamil Nadu' };
const hosts = {
  IN: ['www.indiacode.nic.in', 'www.pib.gov.in', 'eshram.gov.in', 'gms.eshram.gov.in'],
  BR: ['egazette.bihar.gov.in'],
  TN: ['www.tnuwwb.tn.gov.in'],
};
export const topics = ['Registration', 'Contributions', 'Welfare', 'Grievance'];
const ministry = 'Ministry of Labour and Employment';
export const records = [
  [
    'in-platform',
    'IN',
    'Registration',
    'Social Security for Gig and Platform Workers',
    ministry,
    'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2220307&lang=2&reg=3',
    '2026-01-29',
    'The Ministry describes e-Shram self-declaration, assignment of a Universal Account Number and a separate aggregator module for platform enrolment.',
    'Check if your platform has already registered you. Use the worker option on e-Shram, not the aggregator account.',
    'in-register',
  ],
  [
    'in-register',
    'IN',
    'Registration',
    'e-Shram FAQs',
    ministry,
    'https://eshram.gov.in/faqs',
    null,
    'The general registration FAQ lists ages 16–59 for unorganised workers and says other conditions apply. The menu includes Platform Workers.',
    'Choose Platform Workers on the official site. Confirm the conditions there. Registration alone does not establish entitlement.',
  ],
  [
    'in-funding',
    'IN',
    'Contributions',
    'Code on Social Security, 2020 · section 114(4)',
    'Government of India · India Code',
    'https://www.indiacode.nic.in/bitstream/123456789/16823/1/a2020-36.pdf#page=68',
    null,
    'The Code sets a 1–2% annual turnover range for covered aggregators, capped at 5% of amounts paid or payable to gig and platform workers. The government sets the rate by notification.',
    'This concerns the aggregator. Do not use it to calculate a worker deduction. A current notified rate and collection date have not been verified here.',
  ],
  [
    'in-benefits',
    'IN',
    'Welfare',
    'Social Security Welfare Schemes',
    ministry,
    'https://eshram.gov.in/social-security-welfare-schemes',
    null,
    'The e-Shram directory lists social security schemes with separate conditions and benefits.',
    'Compare the scheme’s age, occupation and payment terms on its official page. Private app insurance is separate.',
  ],
  [
    'in-help',
    'IN',
    'Grievance',
    'e-Shram registration help · FAQs 8–9',
    ministry,
    'https://eshram.gov.in/faqs',
    null,
    'The Ministry lists 14434 for e-Shram support and directs registration grievances to its online system.',
    'For an e-Shram issue, note the failed step and date. Keep any ticket privately. App pay or suspension disputes need a separate channel.',
    'in-ticket',
  ],
  [
    'in-ticket',
    'IN',
    'Grievance',
    'Grievance Management System',
    ministry,
    'https://gms.eshram.gov.in/',
    null,
    'This is the e-Shram grievance portal.',
    'Submit only on the official site. Check the status there using your own reference.',
  ],
  [
    'br-law',
    'BR',
    'Registration',
    'Bihar Act 08 of 2025 · section 1',
    'Government of Bihar · Bihar Gazette',
    'https://egazette.bihar.gov.in/GazettePrinting/GazettePublished/1339_2_2025.pdf#page=12',
    '2025-08-12',
    'The Act covers platform worker registration and social security in Bihar. Section 1 allows different provisions to commence by separate state notifications.',
    'Ask the Bihar labour department for the commencement notice and registration channel. Active enrolment, rates and the state grievance endpoint are unverified.',
  ],
  [
    'tn-board',
    'TN',
    'Welfare',
    'Tamil Nadu Unorganised Workers Welfare Board · registration',
    'Tamil Nadu Unorganised Workers Welfare Board',
    'https://www.tnuwwb.tn.gov.in/applications/register',
    null,
    'The board lists new registration and a separate e-scooter subsidy application for platform-based gig workers.',
    'Confirm the correct board and current application window before entering details. Subsidy availability, payment terms and complaint deadlines are unverified.',
  ],
].map(([id, area, topic, title, authority, url, published, fact, tip, next]) => ({
  id,
  area,
  topic,
  title,
  authority,
  url,
  published,
  fact,
  tip,
  ...(next ? { next } : {}),
  version: 1,
  checked: '2026-12-24',
  days: topic === 'Grievance' ? 14 : topic === 'Contributions' ? 90 : 30,
}));
export const today = () => new Date().toISOString().slice(0, 10);
export const validDate = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
export function indexRecords(rows) {
  const map = new Map();
  for (const row of rows) {
    if (
      !row ||
      row.version !== 1 ||
      ![row.id, row.authority, row.title, row.fact, row.tip, row.url].every(
        (x) => typeof x === 'string' && x.trim(),
      ) ||
      !/^([a-z]{2})-[a-z-]+$/.test(row.id) ||
      !Object.hasOwn(areas, row.area) ||
      !row.id.startsWith(row.area.toLowerCase() + '-') ||
      !topics.includes(row.topic) ||
      !Number.isInteger(row.days) ||
      row.days < 1 ||
      !validDate(row.checked) ||
      (row.published !== null && (!validDate(row.published) || row.published > row.checked))
    )
      throw Error('Incomplete source');
    const url = new URL(row.url);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !hosts[row.area].includes(url.host)
    )
      throw Error('Invalid destination');
    const prior = map.get(row.id);
    if (prior && JSON.stringify(prior) !== JSON.stringify(row)) throw Error('Conflicting source');
    map.set(row.id, row);
  }
  for (const row of map.values()) {
    if (
      row.next !== undefined &&
      (row.next === row.id ||
        map.get(row.next)?.area !== row.area ||
        map.get(row.next)?.topic !== row.topic)
    )
      throw Error('Invalid hand-off');
  }
  return [...map.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
}
const aliases = {
  Registration: 'sign up apply join delivery driver rider e shram',
  Contributions: 'who pays money fees deduction platform company',
  Welfare: 'insurance benefit schemes support',
  Grievance: 'complaint help registration problem ticket',
};
export function search(rows, area, topic, phrase) {
  const words = phrase.toLowerCase().trim().split(/\s+/);
  return rows.filter(
    (r) =>
      (r.area === 'IN' || r.area === area) &&
      (!topic || r.topic === topic) &&
      words.every((w) =>
        [
          r.id,
          r.topic,
          r.title,
          r.authority,
          r.tip,
          r.fact,
          r.url,
          aliases[r.topic],
          areas[r.area],
          r.area,
          'gig platform worker',
        ]
          .join(' ')
          .toLowerCase()
          .includes(w),
      ),
  );
}
export function status(row, decision, day = today()) {
  if (decision === 'retired') return 'Retired';
  if (!validDate(row.checked) || !validDate(day) || row.checked > day) return 'Unverified date';
  if (Date.parse(day) - Date.parse(row.checked) >= row.days * 86400000)
    return ['pending', 'revise'].includes(decision)
      ? 'Stale · disputed · confirm with authority'
      : 'Stale · confirm with authority';
  return (
    {
      approved: 'Source checked',
      pending: 'Disputed · review pending',
      revise: 'Correction required',
      retired: 'Retired',
      rejected: 'Dispute rejected · check original',
    }[decision] || 'Review unavailable · unverified'
  );
}
export function citation(r, state) {
  return [
    r.id,
    r.title,
    r.authority,
    areas[r.area],
    r.url,
    'Published ' + (r.published || 'date unavailable'),
    'Checked ' + r.checked,
    state,
  ].join(' · ');
}
export const reasons = [
  'Broken link',
  'Conflicting information',
  'Wrong jurisdiction',
  'Outdated guidance',
];
export const actions = {
  approve: 'approved',
  reject: 'rejected',
  revise: 'revise',
  retire: 'retired',
};
