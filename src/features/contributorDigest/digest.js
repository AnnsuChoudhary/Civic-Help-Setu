import {
  REPO_NAME,
  REPO_OWNER,
} from '../../services/githubContributorsService.js';
import {
  BADGE_DEFINITIONS,
  evaluateBadgeCriteria,
} from '../../services/contributorBadgeService.js';

export const project = REPO_OWNER + '/' + REPO_NAME;
export const base = 'https://github.com/' + project;
export const rules = base + '/blob/main/docs/contributor-badge-rules.md';
export const categories = {
  merged: 'Merged pull requests',
  reviews: 'Reviewed pull requests',
  docs: 'Documentation files',
  issues: 'Issues opened',
  badges: 'Badge milestones',
};
export const defaults = {
  handle: '',
  frequency: 'off',
  selected: Object.keys(categories),
};
export function valid(p) {
  return (
    typeof p?.handle === 'string' &&
    /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(p.handle) &&
    ['off', 'monthly', 'quarterly'].includes(p.frequency) &&
    Array.isArray(p.selected) &&
    p.selected.length > 0 &&
    new Set(p.selected).size === p.selected.length &&
    p.selected.every(
      (k) => typeof k === 'string' && Object.hasOwn(categories, k),
    )
  );
}
export function monthAt(date, zone) {
  const parts = new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: '2-digit',
    timeZone: zone,
  }).formatToParts(new Date(date));
  return (
    parts.find((p) => p.type === 'year').value +
    '-' +
    parts.find((p) => p.type === 'month').value
  );
}
export function previous(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
}
export function reminderKey(p, month, rows) {
  if (
    !valid(p) ||
    p.frequency === 'off' ||
    !rows.some((r) => p.selected.includes(r.kind) && r.kind !== 'issues')
  )
    return null;
  if (p.frequency === 'quarterly' && Number(month.slice(5)) % 3 !== 0)
    return null;
  return 'contributorDigest:seen:' + p.handle.toLowerCase() + ':' + month;
}
export function claimReminder(storage, p, month, rows) {
  const key = reminderKey(p, month, rows);
  if (!key || storage.getItem(key)) return false;
  storage.setItem(key, '1');
  return true;
}

export function summarize(records, month, zone, selected, completeHistory) {
  const events = new Map();
  for (const item of records) {
    if (!Number.isFinite(Date.parse(item.date))) continue;
    const id = item.kind + ':' + item.id;
    if (
      !events.has(id) ||
      Date.parse(events.get(id).date) > Date.parse(item.date)
    )
      events.set(id, item);
  }
  const all = [...events.values()].sort(
    (a, b) =>
      Date.parse(a.date) - Date.parse(b.date) || a.id.localeCompare(b.id),
  );
  const current = all.filter((e) => monthAt(e.date, zone) === month);
  const rows = current.filter((e) => selected.includes(e.kind));
  let progress = '';
  if (selected.includes('badges')) {
    const counts = { mergedPRCount: 0, docsEditedCount: 0 },
      files = new Set();
    const milestones = [
      ['FIRST_MERGED_PR', 'merged'],
      ['DOC_STEWARD', 'docs'],
    ];
    const reached = new Set();
    const evidence = [];
    for (const e of all) {
      const period = monthAt(e.date, zone);
      if (period > month) continue;
      if (e.kind === 'merged') counts.mergedPRCount++;
      if (e.kind === 'docs') {
        if (!files.has(e.file) && evidence.length < 3)
          evidence.push({ label: e.label, href: e.href });
        files.add(e.file);
        counts.docsEditedCount = files.size;
      }
      for (const [badge, kind] of milestones) {
        if (
          e.kind !== kind ||
          reached.has(badge) ||
          !evaluateBadgeCriteria(badge, counts).qualified
        )
          continue;
        reached.add(badge);
        if (period === month && completeHistory)
          rows.push({
            kind: 'badges',
            id: badge,
            evidence:
              kind === 'docs'
                ? [...evidence]
                : [{ label: e.label, href: e.href }],
            date: e.date,
            href: e.href,
            label: BADGE_DEFINITIONS[badge].name,
          });
      }
    }
    progress =
      (!completeHistory
        ? 'Partial history · minimum observed progress. '
        : '') +
      (!counts.mergedPRCount
        ? 'First Voyage · 0 of 1 merged PRs'
        : files.size < 3
          ? 'Documentation Steward · ' +
            files.size +
            ' of 3 different documentation files'
          : 'Both tracked badge criteria met.');
  }
  return { rows, progress };
}
