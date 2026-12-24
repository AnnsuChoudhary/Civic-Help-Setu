import { STATE_BOARD_PROFILES } from '../../data/bocwBenefitReconciliationData.js';
export const areas = { DL: 'Delhi', MH: 'Maharashtra' };
const hosts = { DL: ['bocw.delhi.gov.in', 'dbocwwb.delhi.gov.in'], MH: ['mahabocw.in'] };
export const topics = ['Registration', 'Renewal', 'Benefits', 'Follow-up', 'Fees'];
const delhi = 'https://bocw.delhi.gov.in/bocw/';
const maha = 'https://mahabocw.in/en/';
export const records = [
  [
    'dl-register',
    'DL',
    'Registration',
    'Procedure for Registration and Renewal of Membership',
    delhi + 'procedure-registration-and-renewal-membership',
    'The board describes age and local address proof and evidence of 90 days of construction work. It lists different ways to document employment.',
    'Check the certificate issuer and the dates covered. Confirm the current form with the district office.',
    'dl-portal',
  ],
  [
    'dl-renew',
    'DL',
    'Renewal',
    'Renewal of Membership',
    delhi + 'renewal-membership',
    'The board describes annual renewal, at least 90 working days and renewal through district offices.',
    'Check the period covered by your last renewal and ask the district office which period it needs next.',
    'dl-office',
  ],
  [
    'dl-benefits',
    'DL',
    'Benefits',
    'Duties and Function of the Board',
    delhi + 'duties-and-function-board',
    'The board describes education, maternity, accident and pension support. This page describes board functions, not an open application window.',
    'Check the specific scheme notice for the event date, evidence, current amount and claim deadline.',
    'dl-portal',
  ],
  [
    'dl-office',
    'DL',
    'Follow-up',
    'Contact Us · district offices',
    delhi + 'contact-us',
    'The board publishes district contacts and a head office directory.',
    'Ask the relevant district office to match your receipt to the application. If refused, request the written reason, correction process and any review deadline.',
  ],
  [
    'dl-portal',
    'DL',
    'Follow-up',
    'Delhi construction worker board portal',
    'https://dbocwwb.delhi.gov.in/',
    'This is the board portal. Online services and case status are unconfirmed here.',
    'Use the board site for submission. If the service is unavailable, contact the district office.',
    'dl-office',
  ],
  [
    'mh-register',
    'MH',
    'Registration',
    'Construction Worker Registration',
    maha,
    'The board lists Form V, proof of age, residence and identity, photographs and work evidence. It says more than 90 days in the last 12 months but calls the document a 90-day certificate.',
    'If you have exactly 90 days, ask the board to clarify the threshold. Do not assume acceptance or rejection.',
    'mh-office',
  ],
  [
    'mh-renew',
    'MH',
    'Renewal',
    'Help Page · renewal questions 4–6',
    maha + 'help-page/',
    'The board describes yearly online renewal and a 90-day work certificate covering the preceding year.',
    'Compare the dates covered by your certificate with the period requested on the renewal screen.',
    'mh-office',
  ],
  [
    'mh-benefits',
    'MH',
    'Benefits',
    'Help Page · scheme applications',
    maha + 'help-page/',
    'The board lists educational assistance and says the documents depend on the scheme selected in IWBMS.',
    'Check Workers → Welfare Schemes. Match the category and period to your claim receipt before following up.',
    'mh-office',
  ],
  [
    'mh-fees',
    'MH',
    'Fees',
    'Registration and renewal fee waiver notice',
    'https://mahabocw.in/wp-content/uploads/2025/11/%E0%A4%A8%E0%A5%8B%E0%A4%A6%E0%A4%A3%E0%A5%80-%E0%A4%AB%E0%A5%80-%E0%A4%B6%E0%A4%BE%E0%A4%B8%E0%A4%A8-%E0%A4%A8%E0%A4%BF%E0%A4%B0%E0%A5%8D%E0%A4%A3%E0%A4%AF.pdf',
    'The board lists a waiver notice dated 13 August 2025. Older fee figures may conflict with the notice.',
    'Confirm scope and current fee with the board before paying. Do not assume every contribution is waived.',
    'mh-office',
    '2025-08-13',
  ],
  [
    'mh-office',
    'MH',
    'Follow-up',
    'Maharashtra board · online services and helpdesk',
    maha,
    'The board lists registration, renewal, online claims, profile login and helpdesk support.',
    'Use the relevant official service. If a status differs, request clarification from the helpdesk before starting a duplicate application.',
  ],
].map(([id, area, topic, title, url, fact, tip, next, published = null]) => ({
  id,
  area,
  topic,
  title,
  url,
  fact,
  tip,
  ...(next ? { next } : {}),
  published,
  authority: STATE_BOARD_PROFILES[areas[area]].boardName,
  version: 1,
  checked: '2026-12-24',
  days: ['Fees', 'Follow-up'].includes(topic) ? 14 : 30,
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
        map.get(row.next)?.topic !== 'Follow-up')
    )
      throw Error('Invalid hand-off');
  }
  return [...map.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
}
const aliases = {
  Registration: 'apply labour card sign up construction work certificate',
  Renewal: 'expired renew membership validity work certificate',
  Benefits: 'claim welfare scheme assistance',
  'Follow-up':
    'application status missing document rejection rejected dispute complaint contact help',
  Fees: 'payment waiver charges',
};
export function search(rows, area, topic, phrase) {
  const words = phrase.toLowerCase().trim().split(/\s+/);
  return rows.filter(
    (r) =>
      (!area || r.area === area) &&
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
          'construction worker welfare board bocw',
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
