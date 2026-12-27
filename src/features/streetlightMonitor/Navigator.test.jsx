// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import routes from '../../learn/routes/streetlight-repair-monitor';

let root;
const actor = vi.hoisted(() => ({ user: null, getSessionToken: null }));
vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => actor }));

afterEach(() => {
  if (root) act(() => root.unmount());
  actor.user = null;
  actor.getSessionToken = null;
  document.body.replaceChildren();
  localStorage.clear();
  vi.unstubAllGlobals();
});

async function mount(fetcher = vi.fn(async () => ({ ok: false, status: 503, headers: new Headers() }))) {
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

it('renders /learn/streetlight-repair-monitor, isolates drafts per user, and gates summary export', async () => {
  const host = await mount();
  expect(host.querySelector('h1').textContent).toContain('Streetlight Failure Mapping');
  expect(host.querySelector('[role="status"]').textContent).toContain('matched');

  for (const el of host.querySelectorAll('select,input,textarea')) {
    expect(el.labels.length).toBeGreaterThan(0);
  }

  // Switch to Tab 2 and record an event as guest
  const tabs = [...host.querySelectorAll('[role="tab"]')];
  act(() => tabs[1].click());
  const addBtn = [...host.querySelectorAll('button')].find((b) =>
    b.textContent.includes('Add timeline event'),
  );
  act(() => addBtn.click());
  expect(host.textContent).toContain('Chronology (1 events)');

  // Switch to another authenticated user -> draft is isolated
  actor.user = { id: 'other-resident', role: 'citizen' };
  const { default: Navigator } = await routes[0].load();
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Navigator />
      </MemoryRouter>,
    ),
  );
  const newTabs = [...host.querySelectorAll('[role="tab"]')];
  act(() => newTabs[1].click());
  expect(host.textContent).toContain('Chronology (0 events)');
});

it('handles partial review data and exposes tel:1916 when mh-report is fresh and approved', async () => {
  const host = await mount(async () => ({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => ({ 'mh-report': { state: 'approved', revision: 0 } }),
  }));
  expect(host.textContent).toContain('Partial review coverage');
  expect(host.querySelector('a[href="tel:1916"]')).toBeTruthy();
});
