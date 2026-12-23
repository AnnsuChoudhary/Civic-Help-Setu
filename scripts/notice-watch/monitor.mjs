import { createHash } from 'node:crypto';
import robotsParser from 'robots-parser';
import { JSDOM } from 'jsdom';
import sources from '../../src/components/noticeWatch/sources.json' with { type: 'json' };

const agent = 'CivicNoticeWatch';
const day = 86400000;
const patterns = {
  eligibility: /eligib|qualif|degree|semester|graduate|student|age limit/i,
  stipend: /stipend|honorarium|paid|allowance|₹|INR|remuneration/i,
  dates: /date|deadline|closing|duration|\d{1,4}[-/. ]\w+[-/. ]\d{1,4}|january|february|march|april|may|june|july|august|september|october|november|december/i,
  hosts: /host|labora|institute|department|division|organisation|location|centre/i
};

function extract(bytes, url) {
  if (url.endsWith('.pdf')) {
    if (!bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw Error('Unexpected PDF response');
    return { published: null, fields: {} };
  }
  const dom = new JSDOM(bytes, { url });
  try {
    const doc = dom.window.document;
    doc.querySelectorAll('script, style, noscript').forEach(node => node.remove());
    const root = doc.querySelector('main') || doc.body;
    const lines = [...root.querySelectorAll('p,li,tr,h1,h2,h3,div,section')]
      .filter(node => !node.querySelector('p,li,tr,div,section'))
      .map(node => node.textContent.trim().replace(/\s+/g, ' '));
    const fields = { links: [...root.querySelectorAll('a[href]')].map(a => a.href) };
    for (const [key, pattern] of Object.entries(patterns)) fields[key] = lines.filter(line => pattern.test(line));
    const published = doc.querySelector('meta[property="article:published_time"],meta[name="datePublished"]')?.content
      || doc.querySelector('time[itemprop="datePublished"]')?.dateTime || null;
    return { fields, published };
  } finally {
    dom.window.close();
  }
}

async function read(url, fetcher, mime, max) {
  const res = await fetcher(url, {
    redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': agent }
  });
  if (res.status !== 200 || !mime.test(res.headers.get('content-type') || '')) {
    await res.body?.cancel();
    const error = Error('Source blocked or unavailable (' + res.status + ')');
    const retry = res.headers.get('retry-after');
    if (retry) error.retry = /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry);
    throw error;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > max) throw Error('Response too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// Persist the reservation before I/O, including failed attempts.
export async function poll(id, state, persist, archive, fetcher = fetch) {
  if (!Object.hasOwn(sources, id)) throw Error('Unknown source');
  const { url } = sources[id];
  if (Date.now() < state.next) throw Error('Wait for the next permitted check');
  state.next = Date.now() + day;
  await persist();
  try {
    const policy = new URL('/robots.txt', url).href;
    const bytes = await read(policy, fetcher, /^text\/plain\b/i, 512000);
    const robots = robotsParser(policy, bytes.toString());
    if (robots.isAllowed(url, agent) !== true) throw Error('Blocked by robots policy');
    const delay = robots.getCrawlDelay(agent) || 0;
    state.next = Date.now() + Math.max(day, delay * 1000);
    await persist();
    if (delay > 300) throw Error('Long crawl delay requires manual review');
    if (delay) await new Promise(resolve => setTimeout(resolve, delay * 1000));
    const body = await read(url, fetcher, url.endsWith('.pdf') ? /^application\/pdf\b/i : /^text\/html\b/i, 10000000);
    const retrieved = new Date().toISOString();
    const hash = createHash('sha256').update(body).digest('hex');
    const previous = state.history.at(-1);
    if (previous?.hash !== hash || previous.url !== url) {
      const { fields, published } = extract(body, url);
      const changes = Object.keys(fields).filter(key =>
        JSON.stringify(fields[key]) !== JSON.stringify(previous?.fields[key]));
      await archive(hash, body);
      state.history.push({ id, url, retrieved, hash, published, fields,
        changes: previous ? (changes.length ? changes : ['manual comparison']) : ['baseline'] });
    }
    state.checked = retrieved;
    state.failed = false;
    state.next = Date.now() + day;
  } catch (error) {
    state.failed = true;
    state.next = Math.max(state.next, error.retry || 0);
    throw error;
  } finally {
    await persist();
  }
}

export function approve(state, hash, reviewer, summary, published) {
  const latest = state.history.at(-1);
  if (state.failed || !latest || sources[latest.id]?.url !== latest.url || latest.hash !== hash || !reviewer?.trim() ||
      !summary?.trim() || summary.length > 600) throw Error('Review the latest successful snapshot first');
  if (published && (!/^\d{4}-\d\d-\d\d$/.test(published) ||
      new Date(published).toISOString().slice(0, 10) !== published)) throw Error('Invalid publication date');
  const { id, url, retrieved } = latest;
  return { id, url, retrieved, hash, published: published || null, reviewer, summary,
    reviewed: new Date().toISOString() };
}
