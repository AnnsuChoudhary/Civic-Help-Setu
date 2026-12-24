export const areas = {
  DL: 'Delhi · Government Sarvodaya',
  KV: 'Kendriya Vidyalayas · India',
  IN: 'India · Right to Education',
};
const hosts = {
  DL: ['edudel.nic.in', 'www.edudel.nic.in', 'dcpcr.delhi.gov.in'],
  KV: ['kvs.gov.in'],
  IN: ['www.indiacode.nic.in'],
};
export const topics = ['Criteria', 'Draw', 'Results', 'Clarification', 'Appeal'];
const delhi = 'Delhi Directorate of Education';
const kv = 'Kendriya Vidyalaya Sangathan';
const circular =
  'https://edudel.nic.in/upload/upload_2025_26/schoolbranch2_guidelinesforhosregardingadmissioninentrylevelclassesingovtSV_dt_26022026_104.pdf';
const guidelines =
  'https://kvs.gov.in/en/document/kendriya-vidyalaya-sangathan-admission-guidelines-2026-2027/';
export const records = [
  [
    'dl-criteria',
    'DL',
    'Criteria',
    'Sarvodaya circular 104 · clauses 2–5',
    delhi,
    circular,
    '2026-02-26',
    'Delhi residence and class-specific age bands apply. First priority includes homes within 1 km, plus homes within 3 km without a Sarvodaya school within 1 km. Other households within 3 km follow, then those farther away subject to transport conditions.',
    'Check the entry class, age reference date and exceptions in the circular. Do not enter a birth date or address here.',
    'dl-school',
  ],
  [
    'dl-draw',
    'DL',
    'Draw',
    'Sarvodaya circular 104 · clauses 9–12',
    delhi,
    circular + '#page=2',
    '2026-02-26',
    'The school listed application deficiencies on 18 March. Corrections were scheduled for 18–19 March 2026. The 20 March draw included parents and school management committee members.',
    'These dates have passed. A correction window before the draw is different from an appeal after it.',
    'dl-school',
  ],
  [
    'dl-results',
    'DL',
    'Results',
    'Sarvodaya circular 104 · clause 13',
    delhi,
    circular + '#page=2',
    '2026-02-26',
    'The selected list was scheduled for the school notice board on 23 March 2026. Waiting-list admissions depended on vacancies from 4 to 7 April 2026.',
    'Match the school, shift and round to your own receipt. Never copy or upload the list of children.',
    'dl-school',
  ],
  [
    'dl-school',
    'DL',
    'Clarification',
    'Government School Admission · entry classes',
    delhi,
    'https://www.edudel.nic.in/edu/govtadmission.html',
    null,
    'The Directorate groups entry-class guidance separately from online allotment for higher classes.',
    'Ask the school help desk or head for the applicable notice, correction procedure and a written reply. Current deadlines are unverified.',
  ],
  [
    'dl-commission',
    'DL',
    'Appeal',
    'Delhi child rights commission contacts',
    'Delhi Commission for Protection of Child Rights',
    'https://dcpcr.delhi.gov.in/dcpcr/contact-us',
    null,
    'The commission publishes contact details. This directory does not confirm that an appeal has been filed.',
    'For a Delhi RTE matter, confirm the competent authority, filing method and deadline before sending documents. Check Section 32 below.',
  ],
  [
    'kv-criteria',
    'KV',
    'Criteria',
    'KVS admission guidelines · Class I',
    kv,
    guidelines,
    '2026-03-18',
    'Class I admissions use priority and reservation rules. The RTE draw considers specified groups together within the neighbourhood rules.',
    'Check the school type, age cut-off, neighbourhood definition and applicable priority in the published guidelines.',
    'kv-school',
  ],
  [
    'kv-draw',
    'KV',
    'Draw',
    'KVS admission guidelines · sequence of lotteries',
    kv,
    guidelines,
    '2026-03-18',
    'The first Class I lot covers the 25% RTE share. Later rounds follow reservation and admission priority rules. There is no single combined rank for every applicant.',
    'Check the round and list heading before comparing a result. A percentage is not a personal probability.',
    'kv-school',
  ],
  [
    'kv-results',
    'KV',
    'Results',
    'KVS admission guidelines · document verification',
    kv,
    guidelines,
    '2026-03-18',
    'Provisional selection is subject to document checks. The guidelines call for written reasons when admission is denied.',
    'Check the latest school notice. Ask for any document deficiency and response deadline in writing.',
    'kv-school',
  ],
  [
    'kv-school',
    'KV',
    'Clarification',
    'Directory of KVs',
    kv,
    'https://kvs.gov.in/en/directory-of-kvs/',
    null,
    'KVS publishes a directory of individual schools.',
    'Locate the correct school and ask its principal to confirm the list, round and official correction route. A general lottery appeal deadline is unverified.',
  ],
  [
    'in-appeal',
    'IN',
    'Appeal',
    'Right to Education Act 2009 · section 32',
    'Government of India · India Code',
    'https://www.indiacode.nic.in/bitstream/123456789/15990/1/the_right_of_children_to_free_and_compulsory_education_act%2C_2009.pdf#page=12',
    null,
    'For a grievance about a right under this Act, a written complaint may go to the local authority with jurisdiction. Section 32 provides three months for its decision after hearing the parties. An aggrieved person may appeal that decision to the State Commission for Protection of Child Rights or the authority prescribed under section 31(3).',
    'Confirm coverage, the designated local authority and filing requirements locally. Three months is the authority’s decision period, not an appeal deadline. A lottery result alone does not establish an RTE violation.',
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
  cycle: area === 'IN' || id === 'dl-commission' ? 'General reference' : '2026–27',
  checked: '2026-12-24',
  days: topic === 'Results' || topic === 'Draw' ? 7 : 30,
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
      !['General reference', '2026–27'].includes(row.cycle) ||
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
        map.get(row.next)?.topic !== 'Clarification' ||
        map.get(row.next)?.cycle !== row.cycle)
    )
      throw Error('Invalid hand-off');
  }
  return [...map.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
}
const aliases = {
  Criteria: 'eligibility age priority class',
  Draw: 'lottery process random selection seats',
  Results: 'wait list waiting waitlisted not selected provisional result',
  Clarification: 'receipt mistake correction enquiry missing application help contact',
  Appeal: 'complaint challenge grievance review legal rights',
};
export function search(rows, area, topic, phrase) {
  const words = phrase.toLowerCase().trim().split(/\s+/);
  return rows.filter(
    (r) =>
      (!area || r.area === area || r.area === 'IN') &&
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
          r.cycle,
          'school admission',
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
    r.cycle,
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
