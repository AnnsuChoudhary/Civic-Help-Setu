export const areas = { DL: 'Delhi Traffic Police', TN: 'Tamil Nadu', MH: 'Maharashtra' };
export const topics = ['Grievance', 'Payment', 'Court'];
const ministry = 'Ministry of Road Transport and Highways';
const authorities = {},
  destinations = {};
export const records = Object.keys(areas).flatMap((area) => {
  const delhi = area === 'DL';
  authorities[area] = {
    Grievance: ministry,
    Payment: ministry,
    Court: 'eCommittee, Supreme Court of India',
  };
  destinations[area] = {
    Grievance: 'https://echallan.parivahan.gov.in/gsticket/',
    Payment: 'https://echallan.parivahan.gov.in/payment-verification',
    Court: 'https://vcourts.gov.in/virtualcourt/faq.php/view_agree.php',
  };
  return topics.map((topic) => ({
    id: area.toLowerCase() + '-' + topic.toLowerCase(),
    area,
    topic,
    authority: authorities[area][topic],
    version: 1,
    published: null,
    checked: '2026-12-24',
    days: topic === 'Court' ? 60 : 30,
    url: destinations[area][topic],
    ...{
      Grievance: {
        title: 'Raise Grievance',
        fact: delhi
          ? 'The Ministry directs Delhi Traffic Police grievances to the Delhi Traffic Police portal.'
          : 'The Ministry lists ' + area + ' for NextGen eChallan grievances.',
        tip: 'Check the issuing department first. Keep any ticket receipt privately.',
        destination: delhi
          ? 'https://traffic.delhipolice.gov.in/'
          : 'https://echallan.parivahan.nic.in/grievance',
      },
      Payment: {
        title: 'Check Pending Transaction',
        fact: 'The national eChallan portal provides a pending transaction check.',
        tip: 'Use only for payments made there. Compare the receipt and transaction status before taking further action. For other payments ask the original payment authority.',
        next: area.toLowerCase() + '-grievance',
      },
      Court: {
        title: 'Virtual Courts FAQ',
        fact: 'The FAQ describes finding a listed case and choosing Request to Contest if offered.',
        tip: 'Only for cases on Virtual Courts. Check the assigned court and keep its acknowledgement. A portal grievance does not confirm a court request.',
        destination: 'https://vcourts.gov.in/virtualcourt/',
      },
    }[topic],
  }));
});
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
      row.authority !== authorities[row.area]?.[row.topic] ||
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
      row.url !== destinations[row.area][row.topic] ||
      row.destination !== records.find((r) => r.id === row.id)?.destination ||
      row.id !== row.area.toLowerCase() + '-' + row.topic.toLowerCase()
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
        map.get(row.next)?.topic !== 'Grievance')
    )
      throw Error('Invalid hand-off');
  }
  return [...map.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
}
const aliases = {
  Grievance: 'wrong vehicle number plate camera sign location complaint appeal dispute',
  Payment: 'money deducted pending receipt transaction paid',
  Court: 'trial contest virtual court summons',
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

          'traffic e-challan echallan fine',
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
    ...(r.destination && state === 'Source checked' ? [r.destination] : []),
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
