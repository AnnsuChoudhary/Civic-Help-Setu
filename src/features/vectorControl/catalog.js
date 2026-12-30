// TN and MH are legacy site-draft keys for these specific cities.
const municipalities = {
  TN: {
    label: 'Chennai · Tamil Nadu',
    authority: 'Greater Chennai Corporation',
    hosts: ['erp.chennaicorporation.gov.in', 'chennaicorporation.gov.in'],
  },
  MH: {
    label: 'Mumbai · Maharashtra',
    authority: 'Brihanmumbai Municipal Corporation',
    hosts: ['www.mcgm.gov.in', 'portal.mcgm.gov.in'],
  },
};
export const areas = Object.fromEntries(
  Object.entries(municipalities).map(([id, municipality]) => [id, municipality.label]),
);
export const topics = ['Report', 'Source reduction', 'Follow-up'];
const faq =
  'https://www.mcgm.gov.in/irj/go/km/docs/documents/HomePage%20Data/FAQ/SANKALAN%20FAQ%20-ENGLISH%20COPY-%20MCGM%20MUMBAI.pdf#page=218';
export const records = [
  [
    'tn-report',
    'TN',
    'Report',
    'Register Complaint',
    'https://erp.chennaicorporation.gov.in/pgr/citizen/BeforeReg.do',
    'The city grievance form provides a complaint number on submission.',
    'Describe stagnant water or mosquito nuisance as an observation. Give the precise location only to the city. Keep the number outside this tool.',
    'tn-status',
  ],
  [
    'tn-source',
    'TN',
    'Source reduction',
    'Public Health Department',
    'https://chennaicorporation.gov.in/gcc/department/health/',
    'The city health department describes water-holding containers as potential mosquito breeding locations.',
    'Request inspection and removal of the source of standing water through the city complaint service. Do not identify a species or assert a confirmed infestation.',
    'tn-report',
  ],
  [
    'tn-status',
    'TN',
    'Follow-up',
    'Public Grievance Redressal System',
    'https://erp.chennaicorporation.gov.in/pgr/',
    'GCC provides online complaint status and phone registration and follow-up on 1913.',
    'Use your complaint number with GCC. If the issue returns, ask how to link the new observation to the previous request.',
  ],
  [
    'mh-report',
    'MH',
    'Report',
    'Sankalan FAQ · Insecticide Branch, p. 218',
    faq,
    'The municipal FAQ directs mosquito nuisance complaints to the ward pest control officer, ward complaints officer, the complaint portal or 1916.',
    'Ask the ward to inspect the site. Keep the acknowledgement privately for follow-up.',
    'mh-status',
  ],
  [
    'mh-source',
    'MH',
    'Source reduction',
    'Municipal mosquito nuisance guidance',
    faq,
    'The Insecticide Branch FAQ identifies ward pest control as a contact for mosquito nuisance.',
    'Ask the ward officer to check the recurring water source and coordinate with the responsible drainage or premises team.',
    'mh-report',
  ],
  [
    'mh-status',
    'MH',
    'Follow-up',
    'MyBMC · Check status of complaint',
    'https://portal.mcgm.gov.in/irj/portal/anonymous?NavigationTarget=navurl%3A%2F%2Fa1258ee616b1eec6af1ed445ddfba7c6',
    'BMC describes checking a complaint by reference or by ward and complaint date.',
    'Compare the city response with your latest observation. Ask the ward for a fresh inspection if water returns.',
  ],
].map(([id, area, topic, title, url, fact, tip, next]) => ({
  id,
  area,
  topic,
  title,
  url,
  fact,
  tip,
  ...(next ? { next } : {}),
  authority: municipalities[area].authority,
  version: 1,
  published: null,
  checked: '2026-12-24',
  days: topic === 'Source reduction' ? 60 : 30,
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
      typeof row.area !== 'string' ||
      !Object.hasOwn(municipalities, row.area) ||
      row.authority !== municipalities[row.area].authority ||
      ![row.id, row.authority, row.title, row.fact, row.tip, row.url].every(
        (x) => typeof x === 'string' && x.trim(),
      ) ||
      !/^([a-z]{2})-[a-z-]+$/.test(row.id) ||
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
      !municipalities[row.area].hosts.includes(url.host)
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
        map.get(row.next)?.topic !== (row.topic === 'Report' ? 'Follow-up' : 'Report'))
    )
      throw Error('Invalid hand-off');
  }
  return [...map.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
}
const aliases = {
  Report: 'mosquito breeding site nuisance stagnant standing water complaint fogging',
  'Source reduction': 'remove water blocked drain container source reduction inspection',
  'Follow-up': 'repeat location returned again reopened missed action evidence closure status',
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

          'mosquito municipal vector control',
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
