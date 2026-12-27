import { safeHttpUrl } from '../../utils/safeContent';
const common = [
  'List checked',
  'Court office contacted',
  'Change compared',
  'Confirmation received',
];
function court(title, scopes, action, first, second) {
  return {
    title,
    scopes,
    actions: [...common, action],
    tasks: [
      first,
      second,
      'Confirm the venue, attendance mode and documents required by your latest court instructions.',
      'Optional · Keep a dated copy of the relevant list and correction privately.',
      'Optional · Arrange travel, accessibility support or a connection check.',
    ],
  };
}
export const paths = {
  supreme: court(
    'Supreme Court of India',
    ['supremeList', 'supremeUpdates', 'supremeRevision'],
    'Listing notice checked',
    'Match the daily list date, bench and item with your hearing record.',
    'Check listing notices for changes to the sitting, timing or item.',
  ),
  delhi: court(
    'High Court of Delhi',
    ['delhiList', 'delhiRevision'],
    'Supplement checked',
    'Find the date and match the bench, court number and item privately.',
    'Compare all supplements and correction notes for that date.',
  ),
  district: court(
    'District and taluka courts',
    ['districtList'],
    'Court complex checked',
    'Select your state, district and exact court complex on eCourts.',
    'Check the correct civil or criminal list and ask the local registry about revisions.',
  ),
};
const scopes = {
  supremeList: ['National · Supreme Court', 'www.sci.gov.in', '/cause-list/'],
  supremeUpdates: [
    'National · Supreme Court registry',
    'www.sci.gov.in',
    '/listing-notices/',
  ],
  supremeRevision: [
    'National · Supreme Court sitting',
    'cdnbbsr.s3waas.gov.in',
    '/s3ec0490f1f4972d133619a60c30f3559e/uploads/2026/12/2026121769.pdf',
  ],
  delhiList: [
    'Delhi · High Court only',
    'delhihighcourt.nic.in',
    '/web/cause-lists/cause-list',
  ],
  delhiRevision: [
    'Delhi · High Court correction',
    'delhihighcourt.nic.in',
    '/files/2026-12/cause-list/corrigendum_for_24.12.2026.pdf',
  ],
  districtList: [
    'District · selected local court only',
    'services.ecourts.gov.in',
    '/ecourtindia_v6/',
  ],
};
const text = (x) => typeof x === 'string' && !!x.trim();
const day = (x) =>
  text(x) &&
  /^\d{4}-\d\d-\d\d$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().startsWith(x);
const time = (x) => text(x) && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
export function review(rows, now = Date.now()) {
  const used = new Set(),
    ids = new Set(),
    urls = new Map();
  return rows.map(({ id, scope, versions }) => {
    if (
      used.has(scope) ||
      !Object.hasOwn(scopes, scope) ||
      !text(id) ||
      ids.has(id) ||
      !Array.isArray(versions) ||
      !versions.length
    )
      throw Error('Invalid or duplicate record');
    used.add(scope);
    ids.add(id);
    const [jurisdiction, host, pathname] = scopes[scope];
    const history = versions.map((v, i) => {
      const url = new URL(safeHttpUrl(v.url));
      url.hash = '';
      if (
        url.origin !== 'https://' + host ||
        url.pathname !== pathname ||
        url.search ||
        url.username ||
        url.password ||
        (urls.has(url.href) && urls.get(url.href) !== id) ||
        v.version !== i + 1 ||
        ![v.title, v.authority, v.summary, v.note, v.reviewer].every(text) ||
        ![
          'verified',
          'incomplete',
          'superseded',
          'conflicting',
          'unavailable',
          'unverified',
        ].includes(v.status) ||
        ![v.published, v.effective].every((x) => x === null || day(x)) ||
        !day(v.checked.slice(0, 10)) ||
        !time(v.checked.slice(11, 16)) ||
        !/^.{10}T.{5}:[0-5]\dZ$/.test(v.checked)
      )
        throw Error('Invalid source');
      urls.set(url.href, id);
      const flags = new Set();
      if (v.status !== 'verified') flags.add(v.status);
      if (i < versions.length - 1) flags.add('superseded');
      if (
        v.checked < versions[i - 1]?.checked ||
        (v.published && versions[i - 1]?.published > v.published) ||
        v.published > v.checked.slice(0, 10) ||
        Date.parse(v.checked) > now
      )
        flags.add('conflicting');
      if (now - Date.parse(v.checked) >= 86400000) flags.add('stale');
      if (!v.published || !v.effective) flags.add('dates incomplete');
      const revision = scope.endsWith('Revision');
      if (revision && (!v.published || !v.effective)) flags.add('incomplete');
      const historical =
        revision &&
        v.effective &&
        v.effective < new Date(now + 330 * 60000).toISOString().slice(0, 10);
      return { ...v, historical, revision, flags: [...flags] };
    });
    return { id, scope, jurisdiction, history, latest: history.at(-1) };
  });
}
export function selectRecords(records, path) {
  return paths[path].scopes
    .map((scope) => records.find((r) => r.scope === scope))
    .filter(Boolean);
}
export function timeline(entries, actions) {
  if (!Array.isArray(entries) || entries.length > 30) throw Error();
  const unique = new Set();
  return entries
    .map(({ date, action }) => {
      if (!day(date) || !actions.includes(action) || unique.has(date + action))
        throw Error();
      unique.add(date + action);
      return { date, action };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function restore(raw, key, { tasks, actions }) {
  const d = JSON.parse(raw);
  if (
    d.key !== key ||
    !Array.isArray(d.checks) ||
    d.checks.length !== tasks.length ||
    d.checks.some((x) => typeof x !== 'boolean')
  )
    throw Error();
  return {
    checks: d.checks,
    entries: timeline(d.entries, actions),
  };
}

export function checkSitting(records, date) {
  if (!day(date)) return 'Choose a valid sitting date to check this archive.';
  const matches = records.filter(
    ({ latest }) => latest.revision && latest.effective === date,
  );
  if (!matches.length)
    return 'No indexed change for this date. The court may have other updates. Check its latest list.';
  if (matches.some(({ latest }) => latest.flags.length))
    return 'A dated record needs review. Confirm directly with the court.';
  return (
    'Indexed notices for this date · ' +
    matches.map((r) => r.latest.title).join(' · ') +
    '. Check the original to confirm whether it applies.'
  );
}
