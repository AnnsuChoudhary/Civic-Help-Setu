// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi, afterEach } from 'vitest';
import routes from '../../learn/routes/construction-worker-claims';
import { startComparison } from './compare';
import { records } from './catalog';
let root;
afterEach(() => {
  if (root) act(() => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});
async function mount(fetcher, path = '/learn/construction-worker-claims') {
  vi.stubGlobal('fetch', fetcher);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const { default: Navigator } = await routes[0].load();
  const host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <Navigator />
      </MemoryRouter>,
    ),
  );
  return host;
}
it('filters, focuses the plan, restores a private draft and invalidates review on changes', async () => {
  const fetcher = vi.fn(async () => ({
    ok: true,
    json: async () => ({ 'dl-register': { state: 'approved', revision: 0 } }),
  }));
  const host = await mount(fetcher);
  const [area, topic] = host.querySelectorAll('select');
  expect(area.labels[0].textContent).toContain('Welfare board state');
  for (const [node, value] of [
    [area, 'DL'],
    [topic, 'Registration'],
  ]) {
    act(() => {
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  expect(host.querySelector('[role=status]').textContent).toContain('1 result');
  expect(host.querySelector('article a').hostname).toBe('bocw.delhi.gov.in');
  act(() => host.querySelector('article button').click());
  expect(document.activeElement.textContent).toContain('Private plan');
  const input = host.querySelector('input[type=file]');
  const data = {
    version: 1,
    source: 'dl-register',
    date: '2026-01-02',
    note: 'private note',
    ...startComparison(records.find((r) => r.id === 'dl-register')),
  };
  Object.defineProperty(input, 'files', {
    value: [
      {
        name: 'plan.json',
        type: 'application/json',
        size: 400,
        text: async () => JSON.stringify(data),
      },
    ],
  });
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  expect(host.querySelector('textarea').value).toBe('private note');
  const save = host.querySelector('.bcr-plan button');
  expect(save.matches(':disabled')).toBe(true);
  const checks = host.querySelectorAll('.bcr-plan input[type=checkbox]');
  act(() => checks[0].click());
  expect(save.matches(':disabled')).toBe(false);
  const [mine, board] = host.querySelectorAll('.bcr-plan fieldset select');
  for (const [node, value] of [
    [mine, 'Sent with receipt'],
    [board, 'Marked missing'],
  ]) {
    act(() => {
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  expect(host.querySelector('pre').textContent).toContain('Records differ');
  expect(save.matches(':disabled')).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(1);
  act(() => host.querySelector('.bcr-plan > button').click());
  expect(host.textContent).not.toContain('private note');
});
it('retains unverified guidance and disables reporting after failure', async () => {
  const host = await mount(async () => {
    throw Error();
  });
  expect(host.textContent).toContain('unverified');
  expect(host.querySelector('article a')).toBeTruthy();
  expect(host.querySelector('form')).toBeNull();
});
it('keeps notes out of correction requests and shows a failed write', async () => {
  const fetcher = vi.fn(async (_, options) =>
    options.method
      ? { ok: false, status: 429 }
      : { ok: true, json: async () => ({ 'mh-office': { state: 'approved', revision: 3 } }) },
  );
  const host = await mount(fetcher);
  act(() => host.querySelector('#mh-office').click());
  const note = host.querySelector('textarea');
  act(() => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set.call(
      note,
      'hidden note',
    );
    note.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(host.querySelector('pre').textContent).toContain('hidden note');
  await act(async () => host.querySelector('form button').click());
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({
    id: 'mh-office',
    action: 'report',
    revision: 3,
    reason: 'Broken link',
  });
  expect(host.textContent).toContain('Too many requests');
});
it('omits retired destinations and resets combined filters', async () => {
  const host = await mount(async () => ({
    ok: true,
    json: async () => ({ 'dl-portal': { state: 'retired', revision: 2 } }),
  }));
  expect(host.querySelector('a[href*="dbocwwb.delhi.gov.in"]')).toBeNull();
  const input = host.querySelector('input[type=search]');
  act(() => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(
      input,
      'unknown phrase',
    );
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(host.textContent).toContain('No matches');
  act(() => host.querySelector('button').click());
  expect(host.querySelectorAll('article')).toHaveLength(10);
  expect(input.value).toBe('');
});
it('does not substitute another jurisdiction when arriving from a different board', async () => {
  const host = await mount(
    async () => ({ ok: false }),
    '/learn/construction-worker-claims?state=Assam',
  );
  expect(host.querySelector('select').value).toBe('unavailable');
  expect(host.textContent).toContain('No reviewed claim records');
  expect(host.querySelector('article')).toBeNull();
});
