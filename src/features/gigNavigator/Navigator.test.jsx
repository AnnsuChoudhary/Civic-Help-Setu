// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi, afterEach } from 'vitest';
import routes from '../../learn/routes/gig-worker-welfare';
let root;
afterEach(() => {
  if (root) act(() => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});
async function mount(fetcher) {
  vi.stubGlobal('fetch', fetcher);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const { default: Navigator } = await routes[0].load();
  const host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Navigator />
      </MemoryRouter>,
    ),
  );
  return host;
}
it('filters, focuses the plan, restores a private draft and invalidates review on changes', async () => {
  const fetcher = vi.fn(async () => ({
    ok: true,
    json: async () => ({ 'br-law': { state: 'approved', revision: 0 } }),
  }));
  const host = await mount(fetcher);
  const [area, topic] = host.querySelectorAll('select');
  expect(area.labels[0].textContent).toContain('Place of work');
  for (const [node, value] of [
    [area, 'BR'],
    [topic, 'Registration'],
  ]) {
    act(() => {
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  expect(host.querySelector('[role=status]').textContent).toContain('3 results');
  expect(host.querySelector('article a').hostname).toBe('egazette.bihar.gov.in');
  act(() => host.querySelector('article button').click());
  expect(document.activeElement.textContent).toContain('Private plan');
  const input = host.querySelector('input[type=file]');
  const data = {
    version: 1,
    source: 'br-law',
    date: '2026-01-02',
    note: 'private note',
    evidence: [],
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
  const save = host.querySelector('.gwn-plan button');
  expect(save.matches(':disabled')).toBe(true);
  const checks = host.querySelectorAll('.gwn-plan input[type=checkbox]');
  act(() => checks[4].click());
  expect(save.matches(':disabled')).toBe(false);
  act(() => checks[0].click());
  expect(save.matches(':disabled')).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(1);
  act(() => host.querySelector('.gwn-plan > button').click());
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
      : { ok: true, json: async () => ({ 'in-help': { state: 'approved', revision: 3 } }) },
  );
  const host = await mount(fetcher);
  act(() => host.querySelector('#in-help').click());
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
    id: 'in-help',
    action: 'report',
    revision: 3,
    reason: 'Broken link',
  });
  expect(host.textContent).toContain('Too many requests');
});
it('omits retired destinations and resets combined filters', async () => {
  const host = await mount(async () => ({
    ok: true,
    json: async () => ({ 'in-ticket': { state: 'retired', revision: 2 } }),
  }));
  expect(host.querySelector('a[href*="gms.eshram.gov.in"]')).toBeNull();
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
  expect(host.querySelectorAll('article')).toHaveLength(6);
  expect(input.value).toBe('');
});
