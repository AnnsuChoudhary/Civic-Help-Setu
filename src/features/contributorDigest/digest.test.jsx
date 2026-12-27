// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import ContributorDigest from './ContributorDigest';
import {
  project,
  defaults,
  monthAt,
  previous,
  claimReminder,
  summarize,
} from './digest';
import { loadDigest } from './github';
afterEach(() => {
  cleanup();
  localStorage.clear();
});
const p = { ...defaults, handle: 'helper', frequency: 'monthly' };
const event = { kind: 'merged', id: '1', date: '2024-03-01T00:15:00Z' };
it('respects local month boundaries, leap day and year rollover', () => {
  expect(monthAt(event.date, 'America/Los_Angeles')).toBe('2024-02');
  expect(monthAt(event.date, 'Asia/Kolkata')).toBe('2024-03');
  expect(previous('2024-01')).toBe('2023-12');
  expect(
    summarize(
      [event, event],
      '2024-02',
      'America/Los_Angeles',
      ['merged'],
      true,
    ).rows,
  ).toHaveLength(1);
});
it('suppresses off, trivial, hidden, out-of-cycle and repeated notifications', () => {
  const send = (patch = {}, rows = [event], month = '2024-03') =>
    claimReminder(localStorage, { ...p, ...patch }, month, rows);
  expect(send({ frequency: 'off' })).toBe(false);
  expect(send({ selected: ['docs'] })).toBe(false);
  expect(send({}, [{ kind: 'issues' }])).toBe(false);
  expect(send({ frequency: 'quarterly' }, [event], '2024-02')).toBe(false);
  expect(send({ frequency: 'quarterly' })).toBe(true);
  expect(send()).toBe(false);
});
const item = {
  number: 1,
  repository_url: 'https://api.github.com/repos/' + project,
  user: { login: 'Helper' },
  pull_request: { merged_at: event.date },
};
const response = (data) => ({ ok: true, json: async () => data });
it('reconciles evidence links and milestones without copying account or PR text', async () => {
  const request = vi.fn(async (url, init) => {
    expect(init.credentials).toBe('omit');
    if (url.includes('/files?'))
      return response(
        ['a', 'b', 'c'].map((x) => ({
          filename: x + '.md',
          status: 'added',
          additions: 5,
        })),
      );
    if (url.includes('/reviews?'))
      return response(
        [1, 2].map(() => ({
          state: 'APPROVED',
          user: item.user,
          submitted_at: event.date,
        })),
      );
    const query = new URL(url).searchParams.get('q');
    expect(query).toContain('repo:' + project + ' is:public');
    const match = query.includes('reviewed-by')
      ? { ...item, number: 2, user: { login: 'author' } }
      : query.includes('is:issue')
        ? { ...item, number: 3, pull_request: null, created_at: event.date }
        : item;
    return response({
      items: [{ ...match, body: 'omitted text' }],
      total_count: 1,
      incomplete_results: false,
    });
  });
  const result = await loadDigest(p, '2024-03', 'UTC', undefined, request);
  expect(result.warnings).toEqual([]);
  expect(result.rows.map((r) => r.kind).sort()).toEqual([
    'badges',
    'badges',
    'docs',
    'docs',
    'docs',
    'issues',
    'merged',
    'reviews',
  ]);
  expect(JSON.stringify(result)).not.toContain('omitted text');
  expect(
    result.rows.every((r) =>
      r.href.startsWith('https://github.com/' + project + '/'),
    ),
  ).toBe(true);
});
it('retains verified merges during partial results and withholds uncertain awards', async () => {
  const request = async (url) =>
    url.includes('/search/')
      ? response({
          items: [item, { ...item, repository_url: 'elsewhere' }],
          total_count: 20,
        })
      : { ok: false };
  const result = await loadDigest(
    { ...p, selected: ['merged', 'badges'] },
    '2024-03',
    'UTC',
    undefined,
    request,
  );
  expect(result.rows.map((r) => r.kind)).toEqual(['merged']);
  expect(result.warnings).toContain('docs');
  await expect(
    loadDigest(p, '2024-03', 'UTC', undefined, async () => ({ ok: false })),
  ).rejects.toThrow();
});
it('defaults off, restores the digest once, and honors opt-out after reload', async () => {
  const load = vi.fn(async () => ({
    rows: [{ ...event, label: '#1' }],
    warnings: [],
  }));
  const open = () => render(<ContributorDigest load={load} />);
  open();
  expect(load).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Public GitHub username'), {
    target: { value: 'helper' },
  });
  fireEvent.change(screen.getByLabelText('In-app reminder frequency'), {
    target: { value: 'monthly' },
  });
  fireEvent.click(screen.getByText('Save preferences'));
  await screen.findByText(/monthly highlights/);
  cleanup();
  open();
  await screen.findByText('Digest loaded.');
  fireEvent.click(screen.getByText(/Turn off and forget/));
  cleanup();
  open();
  expect(load).toHaveBeenCalledTimes(2);
});
it('matches a milestone to evidence across months without repeating old awards', () => {
  const docs = ['one', 'two', 'three'].map((file, i) => ({
    ...event,
    id: file,
    file,
    label: file,
    kind: 'docs',
    date: i === 2 ? '2024-03-21T12:00:00Z' : '2024-02-21T12:00:00Z',
  }));
  const result = summarize(docs, '2024-03', 'UTC', ['badges'], true);
  expect(result.rows[0].evidence).toHaveLength(3);
  expect(summarize(docs, '2024-04', 'UTC', ['badges'], true).rows).toEqual([]);
});
it('cancels an in-flight digest on opt-out', async () => {
  let resolve;
  const load = vi.fn(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  localStorage.setItem('contributorDigest:v1', JSON.stringify(p));
  render(<ContributorDigest load={load} />);
  await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());
  fireEvent.click(screen.getByText(/Turn off and forget/));
  expect(load.mock.calls[0][3].aborted).toBe(true);
  resolve({ rows: [event], warnings: [] });
  await Promise.resolve();
  expect(localStorage.length).toBe(0);
});
