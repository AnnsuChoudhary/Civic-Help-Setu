// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi, afterEach } from 'vitest';
import routes from '../../learn/routes/school-lottery-review';
import { blank } from './compare';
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
    json: async () => ({ 'dl-draw': { state: 'approved', revision: 0 } }),
  }));
  const host = await mount(fetcher);
  const [area, topic] = host.querySelectorAll('select');
  expect(area.labels[0].textContent).toContain('Admission programme');
  for (const [node, value] of [
    [area, 'DL'],
    [topic, 'Draw'],
  ]) {
    act(() => {
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  expect(host.querySelector('[role=status]').textContent).toContain('1 result');
  expect(host.querySelector('article a').hostname).toBe('edudel.nic.in');
  act(() => host.querySelector('article button').click());
  expect(document.activeElement.textContent).toContain('Private plan');
  const input = host.querySelector('input[type=file]');
  const data = {
    ...blank(),
    cycle: '2026–27',
    source: 'dl-draw',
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
  const save = host.querySelector('.lottery-plan button');
  expect(save.matches(':disabled')).toBe(true);
  const checks = host.querySelectorAll('.lottery-plan input[type=checkbox]');
  act(() => checks[5].click());
  expect(save.matches(':disabled')).toBe(false);
  act(() => checks[0].click());
  expect(save.matches(':disabled')).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(1);
  act(() => host.querySelector('.lottery-plan > button').click());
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
      : { ok: true, json: async () => ({ 'kv-school': { state: 'approved', revision: 3 } }) },
  );
  const host = await mount(fetcher);
  act(() => host.querySelector('#kv-school').click());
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
    id: 'kv-school',
    action: 'report',
    revision: 3,
    reason: 'Broken link',
  });
  expect(host.textContent).toContain('Too many requests');
});
it('omits retired destinations and resets combined filters', async () => {
  const host = await mount(async () => ({
    ok: true,
    json: async () => ({ 'kv-school': { state: 'retired', revision: 2 } }),
  }));
  expect(host.querySelector('a[href*="kvs.gov.in/en/directory-of-kvs"]')).toBeNull();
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
it('offers appeal wording after a local decision and clears that choice for a school reply', async () => {
  const host = await mount(async () => ({ ok: false }));
  act(() => host.querySelector('#dl-results').click());
  const selects = host.querySelectorAll('.lottery-plan select');
  const decision = selects[2],
    purpose = selects[3];
  function choose(node, value) {
    act(() => {
      node.value = value;
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  expect(purpose.options.length).toBe(2);
  choose(decision, 'Local authority decision');
  choose(purpose, 'Section 32 appeal preparation');
  expect(host.querySelector('textarea').value).toContain(
    'please review the local authority decision',
  );
  expect(host.querySelector('pre').textContent).toContain('indiacode.nic.in');
  choose(decision, 'School reply');
  expect(purpose.value).toBe('School clarification');
});
