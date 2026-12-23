import { afterEach, expect, it, vi } from 'vitest';
import { approve, poll } from './monitor.mjs';

const response = (text, type = 'text/html', status = 200) =>
  new Response(text, { status, headers: { 'content-type': type } });
const robots = () => response('User-agent: *\nAllow: /', 'text/plain');
const page = n => response(`<meta name="datePublished" content="2026-01-01">
  <p>Eligibility ${n}</p><p>Stipend ${n}</p><p>Deadline ${n}</p>
  <p>Host ${n}</p><a href="/apply/${n}">Apply</a>`);
const archive = vi.fn();
const save = vi.fn();
const mock = result => vi.fn().mockResolvedValueOnce(robots()).mockResolvedValueOnce(result);
afterEach(() => vi.clearAllMocks());

it('archives replacements, keeps provenance, suppresses duplicates and gates alerts', async () => {
  const state = { history: [] };
  for (const n of [1, 1, 2]) {
    state.next = 0;
    await poll('mea', state, save, archive, mock(page(n)));
  }
  expect(archive).toHaveBeenCalledTimes(2);
  const [first, last] = state.history;
  expect(first.published).toBe('2026-01-01');
  expect(first.url).toBe(last.url);
  expect(last.hash).toMatch(/^[a-f0-9]{64}$/);
  expect(last.changes.sort()).toEqual(['dates', 'eligibility', 'hosts', 'links', 'stipend']);
  expect(() => approve(state, first.hash, 'editor', 'Changed')).toThrow();
  expect(() => approve(state, last.hash, '', 'Changed')).toThrow();
  expect(approve(state, last.hash, 'editor', 'Changed')).toMatchObject({ summary: 'Changed', hash: last.hash });
  await expect(poll('mea', state, save, archive, mock(page(3)))).rejects.toThrow(/Wait/);
});

it('requires manual comparison for a replaced PDF at the same URL', async () => {
  const state = { history: [] };
  for (const n of [1, 2]) {
    state.next = 0;
    await poll('niti', state, save, archive, mock(response('%PDF-' + n, 'application/pdf')));
  }
  expect(state.history[1].changes).toEqual(['manual comparison']);
});

it.each([302, 429, 503])('fails closed on HTTP %s and retains prior versions', async status => {
  const state = { history: [{ hash: 'old' }] };
  const request = mock(response('', 'text/html', status));
  await expect(poll('drdo', state, save, archive, request)).rejects.toThrow(String(status));
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1][1].redirect).toBe('manual');
  expect(state.history).toEqual([{ hash: 'old' }]);
  expect(() => approve(state, 'old', 'editor', 'Changed')).toThrow();
});

it('rejects unlisted sources and obeys robots exclusions', async () => {
  const request = vi.fn().mockResolvedValue(response('User-agent: *\nDisallow: /', 'text/plain'));
  await expect(poll('unknown', {}, save, archive, request)).rejects.toThrow(/Unknown/);
  await expect(poll('mea', {}, save, archive, request)).rejects.toThrow(/robots/);
  expect(request).toHaveBeenCalledTimes(1);
});

it('honours a longer Retry-After and stops before a network retry', async () => {
  const state = { history: [] };
  const start = Date.now();
  const request = mock(new Response(null, { status: 429, headers: { 'Retry-After': '172800' } }));
  await expect(poll('mea', state, save, archive, request)).rejects.toThrow(/429/);
  expect(state.next).toBeGreaterThanOrEqual(start + 172800000);
  await expect(poll('mea', state, save, archive, request)).rejects.toThrow(/Wait/);
  expect(request).toHaveBeenCalledTimes(2);
});

it('keeps the last snapshot on a network outage', async () => {
  const state = { history: [{ hash: 'previous' }] };
  const offline = vi.fn().mockRejectedValue(Error('offline'));
  await expect(poll('mea', state, save, archive, offline)).rejects.toThrow(/offline/);
  expect(state.failed).toBe(true);
  expect(state.history[0].hash).toBe('previous');
});
