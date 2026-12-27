import { base, project, valid, monthAt, summarize } from './digest';
const api = 'https://api.github.com';
const repo = api + '/repos/' + project;
const limit = 8;
export async function loadDigest(p, month, zone, signal, request = fetch) {
  if (!valid(p) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw Error();
  const [year, m] = month.split('-').map(Number);
  const from = new Date(Date.UTC(year, m - 1, 0)).toISOString().slice(0, 10);
  const until = new Date(Date.UTC(year, m, 1)).toISOString().slice(0, 10);
  const warnings = new Set(),
    records = [];
  const wanted = (k) => p.selected.includes(k);
  const mine = (item) =>
    item.user?.login?.toLowerCase() === p.handle.toLowerCase();
  let complete = true,
    success = 0;
  function warn(kind) {
    warnings.add(kind);
    if (kind === 'merged' || kind === 'docs') complete = false;
  }
  async function read(path, kind, search = false) {
    try {
      const response = await request(path, {
        signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!response.ok) throw Error();
      const json = await response.json();
      const items = search ? json.items : json;
      if (!Array.isArray(items)) throw Error();
      if (search) {
        success++;
        if (
          json.incomplete_results ||
          !Number.isInteger(json.total_count) ||
          json.total_count > items.length
        )
          warn(kind);
      } else if (
        response.headers?.get('Link')?.includes('rel="next"') ||
        items.length === 100
      )
        warn(kind);
      return items;
    } catch (error) {
      if (signal?.aborted) throw error;
      warn(kind);
      return [];
    }
  }
  function search(query, kind) {
    return read(
      api +
        '/search/issues?q=' +
        encodeURIComponent('repo:' + project + ' is:public ' + query) +
        '&sort=updated&order=desc&per_page=100',
      kind,
      true,
    );
  }
  function add(kind, n, date, extra = {}) {
    if (typeof date !== 'string' || !Number.isFinite(Date.parse(date))) {
      warn(kind);
      return;
    }
    records.push({
      kind,
      id: String(n),
      date,
      label: '#' + n,
      href: base + (kind === 'issues' ? '/issues/' : '/pull/') + n,
      ...extra,
    });
  }
  const seen = new Set();
  async function collect(kind, query) {
    const items = await search(query, kind);
    let details = 0;
    for (const item of items) {
      const n = item?.number;
      if (!Number.isSafeInteger(n) || n < 1 || item.repository_url !== repo) {
        warn(kind);
        continue;
      }
      if (seen.has(kind + n)) continue;
      seen.add(kind + n);
      if (kind === 'issues') {
        if (mine(item) && !item.pull_request) add(kind, n, item.created_at);
        else warn(kind);
        continue;
      }
      if (!item.pull_request) {
        warn(kind);
        continue;
      }
      if (kind === 'reviews') {
        if (mine(item)) continue;
        if (++details > limit) {
          warn(kind);
          break;
        }
        const reviews = await read(
          repo + '/pulls/' + n + '/reviews?per_page=100',
          kind,
        );
        for (const review of reviews) {
          if (
            !review ||
            !mine(review) ||
            !['APPROVED', 'CHANGES_REQUESTED'].includes(review.state)
          )
            continue;
          if (!Number.isFinite(Date.parse(review.submitted_at))) {
            warn(kind);
            continue;
          }
          if (monthAt(review.submitted_at, zone) === month)
            add(kind, n, review.submitted_at);
        }
        continue;
      }
      if (!mine(item)) {
        warn(kind);
        continue;
      }
      const date = item.pull_request.merged_at;
      add('merged', n, date);
      if (
        !Number.isFinite(Date.parse(date)) ||
        !(wanted('docs') || wanted('badges'))
      )
        continue;
      const period = monthAt(date, zone);
      if (period > month || (!wanted('badges') && period !== month)) continue;
      if (++details > limit) {
        warn('docs');
        continue;
      }
      const files = await read(
        repo + '/pulls/' + n + '/files?per_page=100',
        'docs',
      );
      for (const f of files) {
        if (typeof f?.filename !== 'string') {
          warn('docs');
          continue;
        }
        if (
          !['added', 'modified', 'renamed'].includes(f.status) ||
          !f.additions ||
          !(
            /\.mdx?$/i.test(f.filename) ||
            /^docs\/.*\.(rst|txt|adoc)$/i.test(f.filename)
          )
        )
          continue;
        if (period === month || wanted('badges'))
          add('docs', n, date, {
            id: n + ':' + f.filename,
            file: f.filename,
            label: f.filename + ' · #' + n,
          });
      }
    }
  }
  const jobs = [];
  if (wanted('merged') || wanted('docs') || wanted('badges'))
    jobs.push(
      collect(
        'merged',
        'is:pr author:' +
          p.handle +
          ' merged:' +
          (wanted('badges') ? '<=' + until : from + '..' + until),
      ),
    );
  if (wanted('reviews'))
    jobs.push(
      collect(
        'reviews',
        'is:pr reviewed-by:' + p.handle + ' updated:>=' + from,
      ),
    );
  if (wanted('issues'))
    jobs.push(
      collect(
        'issues',
        'is:issue author:' + p.handle + ' created:' + from + '..' + until,
      ),
    );
  await Promise.all(jobs);
  if (!success) throw Error();
  return {
    ...summarize(records, month, zone, p.selected, complete),
    warnings: [...warnings],
  };
}
